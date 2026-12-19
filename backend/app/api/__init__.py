"""API routers."""

from fastapi import APIRouter, Depends

from app.api import actions, alerts, analysis, demo, health, incidents, reports, stream
from app.core.security import require_operator

api_router = APIRouter()
api_router.include_router(health.router, tags=["health"])
_operator_dependency = [Depends(require_operator)]
api_router.include_router(
    incidents.router, tags=["incidents"], dependencies=_operator_dependency
)
api_router.include_router(
    alerts.router, tags=["alerts"], dependencies=_operator_dependency
)
api_router.include_router(
    analysis.router, tags=["analysis"], dependencies=_operator_dependency
)
api_router.include_router(
    actions.router, tags=["actions"], dependencies=_operator_dependency
)
api_router.include_router(
    reports.router, tags=["reports"], dependencies=_operator_dependency
)
api_router.include_router(
    demo.router, tags=["demo"], dependencies=_operator_dependency
)
api_router.include_router(
    stream.router, tags=["realtime"], dependencies=_operator_dependency
)
