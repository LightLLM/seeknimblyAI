"""Privacy request workflows (Phase A stubs with honest status)."""

from __future__ import annotations

from uuid import uuid4

from fastapi import APIRouter
from pydantic import BaseModel

from app.dependencies import TenantDep

router = APIRouter(tags=["privacy"])

_DELETION_REQUESTS: list[dict] = []


@router.get("/privacy/export")
async def export_data(tenant: TenantDep):
    return {
        "tenant_id": tenant.tenant_id,
        "account_id": tenant.account_id,
        "synthetic_scenarios": [],
        "note": (
            "Phase A export returns account/tenant references only. "
            "Full export across replicas/backups is not yet implemented."
        ),
    }


class DeletionRequest(BaseModel):
    reason: str | None = None


@router.post("/privacy/deletion-request")
async def deletion_request(body: DeletionRequest, tenant: TenantDep):
    item = {
        "id": str(uuid4()),
        "tenant_id": tenant.tenant_id,
        "account_id": tenant.account_id,
        "status": "RECEIVED",
        "reason": body.reason,
        "note": "Manual fulfillment required until automated deletion workflow is complete.",
    }
    _DELETION_REQUESTS.append(item)
    return item
