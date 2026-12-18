"""Multi-step, audited consent for external MCP / AI agents / HRIS / payroll.

Default: DENY. No connection without three explicit user confirmations.
Does not claim unbreakable security — reduces accidental and casual abuse.
"""

from __future__ import annotations

import hashlib
import secrets
import uuid
from dataclasses import dataclass, field
from datetime import datetime, timedelta, timezone
from enum import Enum


class ExternalSystemKind(str, Enum):
    MCP_SERVER = "MCP_SERVER"
    EXTERNAL_AI_AGENT = "EXTERNAL_AI_AGENT"
    HRIS = "HRIS"
    PAYROLL = "PAYROLL"
    MESSAGING = "MESSAGING"
    EMAIL = "EMAIL"
    FILE_STORE = "FILE_STORE"


class ConsentStep(str, Enum):
    INITIATED = "INITIATED"
    RISK_ACKNOWLEDGED = "RISK_ACKNOWLEDGED"
    AUTHORIZATION_CONFIRMED = "AUTHORIZATION_CONFIRMED"
    GRANTED = "GRANTED"
    REVOKED = "REVOKED"
    DENIED = "DENIED"
    EXPIRED = "EXPIRED"


# User must type this exact phrase on the final step.
FINAL_CONFIRMATION_PHRASE = "I AUTHORIZE EXTERNAL ACCESS"


@dataclass
class ConsentEvent:
    event_id: str
    timestamp_utc: str
    step: str
    actor_id: str
    tenant_id: str
    detail: dict


@dataclass
class ExternalConsentRequest:
    consent_id: str
    tenant_id: str
    actor_id: str
    system_kind: ExternalSystemKind
    system_id: str
    destination: str
    purpose: str
    step: ConsentStep = ConsentStep.INITIATED
    created_at: str = field(default_factory=lambda: datetime.now(timezone.utc).isoformat())
    expires_at: str = field(
        default_factory=lambda: (datetime.now(timezone.utc) + timedelta(minutes=30)).isoformat()
    )
    grant_token_hash: str | None = None
    grant_expires_at: str | None = None
    events: list[ConsentEvent] = field(default_factory=list)

    def append_event(self, step: ConsentStep, actor_id: str, detail: dict | None = None) -> None:
        self.events.append(
            ConsentEvent(
                event_id=str(uuid.uuid4()),
                timestamp_utc=datetime.now(timezone.utc).isoformat(),
                step=step.value,
                actor_id=actor_id,
                tenant_id=self.tenant_id,
                detail=detail or {},
            )
        )


