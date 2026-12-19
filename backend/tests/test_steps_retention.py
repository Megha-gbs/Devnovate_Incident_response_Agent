"""Regression tests for persisted operator steps and memory failures."""

from fastapi.testclient import TestClient

from app.db.session import get_session_factory
from app.models.incident import Incident


def test_step_updates_persist_and_status_is_validated(client: TestClient) -> None:
    created = client.post(
        "/api/incidents", json={"title": "Auth request timeouts"}
    )
    incident_id = created.json()["data"]["incident_id"]
    with get_session_factory()() as db:
        incident = db.get(Incident, incident_id)
        incident.investigation_data = {
            "steps": [
                {
                    "id": "STEP-001",
                    "action": "Inspect auth logs",
                    "rationale": "Locate the first failing dependency",
                    "status": "pending",
                    "order": 1,
                }
            ]
        }
        db.commit()

    invalid = client.post(
        f"/api/incidents/{incident_id}/steps",
        json={"stepId": "STEP-001", "status": "finished"},
    )
    assert invalid.status_code == 422

    updated = client.post(
        f"/api/incidents/{incident_id}/steps",
        json={"stepId": "STEP-001", "status": "done", "notes": "Checked logs"},
    )
    assert updated.status_code == 200
    with get_session_factory()() as db:
        reloaded = db.get(Incident, incident_id)
        assert reloaded.investigation_data["steps"][0]["status"] == "done"
        assert reloaded.investigation_data["steps"][0]["notes"] == "Checked logs"


def test_resolution_and_knowledge_survive_hindsight_errors(
    client: TestClient, monkeypatch
) -> None:
    from app.hindsight import memory

    def fail_retention(*_args, **_kwargs):
        raise RuntimeError("memory service unavailable")

    monkeypatch.setattr(memory, "retain_postmortem", fail_retention)
    created = client.post(
        "/api/incidents", json={"title": "Auth database timeouts"}
    )
    incident_id = created.json()["data"]["incident_id"]
    investigated = client.post(f"/api/incidents/{incident_id}/investigate")
    assert investigated.status_code == 200

    resolved = client.post(
        f"/api/incidents/{incident_id}/resolve",
        json={"summary": "Database connectivity restored"},
    )
    assert resolved.status_code == 200, resolved.text
    assert resolved.json()["data"]["status"] == "RESOLVED"

    retained = client.post(
        f"/api/incidents/{incident_id}/retain",
        json={"insight": "Check database reachability before restarting workers"},
    )
    assert retained.status_code == 200, retained.text
    assert retained.json()["data"]["memory_retention"] is None
    timeline = client.get(f"/api/incidents/{incident_id}/timeline").json()["data"]
    assert any(event["event"] == "Knowledge retention degraded" for event in timeline)
