"""Deterministic calculation endpoints."""

from __future__ import annotations

from datetime import date
from decimal import Decimal

from fastapi import APIRouter
from pydantic import BaseModel, Field

from app.dependencies import TenantDep
from app.rules.engine import attempt_overtime_calculation, calculate_regular_wages
from app.schemas.answers import CalculationResult

router = APIRouter(tags=["calculations"])


class PayrollCalcRequest(BaseModel):
    jurisdiction: str = Field(min_length=2, max_length=16)
    hourly_rate: Decimal = Field(ge=0)
    hours: Decimal = Field(ge=0)
    as_of_date: date | None = None
    is_synthetic: bool = True


class OvertimeCalcRequest(PayrollCalcRequest):
    pass


class VacationCalcRequest(BaseModel):
    jurisdiction: str
    gross_wages: Decimal = Field(ge=0)
    is_synthetic: bool = True


@router.post("/calculations/payroll", response_model=CalculationResult)
async def payroll_calc(body: PayrollCalcRequest, tenant: TenantDep) -> CalculationResult:
    _ = tenant
    result = calculate_regular_wages(hourly_rate=body.hourly_rate, hours=body.hours)
    return CalculationResult(
        calculation_id="payroll_regular",
        calculation_type="regular_wages",
        result=str(result),
        inputs={
            "jurisdiction": body.jurisdiction,
            "hourly_rate": str(body.hourly_rate),
            "hours": str(body.hours),
        },
        assumptions=["Arithmetic helper only; not a legal wage determination."],
        applied_rule_ids=[],
        validation_status="ARITHMETIC_ONLY",
        effective_date=body.as_of_date,
    )


@router.post("/calculations/overtime", response_model=CalculationResult)
async def overtime_calc(body: OvertimeCalcRequest, tenant: TenantDep) -> CalculationResult:
    _ = tenant
    ot = attempt_overtime_calculation(
        jurisdiction=body.jurisdiction.upper(),
        hourly_rate=body.hourly_rate,
        hours=body.hours,
    )
    return CalculationResult(
        calculation_id="overtime",
        calculation_type="overtime",
        result="null",
        inputs={
            "jurisdiction": body.jurisdiction,
            "hourly_rate": str(body.hourly_rate),
            "hours": str(body.hours),
        },
        steps=[ot["message"]],
        applied_rule_ids=ot.get("applied_rule_ids", []),
        validation_status=ot["validation_status"],
        effective_date=body.as_of_date,
    )


@router.post("/calculations/vacation", response_model=CalculationResult)
async def vacation_calc(body: VacationCalcRequest, tenant: TenantDep) -> CalculationResult:
    _ = tenant
    return CalculationResult(
        calculation_id="vacation",
        calculation_type="vacation_pay",
        result="null",
        inputs={
            "jurisdiction": body.jurisdiction,
            "gross_wages": str(body.gross_wages),
        },
        steps=[
            "No ACTIVE, expert-reviewed vacation-pay rule is available for this jurisdiction."
        ],
        validation_status="NO_ACTIVE_RULE",
    )
