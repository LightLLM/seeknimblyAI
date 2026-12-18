"""Nimble query endpoint."""

from __future__ import annotations

from fastapi import APIRouter

from app.agents.orchestrator import handle_query
from app.dependencies import TenantDep
from app.schemas.answers import NimbleQueryRequest, RegulatoryAnswer

router = APIRouter(tags=["nimble"])


@router.post("/nimble/query", response_model=RegulatoryAnswer)
async def nimble_query(body: NimbleQueryRequest, tenant: TenantDep) -> RegulatoryAnswer:
    _ = tenant  # tenant scoping enforced for persistence paths
    if not body.is_synthetic:
        body = body.model_copy(update={"is_synthetic": True})
    return handle_query(body)
