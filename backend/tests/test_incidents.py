"""Incident API tests."""

from types import SimpleNamespace

from fastapi.testclient import TestClient
from sqlalchemy import text

from app.db.session import get_engine



def test_create_and_get_incident(client: TestClient) -> None:
    created = client.post(
        "/api/incidents",
        json={
            "title": "Payment API outage",
            "description": "Checkout failing",
            "severity": "HIGH",
            "affected_service": "payment-api",
        },
    )
    assert created.status_code == 201
    body = created.json()
    assert body["success"] is True
    incident_id = body["data"]["incident_id"]
    assert incident_id.startswith("INC-")
    assert body["data"]["status"] == "NEW"

    fetched = client.get(f"/api/incidents/{incident_id}")
    assert fetched.status_code == 200
    assert fetched.json()["data"]["title"] == "Payment API outage"


def test_list_incidents(client: TestClient) -> None:
    client.post("/api/incidents", json={"title": "One incident here"})
    listed = client.get("/api/incidents")
    assert listed.status_code == 200
    assert len(listed.json()["data"]) >= 1
    item = next(item for item in listed.json()["data"] if item["title"] == "One incident here")
    assert item["status"] == "NEW"
    assert item["has_investigation"] is False


def test_custom_investigation_uses_submitted_logs_not_demo_telemetry(client: TestClient) -> None:
    created = client.post(
        "/api/incidents",
        json={
            "title": "Auth service database timeouts",
            "affected_service": "auth-service",
            "logs": [{"level": "ERROR", "message": "auth database connection timed out"}],
        },
    )
    incident_id = created.json()["data"]["incident_id"]

    investigated = client.post(f"/api/incidents/{incident_id}/investigate")
    assert investigated.status_code == 200, investigated.text
    body = investigated.json()["data"]
    assert "auth database connection timed out" in body["logs"]
    assert "payment-api" not in body["logs"]
    assert "2026-09-28T12:10:00Z" not in body["logs"]


def test_operator_key_protects_api_routes(client: TestClient, monkeypatch) -> None:
    import app.core.security as security

    monkeypatch.setattr(
        security,
        "get_settings",
        lambda: SimpleNamespace(operator_api_key="test-operator-key", operator_auth_required=False),
    )
    payload = {"title": "Authenticated incident"}

    unauthorized = client.post("/api/incidents", json=payload)
    assert unauthorized.status_code == 401

    authorized = client.post(
        "/api/incidents",
        json=payload,
        headers={"Authorization": "Bearer test-operator-key"},
    )
    assert authorized.status_code == 201


def test_production_rejects_missing_operator_key(client: TestClient, monkeypatch) -> None:
    import app.core.security as security

    monkeypatch.setattr(
        security,
        "get_settings",
        lambda: SimpleNamespace(operator_api_key="", operator_auth_required=True),
    )
    response = client.get("/api/incidents")
    assert response.status_code == 503


def test_create_validation_error(client: TestClient) -> None:
    response = client.post("/api/incidents", json={"title": "ab"})
    assert response.status_code == 422


def test_unknown_incident_404(client: TestClient) -> None:
    response = client.get("/api/incidents/INC-NOPE")
    assert response.status_code == 404
    assert response.json()["success"] is False


def test_illegal_status_transition(client: TestClient) -> None:
    created = client.post("/api/incidents", json={"title": "Need a valid title"})
    incident_id = created.json()["data"]["incident_id"]
    patched = client.patch(
        f"/api/incidents/{incident_id}",
        json={"status": "RESOLVED"},
    )
    assert patched.status_code == 409


def test_sqlite_connections_enable_concurrency_and_foreign_key_pragmas(client: TestClient) -> None:
    with get_engine().connect() as connection:
        assert connection.execute(text("PRAGMA foreign_keys")).scalar_one() == 1
        assert connection.execute(text("PRAGMA busy_timeout")).scalar_one() == 5000
        assert connection.execute(text("PRAGMA journal_mode")).scalar_one().lower() == "wal"


def test_health(client: TestClient) -> None:
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json()["data"]["status"] == "ok"
    assert response.json()["data"]["components"]["db"] == "ok"
    assert "groq" in response.json()["data"]["components"]
    assert "hindsight" in response.json()["data"]["components"]
    assert response.json()["data"]["groq_configured"] is False


def test_health_rejects_unknown_sse_incident(client: TestClient) -> None:
    response = client.get("/api/incidents/INC-NOPE/events")
    assert response.status_code == 404


def test_analyze_resolved_incident_preserves_resolved_status(client: TestClient) -> None:
    created = client.post(
        "/api/incidents",
        json={
            "title": "Historical cache saturation",
            "description": "Redis eviction spike",
            "affected_service": "cache-cluster",
        },
    )
    assert created.status_code == 201
    incident_id = created.json()["data"]["incident_id"]

    # Transition through INVESTIGATING -> RESOLVED
    investigated = client.post(f"/api/incidents/{incident_id}/investigate")
    assert investigated.status_code == 200
    resolved = client.post(
        f"/api/incidents/{incident_id}/resolve",
        json={
            "summary": "Increased Redis maxmemory and cleared stale keys.",
            "resolved_by": "Lead SRE",
        },
    )
    assert resolved.status_code == 200
    assert resolved.json()["data"]["status"] == "RESOLVED"

    # Analyzing a resolved incident without scenario_id or logs must succeed and stay RESOLVED
    analyzed = client.post(f"/api/incidents/{incident_id}/analyze")
    assert analyzed.status_code == 200, analyzed.text
    assert analyzed.json()["data"]["status"] == "complete"

    fetched = client.get(f"/api/incidents/{incident_id}")
    assert fetched.status_code == 200
    assert fetched.json()["data"]["status"] == "RESOLVED"

    stored_analysis = client.get(f"/api/incidents/{incident_id}/analysis")
    assert stored_analysis.status_code == 200
    assert stored_analysis.json()["data"]["status"] == "complete"


def test_resolve_new_incident_transitions_via_investigating(client: TestClient) -> None:
    created = client.post(
        "/api/incidents",
        json={
            "title": "Direct resolution from NEW state",
            "description": "Cache node restarted manually",
            "affected_service": "redis-cache",
        },
    )
    assert created.status_code == 201
    incident_id = created.json()["data"]["incident_id"]
    assert created.json()["data"]["status"] == "NEW"

    resolved = client.post(
        f"/api/incidents/{incident_id}/resolve",
        json={
            "summary": "Restarted cache node and confirmed latency recovery.",
            "root_cause": "Stale connection pool",
            "resolution": "Restarted cache node and confirmed latency recovery.",
            "resolved_by": "On-Call SRE",
        },
    )
    assert resolved.status_code == 200, resolved.text
    data = resolved.json()["data"]
    assert data["status"] == "RESOLVED"
    assert data["resolved_by"] == "On-Call SRE"
    assert data["suspected_root_cause"] == "Stale connection pool"
    assert "Restarted cache node" in (data["resolution_summary"] or "")

    fetched = client.get(f"/api/incidents/{incident_id}")
    assert fetched.status_code == 200
    assert fetched.json()["data"]["status"] == "RESOLVED"

    timeline = client.get(f"/api/incidents/{incident_id}/timeline").json()["data"]
    results = [event.get("result") for event in timeline]
    assert "NEW -> INVESTIGATING" in results
    assert "INVESTIGATING -> RESOLVED" in results
