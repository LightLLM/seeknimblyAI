"""Nimble query endpoint."""

from __future__ import annotations

from fastapi import APIRouter

from app.agents.orchestrator import handle_query
from app.dependencies import TenantDep
from app.schemas.answers import NimbleQueryRequest, RegulatoryAnswer
from app.security.output_guardrails import RequestContext

router = APIRouter(tags=["nimble"])


@router.post("/nimble/query", response_model=RegulatoryAnswer)
async def nimble_query(body: NimbleQueryRequest, tenant: TenantDep) -> RegulatoryAnswer:
    if not body.is_synthetic:
        body = body.model_copy(update={"is_synthetic": True})
    context = RequestContext(tenant_id=tenant.tenant_id, account_id=tenant.account_id)
    return await handle_query(body, context)
