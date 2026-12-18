"""Phase A inference pipeline with honest abstention.

Does not answer from model memory alone. Without approved retrieved evidence
and ACTIVE rules, returns INSUFFICIENT / abstention responses.
"""

from __future__ import annotations

from datetime import date, datetime, timezone

from app.inference.intent_classifier import classify_intent
from app.inference.jurisdiction_resolver import resolve_jurisdictions
from app.inference.abstention import insufficient_evidence_answer
from app.rules.engine import attempt_overtime_calculation, calculate_regular_wages
from app.schemas.answers import (
    AnswerType,
    CalculationResult,
    EvidenceStatus,
    NimbleQueryRequest,
    RegulatoryAnswer,
)
from app.security.output_guardrails import validate_answer_safety
from decimal import Decimal
import re


_HOURS = re.compile(r"(\d+(?:\.\d+)?)\s*hours?", re.I)
_RATE = re.compile(r"\$?\s*(\d+(?:\.\d+)?)\s*(?:per\s*hour|/h|/hr|hourly)", re.I)


def run_pipeline(request: NimbleQueryRequest) -> RegulatoryAnswer:
    if not request.is_synthetic:
        return RegulatoryAnswer(
            answer_type=AnswerType.UNSUPPORTED_REQUEST,
            jurisdictions=request.jurisdictions or [],
            as_of_date=request.as_of_date or date.today(),
            direct_answer="Only synthetic hypothetical scenarios are supported.",
            evidence_status=EvidenceStatus.INSUFFICIENT,
            professional_review_recommended=True,
        )

    intent = classify_intent(request.question)
    jurisdictions = resolve_jurisdictions(request)
    as_of = request.as_of_date or date.today()

    if not jurisdictions:
        answer = insufficient_evidence_answer(
            answer_type=intent,
            jurisdictions=[],
            as_of_date=as_of,
            unresolved=["Which jurisdiction applies (country + province/state/work location)?"],
        )
        return _finalize(answer)

    # Deterministic regular-wage helper (not a legal rule).
    if intent == AnswerType.PAYROLL_SIMULATION and "overtime" in request.question.lower():
        hours_m = _HOURS.search(request.question)
        rate_m = _RATE.search(request.question)
        if hours_m and rate_m and jurisdictions[0] == "CA-BC":
            hours = Decimal(hours_m.group(1))
            rate = Decimal(rate_m.group(1))
            ot = attempt_overtime_calculation(
                jurisdiction="CA-BC", hourly_rate=rate, hours=hours
            )
            regular = calculate_regular_wages(hourly_rate=rate, hours=hours)
            return _finalize(
                RegulatoryAnswer(
                    answer_type=AnswerType.PAYROLL_SIMULATION,
                    jurisdictions=jurisdictions,
                    as_of_date=as_of,
                    direct_answer=(
                        "I can compute hypothetical regular wages from the numbers you provided, "
                        "but I cannot produce an authoritative BC overtime result because no ACTIVE, "
                        "expert-reviewed overtime rule is loaded yet."
                    ),
                    assumptions=[
                        "Scenario is synthetic and educational only.",
                        f"Interpreted hourly rate as {rate} and hours as {hours}.",
                        "No ACTIVE overtime rule applied.",
                    ],
                    requirements=[],
                    exceptions=[],
                    calculations=[
                        CalculationResult(
                            calculation_id="regular_wage_helper",
                            calculation_type="regular_wages",
                            result=str(regular),
                            inputs={"hourly_rate": str(rate), "hours": str(hours)},
                            assumptions=["Arithmetic helper only — not a legal determination."],
                            applied_rule_ids=[],
                            validation_status="ARITHMETIC_ONLY",
                        ),
                        CalculationResult(
                            calculation_id="overtime_attempt",
                            calculation_type="overtime",
                            result="null",
                            inputs={"hourly_rate": str(rate), "hours": str(hours)},
                            assumptions=[],
                            applied_rule_ids=[],
                            steps=[ot["message"]],
                            validation_status=ot["validation_status"],
                        ),
                    ],
                    citations=[],
                    unresolved_questions=[
                        "Expert-reviewed ACTIVE BC overtime parameters and citations are required."
                    ],
                    evidence_status=EvidenceStatus.INSUFFICIENT,
                    professional_review_recommended=True,
                )
            )

    # Default: abstain until retrieval + citation verification are populated.
    return _finalize(
        insufficient_evidence_answer(
            answer_type=intent,
            jurisdictions=jurisdictions,
            as_of_date=as_of,
            unresolved=[
                "Approved retrieved evidence is not yet available for this question in Phase A.",
            ],
        )
    )


def _finalize(answer: RegulatoryAnswer) -> RegulatoryAnswer:
    issues = validate_answer_safety(answer)
    if issues:
        return answer.model_copy(
            update={
                "evidence_status": EvidenceStatus.INSUFFICIENT,
                "direct_answer": (
                    "I could not verify the applicable requirement from an approved "
                    "authoritative source for this scenario. Additional information or "
                    "professional review is required."
                ),
                "unresolved_questions": [*answer.unresolved_questions, *issues],
                "professional_review_recommended": True,
            }
        )
    return answer
