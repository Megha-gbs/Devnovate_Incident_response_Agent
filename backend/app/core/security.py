"""API authentication and action allowlist helpers."""

import secrets

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.core.config import get_settings
from app.core.exceptions import ActionNotAllowedError

# Only these remediation types can ever run. The LLM cannot invent a new tool.
ALLOWED_REMEDIATIONS = {
    "restart_service",
    "rollback_deployment",
    "scale_service",
    "increase_db_pool",
    "block_ip",
    "clear_cache",
    "recycle_workers",
    "rotate_credentials",
}

_bearer_scheme = HTTPBearer(auto_error=False)


def _invalid_operator_key() -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="A valid operator bearer token is required",
        headers={"WWW-Authenticate": "Bearer"},
    )


def require_operator(
    credentials: HTTPAuthorizationCredentials | None = Depends(_bearer_scheme),
) -> str:
    """Require an operator bearer token when auth is configured or in production."""
    settings = get_settings()
    expected_key = settings.operator_api_key.strip()
    if not expected_key:
        if settings.operator_auth_required:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="Operator authentication is required but no API key is configured",
            )
        return "local-operator"

    if credentials is None or not secrets.compare_digest(
        credentials.credentials, expected_key
    ):
        raise _invalid_operator_key()
    return "operator"


HIGH_RISK_ACTIONS = {
    "rollback_deployment",
    "block_ip",
    "rotate_credentials",
}


def assert_action_allowed(action_type: str) -> str:
    normalized = (action_type or "").strip()
    if normalized not in ALLOWED_REMEDIATIONS:
        raise ActionNotAllowedError(
            f"Action '{action_type}' is not in the allowlist"
        )
    return normalized


def risk_for_action(action_type: str) -> str:
    if action_type in HIGH_RISK_ACTIONS:
        return "high"
    if action_type in {"restart_service", "scale_service", "increase_db_pool", "recycle_workers"}:
        return "medium"
    return "low"
