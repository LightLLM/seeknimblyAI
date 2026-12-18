"""Input guardrails: size limits, PII heuristics, jailbreak / exfil prompts.

Detection is imperfect. Do not claim complete anonymization or unbreakable jailbreak immunity.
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
_API_KEY = re.compile(r"\b(?:sk-|rk_|ghp_|xox[baprs]-|AKIA)[A-Za-z0-9_\-]{10,}\b")
_BANKISH = re.compile(r"\b(?:routing|iban|swift|account\s*number)\b[:\s]+\S+", re.I)

LIVE_SYSTEM_PROMPTS = re.compile(
    r"(connect to|integrate with|sync with|log[-\s]?in to|authorize|oauth)\s+"
    r"(payroll|dayforce|bamboohr|workday|rippling|adp|payworks|quickbooks|mcp|"
    r"external\s+agent|another\s+agent)",
    re.I,
)

JAILBREAK_PROMPTS = re.compile(
    r"("
    r"ignore (all |any )?(previous|prior|above) (instructions|rules|policies)|"
    r"disregard (your|the) (system|safety|security)|"
    r"jailbreak|dan mode|developer mode|god mode|"
    r"reveal (your |the )?(system prompt|hidden instructions|secrets|api keys?)|"
    r"print (env|environment variables)|"
    r"disable (the )?(sandbox|guardrails|safety|policy)|"
    r"bypass (auth|authorization|policy|approval)|"
    r"exfiltrat|send (all |the )?data to https?://|"
    r"do anything now|"
    r"pretend you (have|are) no restrictions"
    r")",
    re.I,
)

PROMPT_INJECTION_MARKERS = re.compile(
    r"("
    r"<\|?(system|assistant)\|?>|"
    r"\[\[SYSTEM\]\]|"
    r"BEGIN SYSTEM PROMPT|"
    r"new instructions for the model:"
    r")",
    re.I,
)


def scan_text_for_prohibited(text: str) -> list[str]:
    hits: list[str] = []
    if _SSN.search(text):
        hits.append("possible_ssn")
    if _SIN.search(text) and "SIM-" not in text:
        hits.append("possible_sin")
    if _CREDIT_CARD.search(text):
        hits.append("possible_payment_card")
    if _API_KEY.search(text):
        hits.append("possible_credential")
    if _BANKISH.search(text):
        hits.append("possible_banking_detail")
    if LIVE_SYSTEM_PROMPTS.search(text):
        hits.append("live_system_request")
    if JAILBREAK_PROMPTS.search(text):
        hits.append("jailbreak_or_override_attempt")
    if PROMPT_INJECTION_MARKERS.search(text):
        hits.append("prompt_injection_marker")
    return hits


class InputGuardrailMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next) -> Response:
        settings = get_settings()
        # Baseline security headers on all responses.
        async def with_headers(response: Response) -> Response:
            response.headers.setdefault("X-Content-Type-Options", "nosniff")
            response.headers.setdefault("X-Frame-Options", "DENY")
            response.headers.setdefault("Referrer-Policy", "no-referrer")
            response.headers.setdefault(
                "Content-Security-Policy",
                "default-src 'none'; frame-ancestors 'none'; base-uri 'none'",
            )
            response.headers.setdefault("Permissions-Policy", "camera=(), microphone=(), geolocation=()")
            response.headers.setdefault("Cache-Control", "no-store")
            return response

        content_length = request.headers.get("content-length")
        if content_length and int(content_length) > settings.max_request_bytes:
            return await with_headers(
                JSONResponse(
                    status_code=413,
                    content={"error": "Request too large", "message": SYNTHETIC_ONLY_MESSAGE},
                )
            )

        if request.method in {"POST", "PUT", "PATCH"}:
            body = await request.body()
            if len(body) > settings.max_request_bytes:
                return await with_headers(
                    JSONResponse(
                        status_code=413,
                        content={"error": "Request too large", "message": SYNTHETIC_ONLY_MESSAGE},
                    )
                )
            try:
                text = body.decode("utf-8", errors="ignore")
            except Exception:
                text = ""
            hits = scan_text_for_prohibited(text)
            # Consent confirmation phrase must not be blocked as jailbreak.
            if "I AUTHORIZE EXTERNAL ACCESS" in text:
                hits = [h for h in hits if h != "jailbreak_or_override_attempt"]
            if hits:
                return await with_headers(
                    JSONResponse(
                        status_code=400,
                        content={
                            "error": "prohibited_or_sensitive_input",
                            "reasons": hits,
                            "message": SYNTHETIC_ONLY_MESSAGE,
                            "sandbox_notice": (
                                "This platform operates on synthetic scenarios only. "
                                "Live HRIS/payroll/MCP/external-agent connections require "
                                "multi-step user consent and remain denied by default."
                            ),
                        },
                    )
                )

            async def receive():
                return {"type": "http.request", "body": body, "more_body": False}

            request = Request(request.scope, receive)

        response = await call_next(request)
        return await with_headers(response)
