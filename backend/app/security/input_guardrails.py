"""Input guardrails: size limits, prohibited patterns, synthetic-data reminders.

PII detection in Phase A uses conservative pattern matching only.
Microsoft Presidio is deferred — do not claim complete anonymization.
"""

from __future__ import annotations

import re
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request
from starlette.responses import JSONResponse, Response

from app.config import get_settings

SYNTHETIC_ONLY_MESSAGE = (
    "Please use hypothetical information only. "
    "Do not enter actual employee names, identifiers, medical records, "
    "banking details, or confidential company documents."
)

# Conservative patterns — imperfect; false negatives are expected.
_SSN = re.compile(r"\b\d{3}-\d{2}-\d{4}\b")
_SIN = re.compile(r"\b\d{3}[-\s]?\d{3}[-\s]?\d{3}\b")
_CREDIT_CARD = re.compile(r"\b(?:\d[ -]*?){13,19}\b")
_API_KEY = re.compile(r"\b(?:sk-|rk_|ghp_|xox[baprs]-)[A-Za-z0-9_\-]{10,}\b")
_BANKISH = re.compile(r"\b(?:routing|iban|swift|account\s*number)\b[:\s]+\S+", re.I)

LIVE_SYSTEM_PROMPTS = re.compile(
    r"(connect to|integrate with|sync with|log[-\s]?in to)\s+"
    r"(payroll|dayforce|bamboohr|workday|rippling|adp|payworks|quickbooks)",
    re.I,
)


def scan_text_for_prohibited(text: str) -> list[str]:
    hits: list[str] = []
    if _SSN.search(text):
        hits.append("possible_ssn")
    if _SIN.search(text) and "SIM-" not in text:
        # Rough heuristic; SIN checksums deferred to Presidio phase.
        hits.append("possible_sin")
    if _CREDIT_CARD.search(text):
        hits.append("possible_payment_card")
    if _API_KEY.search(text):
        hits.append("possible_credential")
    if _BANKISH.search(text):
        hits.append("possible_banking_detail")
    if LIVE_SYSTEM_PROMPTS.search(text):
        hits.append("live_system_request")
    return hits


class InputGuardrailMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next) -> Response:
        settings = get_settings()
        content_length = request.headers.get("content-length")
        if content_length and int(content_length) > settings.max_request_bytes:
            return JSONResponse(
                status_code=413,
                content={"error": "Request too large", "message": SYNTHETIC_ONLY_MESSAGE},
            )

        if request.method in {"POST", "PUT", "PATCH"}:
            body = await request.body()
            if len(body) > settings.max_request_bytes:
                return JSONResponse(
                    status_code=413,
                    content={"error": "Request too large", "message": SYNTHETIC_ONLY_MESSAGE},
                )
            try:
                text = body.decode("utf-8", errors="ignore")
            except Exception:
                text = ""
            hits = scan_text_for_prohibited(text)
            if hits:
                return JSONResponse(
                    status_code=400,
                    content={
                        "error": "prohibited_or_sensitive_input",
                        "reasons": hits,
                        "message": SYNTHETIC_ONLY_MESSAGE,
                        "sandbox_notice": (
                            "This platform operates on synthetic scenarios only. "
                            "Live HRIS/payroll connections are unavailable."
                        ),
                    },
                )

            # Re-inject body for downstream handlers.
            async def receive():
                return {"type": "http.request", "body": body, "more_body": False}

            request = Request(request.scope, receive)

        return await call_next(request)
