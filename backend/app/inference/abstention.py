"""Evidence-based abstention helpers."""

from __future__ import annotations

from datetime import date

from app.schemas.answers import AnswerType, EvidenceStatus, RegulatoryAnswer

ABSTENTION_TEXT = (
    "I could not verify the applicable requirement from an approved "
    "authoritative source for this scenario. Additional information or "
    "professional review is required."
)


def insufficient_evidence_answer(
    *,
    answer_type: AnswerType,
    jurisdictions: list[str],
    as_of_date: date,
    unresolved: list[str] | None = None,
) -> RegulatoryAnswer:
    return RegulatoryAnswer(
        answer_type=answer_type,
        jurisdictions=jurisdictions,
        as_of_date=as_of_date,
        direct_answer=ABSTENTION_TEXT,
        assumptions=["Query treated as a synthetic hypothetical scenario."],
        unresolved_questions=unresolved or [],
        evidence_status=EvidenceStatus.INSUFFICIENT,
        professional_review_recommended=True,
    )
