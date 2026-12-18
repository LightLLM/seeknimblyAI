"""Jurisdiction registry APIs."""

from fastapi import APIRouter, HTTPException

from app.dependencies import TenantDep
from app.services.coverage import coverage_for
from app.services.jurisdictions import all_jurisdictions, get_jurisdiction

router = APIRouter(tags=["jurisdictions"])


@router.get("/jurisdictions")
async def list_jurisdictions(tenant: TenantDep):
    _ = tenant
    return [
        {
            "code": j.code,
            "name": j.name,
            "country": j.country,
            "parent_code": j.parent_code,
            "kind": j.kind,
            "rules_validated": False,
        }
        for j in all_jurisdictions()
    ]


@router.get("/jurisdictions/{code}/coverage")
async def jurisdiction_coverage(code: str, tenant: TenantDep):
    _ = tenant
    j = get_jurisdiction(code)
    if not j:
        raise HTTPException(status_code=404, detail="Unknown jurisdiction")
    cells = coverage_for(j.code)
    return {
        "jurisdiction": j.code,
        "name": j.name,
        "note": "Coverage states are engineering status, not legal completeness claims.",
        "topics": [
            {"topic": c.topic, "state": c.state.value, "notes": c.notes} for c in cells
        ],
    }
