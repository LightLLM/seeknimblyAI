"""Structured regulatory answer contract."""

from __future__ import annotations

from datetime import date, datetime
from enum import Enum
from typing import Any
from uuid import UUID, uuid4

from pydantic import BaseModel, Field, HttpUrl


class EvidenceStatus(str, Enum):
    SUPPORTED = "SUPPORTED"
    PARTIALLY_SUPPORTED = "PARTIALLY_SUPPORTED"
    CONFLICTING = "CONFLICTING"
    OUTDATED = "OUTDATED"
    INSUFFICIENT = "INSUFFICIENT"
    UNSUPPORTED_JURISDICTION = "UNSUPPORTED_JURISDICTION"


class AnswerType(str, Enum):
    GENERAL_HR_INFORMATION = "GENERAL_HR_INFORMATION"
    REGULATORY_QUESTION = "REGULATORY_QUESTION"
    JURISDICTION_COMPARISON = "JURISDICTION_COMPARISON"
    PAYROLL_SIMULATION = "PAYROLL_SIMULATION"
    DOCUMENT_SIMULATION = "DOCUMENT_SIMULATION"
    COMPLIANCE_ASSESSMENT = "COMPLIANCE_ASSESSMENT"
    EMPLOYMENT_SCENARIO = "EMPLOYMENT_SCENARIO"
    REGULATORY_UPDATE = "REGULATORY_UPDATE"
    UNSUPPORTED_REQUEST = "UNSUPPORTED_REQUEST"


class Citation(BaseModel):
    citation_id: str
    source_id: str
    document_version_id: str
    title: str
    publisher: str
    canonical_url: str
    section_reference: str
    authority_type: str
    effective_from: date | None = None
    effective_to: date | None = None
    retrieved_at: datetime | None = None
    supported_claim_ids: list[str] = Field(default_factory=list)


class CalculationResult(BaseModel):
    calculation_id: str
    calculation_type: str
    currency: str = "CAD"
    result: str  # Decimal serialized as string
    inputs: dict[str, Any]
    assumptions: list[str] = Field(default_factory=list)
    applied_rule_ids: list[str] = Field(default_factory=list)
    rule_versions: list[str] = Field(default_factory=list)
    steps: list[str] = Field(default_factory=list)
    effective_date: date | None = None
    source_citations: list[str] = Field(default_factory=list)
    exceptions: list[str] = Field(default_factory=list)
    validation_status: str = "NOT_VALIDATED"


class RegulatoryAnswer(BaseModel):
    answer_id: UUID = Field(default_factory=uuid4)
    answer_type: AnswerType
    scenario_type: str = "HYPOTHETICAL"
    jurisdictions: list[str]
    as_of_date: date
    direct_answer: str
    assumptions: list[str] = Field(default_factory=list)
    requirements: list[str] = Field(default_factory=list)
    exceptions: list[str] = Field(default_factory=list)
    calculations: list[CalculationResult] = Field(default_factory=list)
    citations: list[Citation] = Field(default_factory=list)
    unresolved_questions: list[str] = Field(default_factory=list)
    evidence_status: EvidenceStatus = EvidenceStatus.INSUFFICIENT
    professional_review_recommended: bool = False
    sandbox_notice: str = (
        "Synthetic educational sandbox only. Not legal advice. "
        "No live HRIS, payroll, banking, or government filing connectivity."
    )


class NimbleQueryRequest(BaseModel):
    question: str = Field(min_length=3, max_length=4000)
    jurisdictions: list[str] = Field(default_factory=list)
    as_of_date: date | None = None
    scenario_id: str | None = None
    is_synthetic: bool = True


class ProgressEvent(BaseModel):
    event: str
    detail: str | None = None
