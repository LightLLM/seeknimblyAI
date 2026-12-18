"""Jurisdiction resolution — never from IP/geo alone."""

from __future__ import annotations

import re
from dataclasses import dataclass

from app.inference.abstention import insufficient_evidence_answer
from app.inference.intent_classifier import classify_intent
from app.inference.privacy_gateway import SanitizedQuery
from app.schemas.answers import AnswerType, RegulatoryAnswer
from app.services.jurisdictions import get_jurisdiction

_CODE = re.compile(r"\b((?:CA|US)-[A-Z]{2,3})\b", re.I)

_NAME_MAP = {
    "british columbia": "CA-BC",
    "bc": "CA-BC",
    "ontario": "CA-ON",
    "alberta": "CA-AB",
    "quebec": "CA-QC",
    "california": "US-CA",
    "washington": "US-WA",
    "texas": "US-TX",
    "new york": "US-NY",
    "federal canada": "CA-FED",
    "us federal": "US-FED",
}


@dataclass(frozen=True)
class JurisdictionResolution:
    codes: list[str]
    requires_clarification: bool
    clarification_questions: list[str]
    answer_type: AnswerType
    as_of_date: object

    def clarification_response(self) -> RegulatoryAnswer:
        return insufficient_evidence_answer(
            answer_type=self.answer_type,
            jurisdictions=[],
            as_of_date=self.as_of_date,  # type: ignore[arg-type]
            unresolved=self.clarification_questions,
        )


def resolve_jurisdictions_from_text(
    question: str, explicit: list[str] | None = None
) -> list[str]:
    found: list[str] = []
    for code in explicit or []:
        j = get_jurisdiction(code)
        if j:
            found.append(j.code)
    for match in _CODE.findall(question):
        j = get_jurisdiction(match.upper())
        if j and j.code not in found:
            found.append(j.code)
    q = question.lower()
    for name, code in _NAME_MAP.items():
        if name in q and code not in found:
            found.append(code)
    return found


# Backward-compatible helper used by older call sites/tests.
def resolve_jurisdictions(request) -> list[str]:
    return resolve_jurisdictions_from_text(request.question, request.jurisdictions)


class JurisdictionResolver:
    async def resolve(self, sanitized: SanitizedQuery) -> JurisdictionResolution:
        codes = resolve_jurisdictions_from_text(sanitized.question, sanitized.jurisdictions)
        answer_type = classify_intent(sanitized.question)
        if not codes:
            return JurisdictionResolution(
                codes=[],
                requires_clarification=True,
                clarification_questions=[
                    "Which jurisdiction applies (country + province/state/work location)?"
                ],
                answer_type=answer_type,
                as_of_date=sanitized.as_of_date,
            )
        return JurisdictionResolution(
            codes=codes,
            requires_clarification=False,
            clarification_questions=[],
            answer_type=answer_type,
            as_of_date=sanitized.as_of_date,
        )
