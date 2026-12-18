"""Lightweight keyword intent classifier (no LLM required in Phase A)."""

from __future__ import annotations

from app.schemas.answers import AnswerType


def classify_intent(question: str) -> AnswerType:
    q = question.lower()
    if any(x in q for x in ("compare", "versus", " vs ", "difference between")):
        return AnswerType.JURISDICTION_COMPARISON
    if any(x in q for x in ("overtime", "wage", "payroll", "vacation pay", "holiday pay")):
        return AnswerType.PAYROLL_SIMULATION
    if any(x in q for x in ("update", "changed", "amendment", "new law")):
        return AnswerType.REGULATORY_UPDATE
    if any(x in q for x in ("onboard", "offer letter", "terminate", "probation")):
        return AnswerType.EMPLOYMENT_SCENARIO
    if any(x in q for x in ("compliant", "compliance", "risk")):
        return AnswerType.COMPLIANCE_ASSESSMENT
    if any(x in q for x in ("connect to", "workday", "bamboohr", "adp", "payroll system")):
        return AnswerType.UNSUPPORTED_REQUEST
    if any(x in q for x in ("act", "regulation", "employment standards", "flsa", "esa")):
        return AnswerType.REGULATORY_QUESTION
    return AnswerType.GENERAL_HR_INFORMATION
