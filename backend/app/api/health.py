"""Health and runtime capability checks."""

import importlib.util
import logging

from fastapi import APIRouter
from sqlalchemy import text

from app.core.config import get_settings
from app.db.session import get_engine
from app.hindsight.local_store import local_memory_bank
from app.schemas.common import APIResponse

logger = logging.getLogger(__name__)
router = APIRouter()


@router.get("/health", response_model=APIResponse[dict])
def health() -> APIResponse[dict]:
    settings = get_settings()
    db_status = "ok"
    try:
        with get_engine().connect() as connection:
            connection.execute(text("SELECT 1"))
    except Exception as exc:
        logger.warning("Health check database probe failed: %s", exc)
        db_status = "error"

    groq_package_available = importlib.util.find_spec("groq") is not None
    if settings.groq_configured and groq_package_available:
        groq_status = "configured"
    elif settings.groq_configured:
        groq_status = "fallback_package_missing"
    else:
        groq_status = "heuristic_fallback"

    hindsight_package_available = importlib.util.find_spec("hindsight_client") is not None
    if settings.hindsight_configured and hindsight_package_available:
        hindsight_status = "configured"
    elif settings.hindsight_configured:
        hindsight_status = "local_fallback_package_missing"
    else:
        hindsight_status = "local_fallback_unconfigured"

    return APIResponse(
        data={
            "status": "ok" if db_status == "ok" else "degraded",
            "app": settings.app_name,
            "env": settings.app_env,
            "components": {
                "db": db_status,
                "groq": groq_status,
                "hindsight": hindsight_status,
            },
            "groq_configured": settings.groq_configured,
            "model": settings.groq_model if settings.groq_configured else None,
            "hindsight_configured": settings.hindsight_configured,
            "hindsight_bank": settings.hindsight_bank_id,
            "memory_bank_count": local_memory_bank.count(),
            "hackwithhyd_configured": bool(settings.hackwithhyd_api_key),
            "database": "sqlite" if settings.is_sqlite else "postgres",
            "operator_auth_configured": bool(settings.operator_api_key.strip()),
        }
    )
