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


def test_hindsight_cloud_recall_and_health_configured(
    client: TestClient, monkeypatch
) -> None:
    from types import SimpleNamespace
    import app.api.health as health_api
    from app.hindsight import memory

    class StubHindsightClient:
        def recall(self, *, bank_id: str, query: str):
            assert bank_id == "org-incident-memory"
            assert "payment-api" in query
            return SimpleNamespace(
                results=[
                    SimpleNamespace(
                        id="mem-cloud-1",
                        text="INCIDENT ID: INC-001\nROOT CAUSE: Pool exhausted",
                        score={"semantic": 0.91},
                        metadata={"incident_id": "INC-001"},
                    )
                ]
            )

    monkeypatch.setattr(memory, "get_hindsight_client", lambda: StubHindsightClient())
    result = memory.recall_memories("payment-api pool exhausted", bank_id="org-incident-memory", limit=5)
    assert result.degraded is False
    assert result.memory_available is True
    assert result.memory_count == 1
    assert result.memories[0].id == "mem-cloud-1"

    monkeypatch.setattr(
        health_api,
        "get_settings",
        lambda: SimpleNamespace(
            app_name="OPSMIND",
            app_env="production",
            groq_configured=False,
            groq_model="llama-3.3-70b-versatile",
            hindsight_configured=True,
            hindsight_bank_id="org-incident-memory",
            hackwithhyd_api_key="",
            is_sqlite=True,
            operator_api_key="test-key",
        ),
    )
    res = client.get("/api/health")
    assert res.status_code == 200
    assert res.json()["data"]["components"]["hindsight"] == "configured"


def test_hindsight_unavailable_falls_back_to_local_memory(monkeypatch) -> None:
    from app.hindsight import memory

    def fail_client():
        raise ConnectionError("Hindsight Cloud unreachable")

    monkeypatch.setattr(memory, "get_hindsight_client", fail_client)
    result = memory.recall_memories("payment-api 502 database connection pool", limit=3)
    assert result.degraded is True
    assert result.memory_error is not None
    assert "ConnectionError" in result.memory_error
    assert result.memory_count >= 1
    assert result.memory_available is True


def test_resolve_and_retain_serialize_real_retain_response(
    client: TestClient, monkeypatch
) -> None:
    from hindsight_client_api.models.retain_response import RetainResponse
    from app.hindsight import memory

    class StubHindsightClient:
        def retain(self, **_kwargs):
            return RetainResponse.model_validate(
                {
                    "success": True,
                    "bank_id": "org-incident-memory",
                    "items_count": 1,
                    "async": False,
                }
            )

    monkeypatch.setattr(memory, "get_hindsight_client", lambda: StubHindsightClient())
    created = client.post(
        "/api/incidents",
        json={
            "title": "Cloud retention serialization check",
            "affected_service": "payment-api",
        },
    )
    assert created.status_code == 201
    incident_id = created.json()["data"]["incident_id"]

    resolved = client.post(
        f"/api/incidents/{incident_id}/resolve",
        json={
            "summary": "Increased pool limit",
            "root_cause": "Pool exhaustion",
            "resolution": "Increased pool limit",
            "resolved_by": "On-Call SRE",
        },
    )
    assert resolved.status_code == 200, resolved.text
    assert resolved.json()["data"]["status"] == "RESOLVED"

    timeline = client.get(f"/api/incidents/{incident_id}/timeline").json()["data"]
    retention_events = [
        ev for ev in timeline if ev.get("event") == "Knowledge retained in organizational memory"
    ]
    assert len(retention_events) == 1
    assert retention_events[0]["metadata"]["retention"]["raw_result"]["bank_id"] == "org-incident-memory"

    retained = client.post(
        f"/api/incidents/{incident_id}/retain",
        json={"insight": "Monitor pool utilization", "tags": ["payment-api"]},
    )
    assert retained.status_code == 200, retained.text
    ret_data = retained.json()["data"]["memory_retention"]
    assert ret_data["cloud_success"] is True
    assert ret_data["raw_result"]["items_count"] == 1
