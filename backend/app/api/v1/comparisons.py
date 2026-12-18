"""Jurisdiction comparison endpoint."""

from __future__ import annotations

from datetime import date

from fastapi import APIRouter
from pydantic import BaseModel, Field

from app.agents.orchestrator import handle_query
from app.dependencies import TenantDep
from app.schemas.answers import NimbleQueryRequest, RegulatoryAnswer
from app.security.output_guardrails import RequestContext

router = APIRouter(tags=["comparisons"])


class CompareRequest(BaseModel):
    question: str = Field(min_length=3, max_length=4000)
    jurisdictions: list[str] = Field(min_length=2)
    as_of_date: date | None = None
    is_synthetic: bool = True


@router.post("/nimble/compare", response_model=RegulatoryAnswer)
async def compare(body: CompareRequest, tenant: TenantDep) -> RegulatoryAnswer:
    return await handle_query(
        NimbleQueryRequest(
            question=f"Compare: {body.question}",
            jurisdictions=body.jurisdictions,
            as_of_date=body.as_of_date,
            is_synthetic=True,
        ),
        RequestContext(tenant_id=tenant.tenant_id, account_id=tenant.account_id),
    )
