"""GDPR engineering helpers — readiness, not certification."""

from __future__ import annotations

from dataclasses import dataclass, field
from datetime import datetime, timezone
from enum import Enum


class LawfulBasis(str, Enum):
    CONSENT = "consent"
    CONTRACT = "contract"
    LEGAL_OBLIGATION = "legal_obligation"
    VITAL_INTERESTS = "vital_interests"
    PUBLIC_TASK = "public_task"
    LEGITIMATE_INTERESTS = "legitimate_interests"
    NOT_DETERMINED = "not_determined"


@dataclass
class GdprProcessingRecord:
    activity_id: str
    purpose: str
    categories_of_data: list[str]
    data_subjects: list[str]
    lawful_basis: LawfulBasis
    recipients: list[str]
    transfers_outside_eea: bool
    retention: str
    security_measures: list[str]
    special_category: bool = False
    recorded_at: str = field(default_factory=lambda: datetime.now(timezone.utc).isoformat())


def lawful_basis_for(*, activity: str, special_category: bool) -> LawfulBasis:
    """Conservative defaults — counsel must confirm before production."""
    if special_category:
        return LawfulBasis.NOT_DETERMINED
    if activity in {"account_administration", "billing"}:
        return LawfulBasis.CONTRACT
    if activity in {"security_logs", "fraud_prevention"}:
        return LawfulBasis.LEGITIMATE_INTERESTS
    if activity in {"synthetic_sandbox_inference"}:
        # Prefer avoiding personal data entirely in sandbox.
        return LawfulBasis.LEGITIMATE_INTERESTS
    return LawfulBasis.NOT_DETERMINED


def record_of_processing() -> list[GdprProcessingRecord]:
    return [
        GdprProcessingRecord(
            activity_id="ropa-account-admin",
            purpose="Account administration and trial access",
            categories_of_data=["email", "name", "organization", "phone"],
            data_subjects=["prospective customers", "customers"],
            lawful_basis=lawful_basis_for(activity="account_administration", special_category=False),
            recipients=["Seeknimbly", "email provider", "database host"],
            transfers_outside_eea=True,  # assume until verified otherwise
            retention="Account lifecycle + legal holds",
            security_measures=["TLS", "access control", "secrets in env"],
        ),
        GdprProcessingRecord(
            activity_id="ropa-synthetic-sandbox",
            purpose="Synthetic HR regulatory education sandbox",
            categories_of_data=["synthetic scenario fields only"],
            data_subjects=["none — synthetic"],
            lawful_basis=lawful_basis_for(activity="synthetic_sandbox_inference", special_category=False),
            recipients=["Seeknimbly", "optional model provider"],
            transfers_outside_eea=True,
            retention="User-controlled + default expiry",
            security_measures=["input screening", "tenant isolation", "no live HRIS"],
            special_category=False,
        ),
        GdprProcessingRecord(
            activity_id="ropa-security-audit",
            purpose="Security monitoring and audit",
            categories_of_data=["pseudonymous account refs", "request metadata"],
            data_subjects=["users"],
            lawful_basis=lawful_basis_for(activity="security_logs", special_category=False),
            recipients=["Seeknimbly"],
            transfers_outside_eea=True,
            retention="Defined security retention window",
            security_measures=["minimized logs", "restricted access"],
        ),
    ]


def assert_no_special_category_in_model_payload(fields: list[str]) -> list[str]:
    blocked = {
        "medical_accommodation",
        "health",
        "biometric",
        "racial_origin",
        "trade_union",
        "sex_life",
    }
    return [f for f in fields if f.lower() in blocked]
