"""Liveness and readiness probes."""

from fastapi import APIRouter

router = APIRouter(tags=["health"])


@router.get("/health/live")
async def live():
    return {"status": "live"}


@router.get("/health/ready")
async def ready():
    # Phase A: process is ready even if DB optional for some read-only routes.
    return {
        "status": "ready",
        "sandbox": True,
        "live_connectors": False,
        "notes": "Regulatory evidence store not yet populated; answers may abstain.",
    }
