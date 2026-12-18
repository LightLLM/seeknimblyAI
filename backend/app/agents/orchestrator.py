"""User-facing Nimble orchestrator.

Delegates to specialist agents once activated. Phase A routes through the
structured inference pipeline and refuses live-system requests.
"""

from __future__ import annotations

from app.inference.reasoning_pipeline import run_pipeline
from app.sandbox.isolation import assert_no_live_connectors
from app.schemas.answers import NimbleQueryRequest, RegulatoryAnswer, AnswerType, EvidenceStatus
from datetime import date


def handle_query(request: NimbleQueryRequest) -> RegulatoryAnswer:
    assert_no_live_connectors()
    q = request.question.lower()
    if any(
        phrase in q
        for phrase in (
            "connect to payroll",
            "connect to dayforce",
            "connect to bamboohr",
            "connect to workday",
            "connect to rippling",
            "connect to adp",
        )
    ):
        return RegulatoryAnswer(
            answer_type=AnswerType.UNSUPPORTED_REQUEST,
            jurisdictions=request.jurisdictions or [],
            as_of_date=request.as_of_date or date.today(),
            direct_answer=(
                "Live payroll and HRIS connectors are unavailable. "
                "This sandbox has no connectivity to Dayforce, BambooHR, Workday, "
                "Rippling, ADP, Payworks, QuickBooks payroll, or similar systems."
            ),
            evidence_status=EvidenceStatus.INSUFFICIENT,
            professional_review_recommended=False,
            sandbox_notice=(
                "Sandbox isolation enforced: no live HRIS/payroll/banking/government filing connectors."
            ),
        )
    return run_pipeline(request)
