"""Privacy gateway for inference inputs.

Rejects prohibited data before any model or persistence path.
"""

from __future__ import annotations

from dataclasses import dataclass
from datetime import date

from app.sandbox.pii_detection import SYNTHETIC_ONLY_MESSAGE, scan_text_for_prohibited
from app.schemas.answers import NimbleQueryRequest


class PrivacyValidationError(ValueError):
    def __init__(self, reasons: list[str]):
        self.reasons = reasons
        super().__init__(SYNTHETIC_ONLY_MESSAGE)


@dataclass(frozen=True)
class SanitizedQuery:
    question: str
    jurisdictions: list[str]
    as_of_date: date
    scenario: dict
    is_synthetic: bool
    scenario_id: str | None = None


class PrivacyGateway:
    async def validate(self, request: NimbleQueryRequest) -> SanitizedQuery:
        if not request.is_synthetic:
            raise PrivacyValidationError(["non_synthetic_request"])

        hits = scan_text_for_prohibited(request.question)
        if hits:
            raise PrivacyValidationError(hits)

        return SanitizedQuery(
            question=request.question.strip(),
            jurisdictions=[j.upper() for j in request.jurisdictions],
            as_of_date=request.as_of_date or date.today(),
            scenario={"scenario_id": request.scenario_id, "is_synthetic": True},
            is_synthetic=True,
            scenario_id=request.scenario_id,
        )
