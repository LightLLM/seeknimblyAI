"""User feedback capture (minimal, no raw PII logging)."""

from __future__ import annotations

from uuid import uuid4

from fastapi import APIRouter
from pydantic import BaseModel, Field

from app.dependencies import TenantDep

router = APIRouter(tags=["feedback"])

_FEEDBACK: list[dict] = []


class FeedbackRequest(BaseModel):
    answer_id: str | None = None
    rating: int = Field(ge=1, le=5)
    comment: str = Field(default="", max_length=1000)
    category: str = "general"


@router.post("/feedback")
async def submit_feedback(body: FeedbackRequest, tenant: TenantDep):
    item = {
        "id": str(uuid4()),
        "tenant_id": tenant.tenant_id,
        "account_id": tenant.account_id,
        "answer_id": body.answer_id,
        "rating": body.rating,
        "category": body.category,
        # Store truncated comment only; avoid logging raw sensitive content elsewhere.
        "comment_len": len(body.comment),
    }
    _FEEDBACK.append(item)
    return {"accepted": True, "id": item["id"]}
