"""Generate clearly labeled synthetic scenarios."""

from __future__ import annotations

from decimal import Decimal
from uuid import uuid4

from app.schemas.scenarios import (
    EmploymentType,
    ScenarioGenerateRequest,
    SyntheticCompany,
    SyntheticEmployee,
    SyntheticScenario,
)

_INDUSTRIES = {
    "technology": "Technology startup",
    "manufacturing": "Manufacturing company",
    "retail": "Retail business",
    "restaurant": "Restaurant",
    "marketing": "Marketing agency",
    "professional_services": "Professional services firm",
}


def _next_scenario_id(jurisdiction: str) -> str:
    # e.g. SIM-CA-BC-000001 style using uuid suffix for uniqueness in Phase A
    code = jurisdiction.replace("_", "-").upper()
    suffix = uuid4().hex[:6].upper()
    return f"SIM-{code}-{suffix}"


def generate_scenario(
    request: ScenarioGenerateRequest,
    *,
    account_id: str,
    tenant_id: str,
) -> SyntheticScenario:
    industry_key = (request.industry or "technology").lower().replace(" ", "_")
    industry_label = _INDUSTRIES.get(industry_key, "Multi-jurisdiction employer")
    scenario_id = _next_scenario_id(request.jurisdiction)
    company = SyntheticCompany(
        company_id=f"CO-{scenario_id}",
        fictional_name=f"Fictional {industry_label} {scenario_id[-6:]}",
        industry=industry_label,
        jurisdictions=[request.jurisdiction.upper()],
        employer_size_band="11-49",
        synthetic_data_flag=True,
    )
    employee = SyntheticEmployee(
        synthetic_employee_id=f"EE-{scenario_id}",
        fictional_role="Operations Associate",
        employment_type=EmploymentType.FULL_TIME,
        jurisdiction=request.jurisdiction.upper(),
        hourly_wage=Decimal("25.00"),
        weekly_hours=Decimal("40"),
        classification="non_exempt_hypothetical",
        synthetic_data_flag=True,
    )
    return SyntheticScenario(
        scenario_id=scenario_id,
        is_synthetic=True,
        company=company,
        employees=[employee],
        narrative=(
            f"Hypothetical {industry_label} scenario in {request.jurisdiction.upper()} "
            f"for educational sandbox use only. No real persons or employers."
        ),
        created_by_account_id=account_id,
        tenant_id=tenant_id,
    )
