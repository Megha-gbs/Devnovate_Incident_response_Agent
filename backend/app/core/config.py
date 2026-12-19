"""Application settings loaded from environment variables."""

from functools import lru_cache
from typing import List

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = "OPSMIND — Incident Intelligence"
    app_env: str = "development"
    api_prefix: str = "/api"
    cors_origins: str = (
        "http://localhost:3000,http://localhost:3001,http://localhost:3005,"
        "http://localhost:5173,http://127.0.0.1:3000,http://127.0.0.1:3001,"
        "http://127.0.0.1:3005,http://127.0.0.1:5173"
    )

    groq_api_key: str = ""
    groq_model: str = "openai/gpt-oss-120b"
    operator_api_key: str = ""

    hindsight_api_key: str = ""
    hindsight_base_url: str = "https://api.hindsight.vectorize.io"
    hindsight_bank_id: str = "org-incident-memory"

    database_url: str = "sqlite:///./incident_agent.db"

    hackwithhyd_api_key: str = ""
    hackwithhyd_base_url: str = ""

    auto_approve_low_risk: bool = False

    @property
    def cors_origin_list(self) -> List[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]

    @property
    def groq_configured(self) -> bool:
        return bool(self.groq_api_key.strip())

    @property
    def operator_auth_required(self) -> bool:
        return self.app_env.strip().lower() in {"prod", "production"}

    @property
    def hindsight_configured(self) -> bool:
        return bool(self.hindsight_api_key.strip())

    @property
    def is_sqlite(self) -> bool:
        return self.database_url.startswith("sqlite")


@lru_cache
def get_settings() -> Settings:
    return Settings()
