"""Output safety checks that do not rely solely on a second LLM."""

from __future__ import annotations

from app.schemas.answers import RegulatoryAnswer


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

    if answer.evidence_status == "SUPPORTED" and not answer.citations:
        issues.append("supported_without_citations")

    for citation in answer.citations:
        if not citation.canonical_url or "example.com" in citation.canonical_url:
            # Invented/placeholder URLs are not allowed for material claims.
            if answer.evidence_status in {"SUPPORTED", "PARTIALLY_SUPPORTED"}:
                issues.append(f"invalid_citation_url:{citation.citation_id}")

    return issues
