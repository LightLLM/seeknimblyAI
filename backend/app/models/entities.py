"""Normalized schema for Phase A (synthetic + public knowledge + admin).

No production employee database. No real-world payroll processing tables.
"""

from __future__ import annotations

from datetime import date, datetime
from decimal import Decimal

from sqlalchemy import Date, DateTime, ForeignKey, Integer, Numeric, String, Text, UniqueConstraint
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base, TenantOwnedMixin, TimestampMixin


class Organization(Base, TimestampMixin):
    __tablename__ = "organizations"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    name: Mapped[str] = mapped_column(String(255))
    data_classification: Mapped[str] = mapped_column(String(64), default="account_admin")


class UserAccount(Base, TimestampMixin):
    __tablename__ = "users"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    email_hash: Mapped[str] = mapped_column(String(128), unique=True)
    display_name: Mapped[str | None] = mapped_column(String(255), nullable=True)


class OrganizationMembership(Base, TimestampMixin):
    __tablename__ = "organization_memberships"
    __table_args__ = (UniqueConstraint("organization_id", "user_id"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    organization_id: Mapped[str] = mapped_column(ForeignKey("organizations.id"))
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id"))
    role: Mapped[str] = mapped_column(String(64), default="USER")


class JurisdictionRow(Base):
    __tablename__ = "jurisdictions"

    code: Mapped[str] = mapped_column(String(16), primary_key=True)
    name: Mapped[str] = mapped_column(String(255))
    country: Mapped[str] = mapped_column(String(2))
    parent_code: Mapped[str | None] = mapped_column(String(16), nullable=True)
    kind: Mapped[str] = mapped_column(String(32), default="province_or_state")


class RegulatorySource(Base, TimestampMixin):
    __tablename__ = "regulatory_sources"

    source_id: Mapped[str] = mapped_column(String(64), primary_key=True)
    canonical_url: Mapped[str] = mapped_column(String(1024))
    publisher: Mapped[str] = mapped_column(String(255))
    title: Mapped[str] = mapped_column(String(512))
    jurisdiction: Mapped[str] = mapped_column(String(16), index=True)
    authority_type: Mapped[str] = mapped_column(String(64))
    document_type: Mapped[str] = mapped_column(String(64))
    language: Mapped[str] = mapped_column(String(16), default="en")
    source_status: Mapped[str] = mapped_column(String(32), default="DISCOVERED")
    review_status: Mapped[str] = mapped_column(String(32), default="NOT_REVIEWED")
    license_or_access_notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    last_verified_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)


class RegulatoryDocument(Base, TimestampMixin):
    __tablename__ = "regulatory_documents"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    source_id: Mapped[str] = mapped_column(ForeignKey("regulatory_sources.source_id"))
    title: Mapped[str] = mapped_column(String(512))
    jurisdiction: Mapped[str] = mapped_column(String(16), index=True)


class DocumentVersion(Base, TimestampMixin):
    __tablename__ = "document_versions"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    document_id: Mapped[str] = mapped_column(ForeignKey("regulatory_documents.id"))
    version: Mapped[int] = mapped_column(Integer)
    content_hash: Mapped[str] = mapped_column(String(128))
    effective_from: Mapped[date | None] = mapped_column(Date, nullable=True)
    effective_to: Mapped[date | None] = mapped_column(Date, nullable=True)
    review_status: Mapped[str] = mapped_column(String(32), default="DRAFT")


class RegulatoryChunk(Base, TimestampMixin):
    __tablename__ = "regulatory_chunks"

    chunk_id: Mapped[str] = mapped_column(String(64), primary_key=True)
    source_id: Mapped[str] = mapped_column(String(64), index=True)
    document_version_id: Mapped[str] = mapped_column(ForeignKey("document_versions.id"))
    section_number: Mapped[str | None] = mapped_column(String(64), nullable=True)
    section_heading: Mapped[str | None] = mapped_column(String(512), nullable=True)
    content: Mapped[str] = mapped_column(Text)
    language: Mapped[str] = mapped_column(String(16), default="en")
    effective_from: Mapped[date | None] = mapped_column(Date, nullable=True)
    effective_to: Mapped[date | None] = mapped_column(Date, nullable=True)
    jurisdiction: Mapped[str] = mapped_column(String(16), index=True)
    authority_type: Mapped[str] = mapped_column(String(64))
    content_hash: Mapped[str] = mapped_column(String(128))
    # embedding column added via pgvector migration when enabled


class RegulatoryRuleRow(Base, TimestampMixin):
    __tablename__ = "regulatory_rules"

    rule_id: Mapped[str] = mapped_column(String(128), primary_key=True)
    jurisdiction: Mapped[str] = mapped_column(String(16), index=True)
    category: Mapped[str] = mapped_column(String(64), index=True)
    version: Mapped[int] = mapped_column(Integer)
    review_status: Mapped[str] = mapped_column(String(32), default="DRAFT")
    parameters: Mapped[dict] = mapped_column(JSONB, default=dict)
    authority_source_ids: Mapped[list] = mapped_column(JSONB, default=list)


class CoverageRegistryRow(Base, TimestampMixin):
    __tablename__ = "coverage_registry"
    __table_args__ = (UniqueConstraint("jurisdiction", "topic"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    jurisdiction: Mapped[str] = mapped_column(String(16))
    topic: Mapped[str] = mapped_column(String(64))
    state: Mapped[str] = mapped_column(String(32), default="NOT_STARTED")
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)


class SyntheticScenarioRow(Base, TenantOwnedMixin, TimestampMixin):
    __tablename__ = "synthetic_scenarios"

    scenario_id: Mapped[str] = mapped_column(String(64), primary_key=True)
    payload: Mapped[dict] = mapped_column(JSONB)
    retention_expires_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)


class InferenceRun(Base, TenantOwnedMixin, TimestampMixin):
    __tablename__ = "inference_runs"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    answer_type: Mapped[str] = mapped_column(String(64))
    evidence_status: Mapped[str] = mapped_column(String(64))
    model_version: Mapped[str | None] = mapped_column(String(128), nullable=True)
    duration_ms: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)


class AuditEventRow(Base, TimestampMixin):
    __tablename__ = "audit_events"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    request_id: Mapped[str] = mapped_column(String(64), index=True)
    account_ref: Mapped[str | None] = mapped_column(String(64), nullable=True)
    tenant_ref: Mapped[str | None] = mapped_column(String(64), nullable=True)
    category: Mapped[str] = mapped_column(String(64))
    detail: Mapped[dict] = mapped_column(JSONB, default=dict)


class PrivacyRequestRow(Base, TenantOwnedMixin, TimestampMixin):
    __tablename__ = "privacy_requests"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    request_type: Mapped[str] = mapped_column(String(64))
    status: Mapped[str] = mapped_column(String(32), default="RECEIVED")
