"""Synthetic scenario schemas."""

from __future__ import annotations

from datetime import date
from decimal import Decimal
from enum import Enum
from uuid import UUID, uuid4

from pydantic import BaseModel, Field


class EmploymentType(str, Enum):
    FULL_TIME = "FULL_TIME"
    PART_TIME = "PART_TIME"
    CONTRACT = "CONTRACT"
    TEMPORARY = "TEMPORARY"


class SyntheticEmployee(BaseModel):
    synthetic_employee_id: str
    fictional_role: str
    employment_type: EmploymentType
    jurisdiction: str
    hourly_wage: Decimal | None = None
    salary: Decimal | None = None
    weekly_hours: Decimal | None = None
    hypothetical_start_date: date | None = None
    hypothetical_leave_type: str | None = None
    classification: str | None = None
    synthetic_data_flag: bool = True


class SyntheticCompany(BaseModel):
    company_id: str
    fictional_name: str
    industry: str
    jurisdictions: list[str]
    employer_size_band: str
    synthetic_data_flag: bool = True


class ScenarioGenerateRequest(BaseModel):
    jurisdiction: str = Field(min_length=2, max_length=16)
    industry: str | None = None
    topic: str | None = None


class SyntheticScenario(BaseModel):
    scenario_id: str
    is_synthetic: bool = True
    company: SyntheticCompany
    employees: list[SyntheticEmployee] = Field(default_factory=list)
    narrative: str
    created_by_account_id: str | None = None
    tenant_id: str | None = None