class ExternalConsentBroker:
    """In-memory broker for Phase hardening; replace with durable store for prod."""

    def __init__(self) -> None:
        self._requests: dict[str, ExternalConsentRequest] = {}
        self._audit: list[dict] = []

    def _log(self, **kwargs) -> None:
        self._audit.append({"timestamp_utc": datetime.now(timezone.utc).isoformat(), **kwargs})

    def initiate(
        self,
        *,
        tenant_id: str,
        actor_id: str,
        system_kind: ExternalSystemKind,
        system_id: str,
        destination: str,
        purpose: str,
    ) -> ExternalConsentRequest:
        req = ExternalConsentRequest(
            consent_id=str(uuid.uuid4()),
            tenant_id=tenant_id,
            actor_id=actor_id,
            system_kind=system_kind,
            system_id=system_id,
            destination=destination,
            purpose=purpose,
        )
        req.append_event(
            ConsentStep.INITIATED,
            actor_id,
            {
                "system_kind": system_kind.value,
                "system_id": system_id,
                "destination": destination,
                "purpose": purpose,
                "message": (
                    "External access is denied by default. You must complete three confirmations."
                ),
            },
        )
        self._requests[req.consent_id] = req
        self._log(
            event="consent.initiated",
            consent_id=req.consent_id,
            tenant_id=tenant_id,
            actor_id=actor_id,
            system_kind=system_kind.value,
        )
        return req

    def acknowledge_risk(self, *, consent_id: str, actor_id: str, understood: bool) -> ExternalConsentRequest:
        req = self._get_active(consent_id, actor_id)
        if req.step != ConsentStep.INITIATED:
            raise ValueError("invalid_step_order")
        if not understood:
            req.step = ConsentStep.DENIED
            req.append_event(ConsentStep.DENIED, actor_id, {"reason": "risk_not_acknowledged"})
            self._log(event="consent.denied", consent_id=consent_id, actor_id=actor_id)
            return req
        req.step = ConsentStep.RISK_ACKNOWLEDGED
        req.append_event(
            ConsentStep.RISK_ACKNOWLEDGED,
            actor_id,
            {
                "ack": True,
                "warnings": [
                    "External systems may receive tenant data you authorize.",
                    "MCP servers and external AI agents can exfiltrate prompts if compromised.",
                    "HRIS/payroll connections are high-risk; prefer read-only and field minimization.",
                    "You can revoke access at any time.",
                ],
            },
        )
        self._log(event="consent.risk_acknowledged", consent_id=consent_id, actor_id=actor_id)
        return req

    def confirm_authorization(
        self,
        *,
        consent_id: str,
        actor_id: str,
        confirmation_phrase: str,
        second_explicit_yes: bool,
    ) -> tuple[ExternalConsentRequest, str | None]:
        """Requires typed phrase AND a second explicit yes. Returns (request, plaintext_grant_once)."""
        req = self._get_active(consent_id, actor_id)
        if req.step != ConsentStep.RISK_ACKNOWLEDGED:
            raise ValueError("invalid_step_order")
        if not second_explicit_yes:
            raise ValueError("second_confirmation_required")
        if confirmation_phrase.strip() != FINAL_CONFIRMATION_PHRASE:
            req.append_event(
                ConsentStep.DENIED,
                actor_id,
                {"reason": "confirmation_phrase_mismatch"},
            )
            self._log(event="consent.phrase_mismatch", consent_id=consent_id, actor_id=actor_id)
            raise ValueError("confirmation_phrase_mismatch")

        req.step = ConsentStep.AUTHORIZATION_CONFIRMED
        token = secrets.token_urlsafe(32)
        token_hash = hashlib.sha256(token.encode()).hexdigest()
        req.grant_token_hash = token_hash
        req.grant_expires_at = (datetime.now(timezone.utc) + timedelta(minutes=15)).isoformat()
        req.step = ConsentStep.GRANTED
        req.append_event(
            ConsentStep.GRANTED,
            actor_id,
            {
                "grant_expires_at": req.grant_expires_at,
                "scope": {
                    "system_kind": req.system_kind.value,
                    "system_id": req.system_id,
                    "destination": req.destination,
                },
                "note": "Grant shown once; store securely. Raw token never logged.",
            },
        )
        self._log(
            event="consent.granted",
            consent_id=consent_id,
            actor_id=actor_id,
            system_kind=req.system_kind.value,
            grant_expires_at=req.grant_expires_at,
        )
        return req, token

    def verify_grant(
        self,
        *,
        consent_id: str,
        tenant_id: str,
        grant_token: str,
        system_kind: ExternalSystemKind,
        system_id: str,
    ) -> bool:
        req = self._requests.get(consent_id)
        if not req or req.tenant_id != tenant_id:
            return False
        if req.step != ConsentStep.GRANTED or not req.grant_token_hash or not req.grant_expires_at:
            return False
        if datetime.fromisoformat(req.grant_expires_at) < datetime.now(timezone.utc):
            req.step = ConsentStep.EXPIRED
            return False
        if req.system_kind != system_kind or req.system_id != system_id:
            return False
        return hmac_compare(req.grant_token_hash, hashlib.sha256(grant_token.encode()).hexdigest())

    def revoke(self, *, consent_id: str, actor_id: str) -> ExternalConsentRequest:
        req = self._requests.get(consent_id)
        if not req:
            raise KeyError("consent_not_found")
        if req.actor_id != actor_id and req.tenant_id:
            # tenant-scoped revoke allowed by same tenant actor in API layer
            pass
        req.step = ConsentStep.REVOKED
        req.grant_token_hash = None
        req.append_event(ConsentStep.REVOKED, actor_id, {})
        self._log(event="consent.revoked", consent_id=consent_id, actor_id=actor_id)
        return req

    def get(self, consent_id: str) -> ExternalConsentRequest | None:
        return self._requests.get(consent_id)

    def audit_tail(self, limit: int = 100) -> list[dict]:
        return self._audit[-limit:]

    def _get_active(self, consent_id: str, actor_id: str) -> ExternalConsentRequest:
        req = self._requests.get(consent_id)
        if not req:
            raise KeyError("consent_not_found")
        if req.actor_id != actor_id:
            raise PermissionError("consent_actor_mismatch")
        if datetime.fromisoformat(req.expires_at) < datetime.now(timezone.utc):
            req.step = ConsentStep.EXPIRED
            raise ValueError("consent_expired")
        if req.step in {ConsentStep.REVOKED, ConsentStep.DENIED, ConsentStep.EXPIRED}:
            raise ValueError(f"consent_{req.step.value.lower()}")
        return req


def hmac_compare(a: str, b: str) -> bool:
    import hmac

    return hmac.compare_digest(a, b)
