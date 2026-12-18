import pytest

from app.agents.citation_verifier import CitationValidator
from app.inference.jurisdiction_resolver import JurisdictionResolver
from app.inference.model_gateway import ModelGateway
from app.inference.privacy_gateway import PrivacyGateway
from app.inference.reasoning_pipeline import RegulatoryInferenceEngine
from app.retrieval.evidence_retriever import EvidenceBundle, EvidenceItem, EvidenceRetriever
from app.rules.engine import RuleEngine
from app.schemas.answers import EvidenceStatus, NimbleQueryRequest
from app.security.output_guardrails import OutputValidator, RequestContext
from datetime import date


class EmptyRetriever(EvidenceRetriever):
    async def search(self, **kwargs) -> EvidenceBundle:
        return EvidenceBundle(items=[])


class SeededRetriever(EvidenceRetriever):
    async def search(self, **kwargs) -> EvidenceBundle:
        return EvidenceBundle(
            items=[
                EvidenceItem(
                    chunk_id="chk-1",
                    source_id="src-1",
                    document_version_id="dv-1",
                    title="Example Employment Standards Excerpt",
                    publisher="Example Publisher",
                    canonical_url="https://www.bclaws.gov.bc.ca/example",
                    section_reference="s.1",
                    authority_type="statute",
                    jurisdiction="CA-BC",
                    content="Synthetic fixture text for citation wiring tests only.",
                    effective_from=date(2024, 1, 1),
                )
            ]
        )


def make_engine(retriever: EvidenceRetriever | None = None) -> RegulatoryInferenceEngine:
    return RegulatoryInferenceEngine(
        privacy_gateway=PrivacyGateway(),
        jurisdiction_resolver=JurisdictionResolver(),
        evidence_retriever=retriever or EmptyRetriever(),
        rule_engine=RuleEngine(),
        model_gateway=ModelGateway(),
        citation_validator=CitationValidator(),
        output_validator=OutputValidator(),
    )


@pytest.mark.asyncio
async def test_engine_abstains_without_evidence():
    engine = make_engine()
    answer = await engine.answer(
        NimbleQueryRequest(
            question="What leave rules apply in British Columbia for a hypothetical worker?",
            is_synthetic=True,
        ),
        RequestContext(tenant_id="t1", account_id="u1"),
    )
    assert answer.evidence_status == EvidenceStatus.INSUFFICIENT
    assert "could not verify" in answer.direct_answer.lower()


@pytest.mark.asyncio
async def test_engine_asks_for_jurisdiction():
    engine = make_engine()
    answer = await engine.answer(
        NimbleQueryRequest(question="What is overtime for a hypothetical employee?", is_synthetic=True)
    )
    assert answer.evidence_status == EvidenceStatus.INSUFFICIENT
    assert any("jurisdiction" in q.lower() for q in answer.unresolved_questions)


@pytest.mark.asyncio
async def test_engine_rejects_pii_in_privacy_gateway():
    engine = make_engine()
    answer = await engine.answer(
        NimbleQueryRequest(
            question="Real employee SSN is 123-45-6789",
            jurisdictions=["CA-BC"],
            is_synthetic=True,
        )
    )
    assert answer.answer_type.value == "UNSUPPORTED_REQUEST"
    assert any("ssn" in r for r in answer.unresolved_questions)


@pytest.mark.asyncio
async def test_engine_with_seeded_evidence_passes_citation_path():
    engine = make_engine(SeededRetriever())
    answer = await engine.answer(
        NimbleQueryRequest(
            question="Hypothetical employment standards question in British Columbia",
            jurisdictions=["CA-BC"],
            is_synthetic=True,
        )
    )
    assert answer.evidence_status == EvidenceStatus.SUPPORTED
    assert answer.citations
    assert answer.citations[0].canonical_url.startswith("https://")
