"""Approved-evidence retrieval facade.

Phase A: no approved chunks are published, so searches return insufficient evidence.
Does not answer from model memory. Does not invent citations.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from datetime import date


@dataclass(frozen=True)
class EvidenceItem:
    chunk_id: str
    source_id: str
    document_version_id: str
    title: str
    publisher: str
    canonical_url: str
    section_reference: str
    authority_type: str
    jurisdiction: str
    content: str
    effective_from: date | None = None
    effective_to: date | None = None


@dataclass
class EvidenceBundle:
    items: list[EvidenceItem] = field(default_factory=list)
    approved_only: bool = True

    @property
    def is_sufficient(self) -> bool:
        # Material regulatory answers require at least one approved evidence item.
        return len(self.items) > 0


class EvidenceRetriever:
    """Hybrid retrieval stub — returns empty until ingestion + review publish chunks."""

    async def search(
        self,
        *,
        query: str,
        jurisdictions: list[str],
        effective_date: date | None,
        approved_only: bool = True,
    ) -> EvidenceBundle:
        _ = (query, jurisdictions, effective_date, approved_only)
        # Intentionally empty: no reviewed/approved corpus in Phase A.
        return EvidenceBundle(items=[], approved_only=approved_only)
