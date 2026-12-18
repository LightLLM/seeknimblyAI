"""Typed rule registry and calculation dispatch.

Only ACTIVE rules may produce authoritative sandbox calculation results.
This file contains NO validated legal parameters — BC overtime example is DRAFT.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from datetime import date
from decimal import Decimal, ROUND_HALF_UP
from enum import Enum
from typing import Any, Callable


class RuleStatus(str, Enum):
    DRAFT = "DRAFT"
    PENDING_REVIEW = "PENDING_REVIEW"
    APPROVED = "APPROVED"
    ACTIVE = "ACTIVE"
    SUPERSEDED = "SUPERSEDED"
    SUSPENDED = "SUSPENDED"
    REJECTED = "REJECTED"


@dataclass
class RegulatoryRule:
    rule_id: str
    jurisdiction: str
    category: str
    version: int
    effective_from: date | None
    effective_to: date | None
    authority_source_ids: list[str]
    applicability_conditions: list[str]
    exceptions: list[str]
    calculation_type: str | None
    parameters: dict[str, Any]
    review_status: RuleStatus
    reviewed_by: str | None = None
    reviewed_at: date | None = None


# INTENTIONALLY EMPTY of legal parameters. Placeholder structure only.
DRAFT_CA_BC_OVERTIME = RegulatoryRule(
    rule_id="EXAMPLE_CA_BC_OVERTIME",
    jurisdiction="CA-BC",
    category="OVERTIME",
    version=1,
    effective_from=None,
    effective_to=None,
    authority_source_ids=[],
    applicability_conditions=[],
    exceptions=[],
    calculation_type="overtime_hours",
    parameters={},  # no validated thresholds
    review_status=RuleStatus.DRAFT,
    reviewed_by=None,
    reviewed_at=None,
)

RULE_REGISTRY: dict[str, RegulatoryRule] = {
    DRAFT_CA_BC_OVERTIME.rule_id: DRAFT_CA_BC_OVERTIME,
}


def get_active_rules(jurisdiction: str, category: str) -> list[RegulatoryRule]:
    return [
        rule
        for rule in RULE_REGISTRY.values()
        if rule.jurisdiction == jurisdiction
        and rule.category == category
        and rule.review_status == RuleStatus.ACTIVE
    ]


def money(value: Decimal) -> Decimal:
    return value.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)


def calculate_regular_wages(*, hourly_rate: Decimal, hours: Decimal) -> Decimal:
    """Deterministic arithmetic helper — not a jurisdiction rule."""
    if hourly_rate < 0 or hours < 0:
        raise ValueError("Rate and hours must be non-negative")
    return money(hourly_rate * hours)


def attempt_overtime_calculation(
    *,
    jurisdiction: str,
    hourly_rate: Decimal,
    hours: Decimal,
) -> dict[str, Any]:
    """Refuse authoritative overtime until an ACTIVE reviewed rule exists."""
    active = get_active_rules(jurisdiction, "OVERTIME")
    if not active:
        return {
            "validation_status": "NO_ACTIVE_RULE",
            "result": None,
            "message": (
                "No ACTIVE, expert-reviewed overtime rule is available for this jurisdiction. "
                "Draft placeholders must not be used for authoritative sandbox results."
            ),
            "applied_rule_ids": [],
        }
    # ACTIVE path would dispatch to allowlisted typed calculators only.
    raise NotImplementedError("ACTIVE overtime calculators not yet implemented")


class RuleEngine:
    """Deterministic rule evaluation used by RegulatoryInferenceEngine."""

    async def evaluate(
        self,
        *,
        scenario: dict[str, Any],
        jurisdiction: Any,
        evidence: Any,
    ) -> list[Any]:
        from app.schemas.answers import CalculationResult
        import re
        from decimal import Decimal

        _ = (scenario, evidence)
        codes = list(getattr(jurisdiction, "codes", []) or [])
        question = str(scenario.get("question") or "")
        hours_m = re.search(r"(\d+(?:\.\d+)?)\s*hours?", question, re.I)
        rate_m = re.search(
            r"\$?\s*(\d+(?:\.\d+)?)\s*(?:per\s*hour|/h|/hr|hourly)", question, re.I
        )

        results: list[CalculationResult] = []
        if hours_m and rate_m:
            hours = Decimal(hours_m.group(1))
            rate = Decimal(rate_m.group(1))
            regular = calculate_regular_wages(hourly_rate=rate, hours=hours)
            results.append(
                CalculationResult(
                    calculation_id="regular_wage_helper",
                    calculation_type="regular_wages",
                    result=str(regular),
                    inputs={"hourly_rate": str(rate), "hours": str(hours)},
                    assumptions=["Arithmetic helper only — not a legal determination."],
                    applied_rule_ids=[],
                    validation_status="ARITHMETIC_ONLY",
                )
            )
            primary = codes[0] if codes else ""
            if "overtime" in question.lower() and primary:
                ot = attempt_overtime_calculation(
                    jurisdiction=primary, hourly_rate=rate, hours=hours
                )
                results.append(
                    CalculationResult(
                        calculation_id="overtime_attempt",
                        calculation_type="overtime",
                        result="null",
                        inputs={"hourly_rate": str(rate), "hours": str(hours)},
                        steps=[ot["message"]],
                        applied_rule_ids=ot.get("applied_rule_ids", []),
                        validation_status=ot["validation_status"],
                    )
                )
        return results
