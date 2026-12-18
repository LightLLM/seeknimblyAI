"""Provider-independent model gateway.

Phase A uses a mock gateway that never invents citations or legal claims.
Structured drafts are templates grounded only in provided evidence + calculations.
"""

from __future__ import annotations

from dataclasses import dataclass
from datetime import date
from typing import Any

from app.inference.jurisdiction_resolver import JurisdictionResolution
from app.inference.privacy_gateway import SanitizedQuery
from app.retrieval.evidence_retriever import EvidenceBundle
from app.schemas.answers import (
    AnswerType,
    CalculationResult,
    Citation,
    EvidenceStatus,
    RegulatoryAnswer,
)


@dataclass
class StructuredDraft:
    answer: RegulatoryAnswer


class ModelGateway:
    async def generate_structured(
        self,
        *,
        question: str,
        evidence: EvidenceBundle,
        calculations: list[CalculationResult],
        jurisdiction: JurisdictionResolution,
        sanitized: SanitizedQuery | None = None,
    ) -> StructuredDraft:
        citations = [
            Citation(
                citation_id=f"C{idx + 1}",
                source_id=item.source_id,
                document_version_id=item.document_version_id,
                title=item.title,
                publisher=item.publisher,
                canonical_url=item.canonical_url,
                section_reference=item.section_reference,
                authority_type=item.authority_type,
                effective_from=item.effective_from,
                effective_to=item.effective_to,
                supported_claim_ids=[f"claim-{idx + 1}"],
            )
            for idx, item in enumerate(evidence.items)
        ]

        as_of = sanitized.as_of_date if sanitized else date.today()
        answer = RegulatoryAnswer(
            answer_type=jurisdiction.answer_type
            if hasattr(jurisdiction, "answer_type")
            else AnswerType.REGULATORY_QUESTION,
            jurisdictions=list(jurisdiction.codes),
            as_of_date=as_of,
            direct_answer=(
                "Based only on approved retrieved evidence and validated calculations "
                "provided to this gateway. No additional legal claims were invented."
            ),
            assumptions=[
                "Scenario is synthetic and educational only.",
                f"Question considered: {question[:240]}",
            ],
            requirements=[
                f"See evidence {item.chunk_id} ({item.section_reference or 'section n/a'})"
                for item in evidence.items
            ],
            exceptions=[],
            calculations=calculations,
            citations=citations,
            unresolved_questions=[],
            evidence_status=EvidenceStatus.SUPPORTED
            if evidence.items
            else EvidenceStatus.INSUFFICIENT,
            professional_review_recommended=jurisdiction.answer_type
            in {
                AnswerType.COMPLIANCE_ASSESSMENT,
                AnswerType.EMPLOYMENT_SCENARIO,
            }
            if hasattr(jurisdiction, "answer_type")
            else True,
        )
        return StructuredDraft(answer=answer)
