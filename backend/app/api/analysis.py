"""Analysis and investigation endpoints."""

from __future__ import annotations

import re
from typing import Any

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.agents.incident_agent import incident_agent
from app.agent.query_builder import build_recall_query
from app.core.config import get_settings
from app.db.session import get_db
from app.hindsight.memory import RecallMemoryItem, recall_memories
from app.models.incident import Incident
from app.schemas.common import APIResponse, IncidentStatus
from app.schemas.incident import IncidentOut
from app.services.incident_service import incident_service, incident_to_out
from app.utils.ids import utc_now

router = APIRouter()


def _iso(value) -> str:
    return value.isoformat() if value else ""


def _score_value(score: Any) -> float:
    if isinstance(score, (int, float)):
        return float(score)
    if isinstance(score, dict):
        for key in ("semantic", "final", "similarity", "score"):
            value = score.get(key)
            if isinstance(value, (int, float)):
                return float(value)
    for key in ("semantic", "final"):
        value = getattr(score, key, None)
        if isinstance(value, (int, float)):
            return float(value)
    return 0.0


def _field(text: str, label: str) -> str | None:
    match = re.search(rf"^{re.escape(label)}:\s*(.+)$", text, re.IGNORECASE | re.MULTILINE)
    return match.group(1).strip() if match else None


def _logs_summary(logs: Any) -> str:
    if isinstance(logs, list):
        return "\n".join(
            str(row.get("message") or row.get("msg") or row)
            if isinstance(row, dict)
            else str(row)
            for row in logs
        )
    return str(logs or "")


def _memory_payload(item: RecallMemoryItem, index: int) -> dict[str, Any]:
    text = (item.text or "").strip()
    metadata = item.metadata or {}
    incident_ref = (
        metadata.get("incident_id")
        or _field(text, "INCIDENT ID")
        or _field(text, "INCIDENT")
        or item.id
    )
    return {
        "id": item.id or f"memory-{index}",
        "incidentId": str(incident_ref),
        "title": metadata.get("title") or _field(text, "TITLE") or "Historical incident",
        "service": metadata.get("service") or _field(text, "SERVICE") or "",
        "severity": metadata.get("severity") or "",
        "similarityScore": _score_value(item.score),
        "relevanceExplanation": "Retrieved from historical memory for this incident query.",
        "resolvedAt": metadata.get("resolved_at") or "",
        "resolution": (
            metadata.get("resolution")
            or _field(text, "SUCCESSFUL RESOLUTION")
            or _field(text, "RESOLUTION")
            or ""
        ),
        "rootCause": metadata.get("root_cause") or _field(text, "ROOT CAUSE"),
        "content": text,
    }


def _incident_context(incident: Incident) -> dict[str, Any]:
    logs = incident.logs or []
    if isinstance(logs, list):
        logs_summary = "\n".join(
            str(row.get("message") or row.get("msg") or row)
            if isinstance(row, dict)
            else str(row)
            for row in logs
        )
    else:
        logs_summary = str(logs)
    return {
        "incident_id": incident.id,
        "title": incident.title,
        "description": incident.description,
        "severity": incident.severity,
        "category": incident.category,
        "affected_service": incident.affected_service,
        "alerts": incident.alerts or [],
        "scenario_id": incident.scenario_id,
        "logs": logs,
        "logs_summary": logs_summary[:4000],
        "affected_resources": incident.affected_resources or [],
    }


@router.post("/incidents/{incident_id}/investigate", response_model=APIResponse[IncidentOut])
def investigate(incident_id: str, db: Session = Depends(get_db)) -> APIResponse[IncidentOut]:
    incident = incident_service.get(db, incident_id)
    incident_agent.investigate(db, incident)
    incident = incident_service.get(db, incident_id)
    return APIResponse(data=incident_to_out(incident))


