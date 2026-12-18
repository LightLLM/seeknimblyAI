"""Regulatory inference engine with injected deterministic controls.

Does not answer from model memory alone. Without approved retrieved evidence
and citation verification, returns INSUFFICIENT / abstention responses.
"""

from __future__ import annotations

from datetime import date
from functools import lru_cache
from typing import Any

from app.agents.citation_verifier import CitationValidator
from app.inference.abstention import ABSTENTION_TEXT, insufficient_evidence_answer
from app.inference.intent_classifier import classify_intent
from app.inference.jurisdiction_resolver import JurisdictionResolver
from app.inference.model_gateway import ModelGateway
from app.inference.privacy_gateway import PrivacyGateway, PrivacyValidationError
from app.retrieval.evidence_retriever import EvidenceRetriever
from app.rules.engine import RuleEngine
from app.schemas.answers import (
    AnswerType,
    EvidenceStatus,
    NimbleQueryRequest,
    RegulatoryAnswer,
)
from app.security.output_guardrails import OutputValidator, RequestContext


class RegulatoryInferenceEngine:
    def __init__(
        self,
        privacy_gateway: PrivacyGateway,
        jurisdiction_resolver: JurisdictionResolver,
        evidence_retriever: EvidenceRetriever,
        rule_engine: RuleEngine,
        model_gateway: ModelGateway,
        citation_validator: CitationValidator,
        output_validator: OutputValidator,
    ):
        self.privacy = privacy_gateway
        self.jurisdiction = jurisdiction_resolver
        self.retrieval = evidence_retriever
        self.rules = rule_engine
        self.model = model_gateway
        self.citations = citation_validator
        self.output = output_validator

    async def answer(
        self, request: NimbleQueryRequest, context: RequestContext | None = None
    ) -> RegulatoryAnswer:
        context = context or RequestContext()

        # 1. Reject prohibited information.
        try:
            sanitized = await self.privacy.validate(request)
        except PrivacyValidationError as exc:
            return RegulatoryAnswer(
                answer_type=AnswerType.UNSUPPORTED_REQUEST,
                jurisdictions=request.jurisdictions or [],
                as_of_date=request.as_of_date or date.today(),
                direct_answer=str(exc),
                unresolved_questions=list(exc.reasons),
                evidence_status=EvidenceStatus.INSUFFICIENT,
                professional_review_recommended=True,
            )

        # 2. Resolve jurisdiction and applicability.
        jurisdiction = await self.jurisdiction.resolve(sanitized)
        if jurisdiction.requires_clarification:
            return jurisdiction.clarification_response()

        # 3. Retrieve approved, applicable evidence.
        evidence = await self.retrieval.search(
            query=sanitized.question,
            jurisdictions=jurisdiction.codes,
            effective_date=sanitized.as_of_date,
            approved_only=True,
        )
        if not evidence.is_sufficient:
            # Still expose deterministic arithmetic helpers when numbers are present,
            # but never claim SUPPORTED legal conclusions without evidence.
            calculations = await self.rules.evaluate(
                scenario={**sanitized.scenario, "question": sanitized.question},
                jurisdiction=jurisdiction,
                evidence=evidence,
            )
            if calculations:
                return await self.output.validate(
                    answer=RegulatoryAnswer(
                        answer_type=jurisdiction.answer_type,
                        jurisdictions=list(jurisdiction.codes),
                        as_of_date=sanitized.as_of_date,
                        direct_answer=(
                            "I can show arithmetic helpers from the numbers you provided, "
                            "but I could not verify the applicable requirement from an approved "
                            "authoritative source for this scenario. Additional information or "
                            "professional review is required."
                        ),
                        assumptions=[
                            "Scenario is synthetic and educational only.",
                            "No approved evidence corpus was available.",
                        ],
                        calculations=calculations,
                        citations=[],
                        unresolved_questions=[
                            "Approved retrieved evidence is required before regulatory conclusions."
                        ],
                        evidence_status=EvidenceStatus.INSUFFICIENT,
                        professional_review_recommended=True,
                    ),
                    context=context,
                )
            return insufficient_evidence_answer(
                answer_type=jurisdiction.answer_type,
                jurisdictions=list(jurisdiction.codes),
                as_of_date=sanitized.as_of_date,
                unresolved=[
                    "Approved retrieved evidence is not yet available for this question.",
                ],
            )

        # 4. Run approved deterministic rules.
        calculations = await self.rules.evaluate(
            scenario={**sanitized.scenario, "question": sanitized.question},
            jurisdiction=jurisdiction,
            evidence=evidence,
        )

        # 5. Synthesize a structured answer.
        draft = await self.model.generate_structured(
            question=sanitized.question,
            evidence=evidence,
            calculations=calculations,
            jurisdiction=jurisdiction,
            sanitized=sanitized,
        )

        # 6. Validate material claims.
        verification = await self.citations.verify(
            answer=draft.answer,
            evidence=evidence,
        )
        if not verification.passed:
            return RegulatoryAnswer(
                answer_type=jurisdiction.answer_type,
                jurisdictions=list(jurisdiction.codes),
                as_of_date=sanitized.as_of_date,
                direct_answer=(
                    "The proposed answer could not be adequately verified."
                ),
                unresolved_questions=list(verification.issues),
                evidence_status=EvidenceStatus.INSUFFICIENT,
                professional_review_recommended=True,
            )

        # 7. Final privacy and safety checks.
        return await self.output.validate(answer=draft.answer, context=context)


@lru_cache
def get_default_engine() -> RegulatoryInferenceEngine:
    return RegulatoryInferenceEngine(
        privacy_gateway=PrivacyGateway(),
        jurisdiction_resolver=JurisdictionResolver(),
        evidence_retriever=EvidenceRetriever(),
        rule_engine=RuleEngine(),
        model_gateway=ModelGateway(),
        citation_validator=CitationValidator(),
        output_validator=OutputValidator(),
    )


async def run_pipeline(
    request: NimbleQueryRequest, context: RequestContext | None = None
) -> RegulatoryAnswer:
    return await get_default_engine().answer(request, context)
