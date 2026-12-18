"""Application configuration. Secrets come only from environment variables."""

from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    app_name: str = "Seeknimbly Nimble Regulatory API"
    app_env: str = "development"
    debug: bool = False
    api_prefix: str = "/api/v1"

    database_url: str = "postgresql+asyncpg://nimble:nimble@localhost:5432/nimble"
    database_url_sync: str = "postgresql+psycopg://nimble:nimble@localhost:5432/nimble"

    # Auth: Phase A accepts trusted internal JWT claims from the Next.js BFF.
    # Never trust client-supplied tenant_id without verified authentication claims.
    auth_mode: str = "dev"  # dev | jwt
    jwt_secret: str = "change-me-in-production-min-32-chars!!"
    jwt_audience: str = "seeknimbly-nimble"
    jwt_issuer: str = "seeknimbly-nextjs-bff"

    # Model gateway (disabled by default in Phase A — mock provider only)
    model_provider: str = "mock"
    model_api_base: str | None = None
    model_api_key: str | None = None
    max_input_tokens: int = 8_000
    max_output_tokens: int = 2_000
    request_timeout_seconds: float = 30.0

    # Safety
    max_request_bytes: int = 64_000
    rate_limit_per_minute: int = 60
    allow_network_egress: bool = False  # inference runtime default-deny

    # Data residency / privacy notices (claims must match verified processors)
    privacy_notice_version: str = "2026-12-18"
    default_scenario_retention_days: int = 30


@lru_cache
def get_settings() -> Settings:
    return Settings()
