"""Synthetic scenario APIs."""

from __future__ import annotations

from fastapi import APIRouter, HTTPException, status

from app.dependencies import TenantDep
from app.sandbox.scenario_generator import generate_scenario
from app.schemas.scenarios import ScenarioGenerateRequest, SyntheticScenario

router = APIRouter(tags=["scenarios"])

# Tenant-scoped in-memory store for Phase A local demos only.
_SCENARIOS: dict[str, SyntheticScenario] = {}


@router.post("/scenarios/generate", response_model=SyntheticScenario)
async def create_scenario(body: ScenarioGenerateRequest, tenant: TenantDep) -> SyntheticScenario:
    scenario = generate_scenario(
        body, account_id=tenant.account_id, tenant_id=tenant.tenant_id
    )
    _SCENARIOS[scenario.scenario_id] = scenario
    return scenario


@router.post("/scenarios/simulate", response_model=SyntheticScenario)
async def simulate_scenario(body: ScenarioGenerateRequest, tenant: TenantDep) -> SyntheticScenario:
    return await create_scenario(body, tenant)


@router.get("/scenarios/{scenario_id}", response_model=SyntheticScenario)
async def get_scenario(scenario_id: str, tenant: TenantDep) -> SyntheticScenario:
    scenario = _SCENARIOS.get(scenario_id)
    if not scenario or scenario.tenant_id != tenant.tenant_id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Scenario not found")
    return scenario


@router.delete("/scenarios/{scenario_id}")
async def delete_scenario(scenario_id: str, tenant: TenantDep) -> dict:
    scenario = _SCENARIOS.get(scenario_id)
    if not scenario or scenario.tenant_id != tenant.tenant_id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Scenario not found")
    del _SCENARIOS[scenario_id]
    return {"deleted": scenario_id}
