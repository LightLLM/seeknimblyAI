"""Citation verification — deterministic, not LLM-only."""

from __future__ import annotations

from dataclasses import dataclass, field
from urllib.parse import urlparse

from app.retrieval.evidence_retriever import EvidenceBundle
from app.schemas.answers import RegulatoryAnswer


@dataclass
class CitationVerification:
    passed: bool
    issues: list[str] = field(default_factory=list)


class CitationValidator:
    async def verify(
        self, *, answer: RegulatoryAnswer, evidence: EvidenceBundle
    ) -> CitationVerification:
        issues: list[str] = []
        evidence_ids = {item.chunk_id for item in evidence.items}
        evidence_urls = {item.canonical_url for item in evidence.items}
        evidence_source_ids = {item.source_id for item in evidence.items}

        if answer.evidence_status.value in {"SUPPORTED", "PARTIALLY_SUPPORTED"}:
            if not answer.citations:
                issues.append("material_claims_missing_citations")

        for citation in answer.citations:
            if citation.source_id not in evidence_source_ids:
                issues.append(f"unknown_source:{citation.citation_id}")
            if citation.canonical_url not in evidence_urls:
                issues.append(f"url_not_from_evidence:{citation.citation_id}")
            parsed = urlparse(citation.canonical_url)
            if parsed.scheme != "https" or not parsed.netloc:
                issues.append(f"invalid_url:{citation.citation_id}")
            if "example.com" in citation.canonical_url:
                issues.append(f"placeholder_url:{citation.citation_id}")

        # Every citation must map to retrieved evidence; no invented IDs.
        if answer.citations and not evidence_ids:
            issues.append("citations_without_evidence_store")

        return CitationVerification(passed=not issues, issues=issues)