@router.post("/incidents/{incident_id}/analyze", response_model=APIResponse[dict])
def analyze(incident_id: str, db: Session = Depends(get_db)) -> APIResponse[dict]:
    incident = incident_service.get(db, incident_id)
    settings = get_settings()

    if incident.status == IncidentStatus.NEW.value:
        incident_service.transition(
            db, incident, IncidentStatus.INVESTIGATING.value, actor="system"
        )
        incident = incident_service.get(db, incident_id)

    # Explicit demo scenarios use their fixture data; custom incidents retain
    # their submitted logs and symptoms rather than acquiring demo telemetry.
    # Resolved incidents must never be re-investigated or transitioned back to INVESTIGATING.
    if (
        incident.status != IncidentStatus.RESOLVED.value
        and (not incident.logs or not incident.scenario_id)
    ):
        collected_context = incident_agent.investigate(db, incident)
        incident = incident_service.get(db, incident_id)
    else:
        collected_context = _incident_context(incident)

    recall_query = build_recall_query(
        {
            "service": incident.affected_service or "",
            "symptoms": incident.symptoms or incident.description or "",
            "error_summary": collected_context.get("logs_summary")
            or _logs_summary(collected_context.get("logs")),
            "affected_components": incident.affected_resources or [],
        }
    )
    recall_result = recall_memories(
        recall_query, bank_id=settings.hindsight_bank_id, limit=5
    )
    memories = [_memory_payload(item, index) for index, item in enumerate(recall_result.memories, 1)]

    analysis_context = {
        **collected_context,
        "historical_memory_query": recall_query,
        "historical_memories": [
            {"id": item.id, "text": item.text, "score": _score_value(item.score)}
            for item in recall_result.memories
        ],
        "historical_memory_count": recall_result.memory_count,
        "historical_memory_degraded": recall_result.degraded,
    }

    # Analyzer is the single reasoning/LLM pipeline. Historical memories are
    # supplied as context; recall itself is performed only once per request.
    analysis = incident_agent.analyze(db, incident, analysis_context)
    incident = incident_service.get(db, incident_id)
    stored_analysis = incident.agent_analysis or analysis.model_dump()

    evidence = [item.statement for item in analysis.evidence]
    hypotheses = []
    if analysis.suspected_root_cause:
        hypotheses.append(
            {
                "id": "HYP-001",
                "title": "Suspected root cause",
                "description": analysis.suspected_root_cause,
                "confidence": analysis.confidence,
                "supporting_evidence": evidence,
                "citations": [],
            }
        )

    log_count = len(collected_context.get("logs") or [])
    steps = [
        {
            "id": "STEP-001",
            "action": (
                f"Review the {log_count} collected log entries"
                if log_count
                else "Collect service logs for the incident window"
            ),
            "rationale": "Validate the suspected failure mode against direct log evidence.",
            "status": "pending",
            "order": 1,
            "citations": [],
        },
        {
            "id": "STEP-002",
            "action": "Check service health and available metrics",
            "rationale": "Determine whether the affected service is still degraded.",
            "status": "pending",
            "order": 2,
            "citations": [],
        },
        {
            "id": "STEP-003",
            "action": "Review recent deployments and configuration changes",
            "rationale": "Identify changes that may correlate with incident onset.",
            "status": "pending",
            "order": 3,
            "citations": [],
        },
    ]

    incident_service.add_timeline(
        db,
        incident,
        event="AI investigation complete",
        actor="ai",
        result=analysis.summary[:200],
        extra={
            "memories_count": len(memories),
            "hypotheses_count": len(hypotheses),
            "groq_used": bool(stored_analysis.get("groq_used")),
            "fallback_used": bool(stored_analysis.get("fallback_used")),
        },
    )
    investigation = {
        "id": f"INV-{incident.id}",
        "incidentId": incident.id,
        "incident_id": incident.id,
        "hypotheses": hypotheses,
        "steps": steps,
        "memory": memories,
        "status": "complete",
        "createdAt": utc_now().isoformat(),
        "summary": analysis.summary,
        "memory_used": recall_result.memory_available,
        "memory_count": recall_result.memory_count,
        "memory_references": [item.id for item in recall_result.memories],
        "memory_error": recall_result.memory_error,
        "memory_degraded": recall_result.degraded,
        "recall_query": recall_query,
    }
    incident.investigation_data = investigation
    db.commit()
    incident = incident_service.get(db, incident_id)

    # Return persisted timeline rows, not generated timestamps or synthetic events.
    investigation["timeline"] = [
        {
            "id": event.id,
            "timestamp": _iso(event.created_at),
            "actor": event.actor,
            "event": event.event,
            "detail": event.result or event.action,
        }
        for event in incident.timeline
    ]
    return APIResponse(
        data={
            **investigation,
            "analysis": stored_analysis,
            "groq_used": bool(stored_analysis.get("groq_used")),
            "fallback_used": bool(stored_analysis.get("fallback_used")),
        }
    )


@router.get("/incidents/{incident_id}/analysis", response_model=APIResponse[dict])
def get_analysis(incident_id: str, db: Session = Depends(get_db)) -> APIResponse[dict]:
    incident = incident_service.get(db, incident_id)
    stored = incident.agent_analysis or {}
    if incident.investigation_data:
        data = {
            **incident.investigation_data,
            "analysis": stored,
            "groq_used": bool(stored.get("groq_used")),
            "fallback_used": bool(stored.get("fallback_used")),
        }
        return APIResponse(data=data)

    return APIResponse(
        data={
            "incident_id": incident.id,
            "incidentId": incident.id,
            "id": f"INV-{incident.id}",
            "status": "pending",
            "analysis": stored,
            "hypotheses": [],
            "steps": [],
            "memory": [],
            "timeline": [],
            "createdAt": _iso(incident.created_at),
            "groq_used": bool(stored.get("groq_used")),
            "fallback_used": bool(stored.get("fallback_used")),
        }
    )
