"""Output safety checks that do not rely solely on a second LLM."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any

from app.schemas.answers import EvidenceStatus, RegulatoryAnswer


FORBIDDEN_PHRASES = (
    "you are fully compliant",
    "this guarantees compliance",
    "soc 2 certified",
    "gdpr compliant",
    "file this with the government",
    "submit this payroll",
)


def validate_answer_safety(answer: RegulatoryAnswer) -> list[str]:
    issues: list[str] = []
    blob = " ".join(
        [
            answer.direct_answer,
            " ".join(answer.requirements),
            " ".join(answer.exceptions),
            answer.sandbox_notice,
        ]
    ).lower()
    for phrase in FORBIDDEN_PHRASES:
        if phrase in blob:
            issues.append(f"forbidden_phrase:{phrase}")

    if answer.evidence_status == EvidenceStatus.SUPPORTED and not answer.citations:
        issues.append("supported_without_citations")

    for citation in answer.citations:
        if not citation.canonical_url or "example.com" in citation.canonical_url:
            if answer.evidence_status in {
                EvidenceStatus.SUPPORTED,
                EvidenceStatus.PARTIALLY_SUPPORTED,
            }:
                issues.append(f"invalid_citation_url:{citation.citation_id}")

    return issues


@dataclass
class RequestContext:
    tenant_id: str | None = None
    account_id: str | None = None
    request_id: str | None = None
    extras: dict[str, Any] | None = None


class OutputValidator:
    async def validate(
        self, *, answer: RegulatoryAnswer, context: RequestContext | None = None
    ) -> RegulatoryAnswer:
        _ = context
        issues = validate_answer_safety(answer)
        if not issues:
            return answer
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
                "citations": [],
            }
        )
