"""EU AI Act intended-purpose gates (engineering controls, not legal certification)."""

from __future__ import annotations

from dataclasses import dataclass
from enum import Enum


class AiActRiskBand(str, Enum):
    PROHIBITED = "PROHIBITED"
    HIGH_RISK_EMPLOYMENT = "HIGH_RISK_EMPLOYMENT"
    LIMITED_TRANSPARENCY = "LIMITED_TRANSPARENCY"
    MINIMAL = "MINIMAL"
    REVIEW_REQUIRED = "REVIEW_REQUIRED"


_PROHIBITED_PURPOSES = {
    "emotion recognition",
    "behavioral surveillance",
    "social scoring",
    "untargeted scraping of faces",
}

_HIGH_RISK_KEYWORDS = {
    "hire",
    "hiring",
    "terminate",
    "termination",
    "rank employees",
    "employee ranking",
    "compensation decision",
    "promotion decision",
    "performance scoring of workers",
}


@dataclass(frozen=True)
class IntendedPurposeAssessment:
    purpose: str
    risk_band: AiActRiskBand
    production_allowed: bool
    reasons: list[str]
    human_oversight_required: bool
    legal_review_required: bool
    note: str = (
        "Engineering assessment only. Not a conformity assessment or legal opinion. "
        "Use current consolidated legislation and qualified counsel before EU production."
    )


def assess_intended_purpose(purpose: str) -> IntendedPurposeAssessment:
    p = purpose.lower().strip()
    reasons: list[str] = []

    for banned in _PROHIBITED_PURPOSES:
        if banned in p:
            return IntendedPurposeAssessment(
                purpose=purpose,
                risk_band=AiActRiskBand.PROHIBITED,
                production_allowed=False,
                reasons=[f"prohibited_practice:{banned}"],
                human_oversight_required=True,
                legal_review_required=True,
            )

    for kw in _HIGH_RISK_KEYWORDS:
        if kw in p:
            reasons.append(f"high_risk_employment_signal:{kw}")

    if reasons:
        return IntendedPurposeAssessment(
            purpose=purpose,
            risk_band=AiActRiskBand.HIGH_RISK_EMPLOYMENT,
            production_allowed=False,
            reasons=reasons + ["eu_ai_act_obligations_not_satisfied_in_platform"],
            human_oversight_required=True,
            legal_review_required=True,
        )

    # Administrative / educational sandbox purposes remain review-required for EU prod.
    if any(x in p for x in ("onboarding checklist", "synthetic", "educational", "sandbox")):
        return IntendedPurposeAssessment(
            purpose=purpose,
            risk_band=AiActRiskBand.LIMITED_TRANSPARENCY,
            production_allowed=False,  # still false until DPIA + counsel
            reasons=["administrative_support_candidate", "eu_production_requires_legal_signoff"],
            human_oversight_required=True,
            legal_review_required=True,
        )

    return IntendedPurposeAssessment(
        purpose=purpose,
        risk_band=AiActRiskBand.REVIEW_REQUIRED,
        production_allowed=False,
        reasons=["unclassified_purpose_requires_review"],
        human_oversight_required=True,
        legal_review_required=True,
    )
