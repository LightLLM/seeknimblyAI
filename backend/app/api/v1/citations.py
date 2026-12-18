"""Citation lookup — only stored evidence IDs (none activated in Phase A)."""

from fastapi import APIRouter, HTTPException

from app.dependencies import TenantDep

router = APIRouter(tags=["citations"])

_CITATIONS: dict[str, dict] = {}


@router.get("/citations/{citation_id}")
async def get_citation(citation_id: str, tenant: TenantDep):
    _ = tenant
    citation = _CITATIONS.get(citation_id)
    if not citation:
        raise HTTPException(
            status_code=404,
            detail="Citation not found. Invented citation IDs are not accepted.",
        )
    return citation


@router.get("/regulations/{regulation_id}")
async def get_regulation(regulation_id: str, tenant: TenantDep):
    _ = tenant
    raise HTTPException(
        status_code=404,
        detail=(
            f"Regulation '{regulation_id}' is not available. "
            "No reviewed document versions are published in Phase A."
        ),
    )
