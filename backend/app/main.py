"""FastAPI entrypoint for the Nimble Regulatory Intelligence Engine."""

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.v1 import (
    calculations,
    chat,
    citations,
    comparisons,
    coverage,
    enterprise,
    feedback,
    health,
    jurisdictions,
    privacy,
    scenarios,
)
from app.config import get_settings
from app.security.audit import AuditMiddleware
from app.security.input_guardrails import InputGuardrailMiddleware
from app.security.rate_limits import RateLimitMiddleware


@asynccontextmanager
async def lifespan(_app: FastAPI):
    # Phase A: no background Temporal workers yet.
    yield


def create_app() -> FastAPI:
    settings = get_settings()
    application = FastAPI(
        title=settings.app_name,
        version="0.1.0",
        description=(
            "Synthetic HR regulatory intelligence sandbox. "
            "Not a production HRIS, payroll processor, or autonomous legal advisor. "
            "SOC 2 / GDPR claims are not asserted by this service."
        ),
        lifespan=lifespan,
    )

    # Explicit CORS allowlist — tighten for staging/production.
    application.add_middleware(
        CORSMiddleware,
        allow_origins=["http://localhost:3000"],
        allow_credentials=True,
        allow_methods=["GET", "POST", "DELETE"],
        allow_headers=["Authorization", "Content-Type", "X-Request-ID"],
    )
    application.add_middleware(RateLimitMiddleware)
    application.add_middleware(InputGuardrailMiddleware)
    application.add_middleware(AuditMiddleware)

    prefix = settings.api_prefix
    application.include_router(health.router)
    application.include_router(chat.router, prefix=prefix)
    application.include_router(scenarios.router, prefix=prefix)
    application.include_router(jurisdictions.router, prefix=prefix)
    application.include_router(citations.router, prefix=prefix)
    application.include_router(calculations.router, prefix=prefix)
    application.include_router(comparisons.router, prefix=prefix)
    application.include_router(coverage.router, prefix=prefix)
    application.include_router(feedback.router, prefix=prefix)
    application.include_router(privacy.router, prefix=prefix)
    application.include_router(enterprise.router, prefix=prefix)

    return application


app = create_app()
