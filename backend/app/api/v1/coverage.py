"""Coverage dashboard API."""

from fastapi import APIRouter

from app.dependencies import TenantDep
from app.regulatory.source_registry import registry_snapshot
from app.services.coverage import PHASE_A_COVERAGE, TOPICS

router = APIRouter(tags=["coverage"])


@router.get("/coverage")
async def coverage_dashboard(tenant: TenantDep):
    _ = tenant
    return {
        "topics": TOPICS,
        "cells": [
            {
                "jurisdiction": c.jurisdiction,
                "topic": c.topic,
                "state": c.state.value,
                "notes": c.notes,
            }
            for c in PHASE_A_COVERAGE
        ],
        "source_registry": {
            "count": registry_snapshot()["count"],
            "note": registry_snapshot()["note"],
        },
    }
