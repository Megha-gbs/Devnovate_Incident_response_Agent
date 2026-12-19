"""End-to-end: alert -> investigation -> approval -> execution -> report."""

from fastapi.testclient import TestClient


def test_analyze_runs_one_reasoning_pass_and_one_memory_recall(
    client: TestClient, monkeypatch
) -> None:
    from app.api import analysis as analysis_api
    from app.services.groq_service import groq_service

    calls = {"analysis": 0, "recall": 0}

    def fake_complete_json(_payload: str, _system_prompt: str | None = None) -> dict:
        calls["analysis"] += 1
        return {
            "summary": "Auth service errors correlate with database timeouts.",
            "incident_type": "dependency-failure",
            "severity": "HIGH",
            "observations": ["Auth database connection timed out."],
            "suspected_root_cause": "Database connectivity is degraded.",
            "confidence": 0.6,
            "evidence": [
                {
                    "kind": "observed",
                    "statement": "Auth database connection timed out.",
                    "source": "logs",
                }
            ],
            "recommended_actions": [
                {
                    "action_type": "restart_service",
                    "target": "auth-service",
                    "reason": "Attempt a controlled service restart.",
                    "risk": "medium",
                    "expected_result": "Service becomes healthy if the fault is transient.",
                    "requires_approval": True,
                }
            ],
            "risks": [],
            "requires_human_approval": True,
            "reasoning_notes": "Test response",
        }

    original_recall = analysis_api.recall_memories

    def counted_recall(*args, **kwargs):
        calls["recall"] += 1
        return original_recall(*args, **kwargs)

    monkeypatch.setattr(groq_service, "complete_json", fake_complete_json)
    monkeypatch.setattr(analysis_api, "recall_memories", counted_recall)

    created = client.post(
        "/api/incidents",
        json={
            "title": "Auth service database timeouts",
            "affected_service": "auth-service",
            "logs": [{"level": "ERROR", "message": "auth database connection timed out"}],
        },
    )
    incident_id = created.json()["data"]["incident_id"]
    analyzed = client.post(f"/api/incidents/{incident_id}/analyze")

    assert analyzed.status_code == 200, analyzed.text
    result = analyzed.json()["data"]
    assert calls == {"analysis": 1, "recall": 1}
    assert result["groq_used"] is True
    assert result["fallback_used"] is False
    assert result["analysis"]["suspected_root_cause"] == "Database connectivity is degraded."
    assert any(event["event"] == "AI investigation complete" for event in result["timeline"])
    assert all(event["timestamp"] for event in result["timeline"])


def test_full_payment_outage_lifecycle(client: TestClient) -> None:
    alert = client.post(
        "/api/alerts",
        json={
            "title": "Payment API error rate > 40%",
            "message": "Payment API error rate > 40% for 5 minutes",
            "source": "prometheus-alertmanager",
            "severity": "CRITICAL",
            "service": "payment-api",
            "scenario_id": "payment-api-outage",
        },
    )
    assert alert.status_code == 201
    incident_id = alert.json()["data"]["incident_id"]
    assert alert.json()["data"]["status"] == "NEW"

    investigated = client.post(f"/api/incidents/{incident_id}/investigate")
    assert investigated.status_code == 200
    assert investigated.json()["data"]["status"] == "INVESTIGATING"
    assert investigated.json()["data"]["logs"]

    analyzed = client.post(f"/api/incidents/{incident_id}/analyze")
    assert analyzed.status_code == 200
    analysis = analyzed.json()["data"]["analysis"]
    assert analysis["requires_human_approval"] is True
    assert analysis["suspected_root_cause"]
    assert analyzed.json()["data"]["fallback_used"] is True

    incident = client.get(f"/api/incidents/{incident_id}").json()["data"]
    assert incident["status"] == "AWAITING_APPROVAL"
    action = incident["recommended_actions"][0]

    listed_actions = client.get(f"/api/incidents/{incident_id}/actions")
    assert listed_actions.status_code == 200
    assert listed_actions.json()["data"][0]["id"] == action["id"]

    client.post(
        f"/api/incidents/{incident_id}/actions/{action['id']}/approve",
        json={"approved_by": "judge-demo"},
    )
    executed = client.post(
        f"/api/incidents/{incident_id}/actions/{action['id']}/execute"
    )
    body = executed.json()["data"]
    assert body["status"] == "RESOLVED"
    assert body["verification_result"]["healthy"] is True

    timeline = client.get(f"/api/incidents/{incident_id}/timeline").json()["data"]
    events = {item["event"] for item in timeline}
    assert "INCIDENT_CREATED" in events
    assert "ACTION_RECOMMENDED" in events
    assert "ACTION_APPROVED" in events
    assert "ACTION_EXECUTED" in events
    assert "INCIDENT_RESOLVED" in events

    timeline_before_report = client.get(
        f"/api/incidents/{incident_id}/timeline"
    ).json()["data"]
    report = client.get(f"/api/incidents/{incident_id}/report").json()["data"]
    timeline_after_report = client.get(
        f"/api/incidents/{incident_id}/timeline"
    ).json()["data"]
    assert "disclaimer" in report
    assert report["status"] == "RESOLVED"
    assert len(timeline_after_report) == len(timeline_before_report)
