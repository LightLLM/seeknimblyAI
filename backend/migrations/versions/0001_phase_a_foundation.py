"""Phase A foundation schema.

Revision ID: 0001_phase_a
Revises:
Create Date: 2026-12-18
"""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "0001_phase_a"
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.execute("CREATE EXTENSION IF NOT EXISTS vector")

    op.create_table(
        "organizations",
        sa.Column("id", sa.String(64), primary_key=True),
        sa.Column("name", sa.String(255), nullable=False),
        sa.Column("data_classification", sa.String(64), server_default="account_admin"),
        sa.Column("created_at", sa.DateTime(timezone=True)),
        sa.Column("updated_at", sa.DateTime(timezone=True)),
    )
    op.create_table(
        "users",
        sa.Column("id", sa.String(64), primary_key=True),
        sa.Column("email_hash", sa.String(128), nullable=False, unique=True),
        sa.Column("display_name", sa.String(255)),
        sa.Column("created_at", sa.DateTime(timezone=True)),
        sa.Column("updated_at", sa.DateTime(timezone=True)),
    )
    op.create_table(
        "organization_memberships",
        sa.Column("id", sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column("organization_id", sa.String(64), sa.ForeignKey("organizations.id")),
        sa.Column("user_id", sa.String(64), sa.ForeignKey("users.id")),
        sa.Column("role", sa.String(64), server_default="USER"),
        sa.Column("created_at", sa.DateTime(timezone=True)),
        sa.Column("updated_at", sa.DateTime(timezone=True)),
        sa.UniqueConstraint("organization_id", "user_id"),
    )
    op.create_table(
        "jurisdictions",
        sa.Column("code", sa.String(16), primary_key=True),
        sa.Column("name", sa.String(255), nullable=False),
        sa.Column("country", sa.String(2), nullable=False),
        sa.Column("parent_code", sa.String(16)),
        sa.Column("kind", sa.String(32), server_default="province_or_state"),
    )
    op.create_table(
        "regulatory_sources",
        sa.Column("source_id", sa.String(64), primary_key=True),
        sa.Column("canonical_url", sa.String(1024), nullable=False),
        sa.Column("publisher", sa.String(255), nullable=False),
        sa.Column("title", sa.String(512), nullable=False),
        sa.Column("jurisdiction", sa.String(16), nullable=False),
        sa.Column("authority_type", sa.String(64), nullable=False),
        sa.Column("document_type", sa.String(64), nullable=False),
        sa.Column("language", sa.String(16), server_default="en"),
        sa.Column("source_status", sa.String(32), server_default="DISCOVERED"),
        sa.Column("review_status", sa.String(32), server_default="NOT_REVIEWED"),
        sa.Column("license_or_access_notes", sa.Text()),
        sa.Column("last_verified_at", sa.DateTime(timezone=True)),
        sa.Column("created_at", sa.DateTime(timezone=True)),
        sa.Column("updated_at", sa.DateTime(timezone=True)),
    )
    op.create_index("ix_regulatory_sources_jurisdiction", "regulatory_sources", ["jurisdiction"])

    op.create_table(
        "regulatory_documents",
        sa.Column("id", sa.String(64), primary_key=True),
        sa.Column("source_id", sa.String(64), sa.ForeignKey("regulatory_sources.source_id")),
        sa.Column("title", sa.String(512), nullable=False),
        sa.Column("jurisdiction", sa.String(16), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True)),
        sa.Column("updated_at", sa.DateTime(timezone=True)),
    )
    op.create_table(
        "document_versions",
        sa.Column("id", sa.String(64), primary_key=True),
        sa.Column("document_id", sa.String(64), sa.ForeignKey("regulatory_documents.id")),
        sa.Column("version", sa.Integer(), nullable=False),
        sa.Column("content_hash", sa.String(128), nullable=False),
        sa.Column("effective_from", sa.Date()),
        sa.Column("effective_to", sa.Date()),
        sa.Column("review_status", sa.String(32), server_default="DRAFT"),
        sa.Column("created_at", sa.DateTime(timezone=True)),
        sa.Column("updated_at", sa.DateTime(timezone=True)),
    )
    op.create_table(
        "regulatory_chunks",
        sa.Column("chunk_id", sa.String(64), primary_key=True),
        sa.Column("source_id", sa.String(64), nullable=False),
        sa.Column("document_version_id", sa.String(64), sa.ForeignKey("document_versions.id")),
        sa.Column("section_number", sa.String(64)),
        sa.Column("section_heading", sa.String(512)),
        sa.Column("content", sa.Text(), nullable=False),
        sa.Column("language", sa.String(16), server_default="en"),
        sa.Column("effective_from", sa.Date()),
        sa.Column("effective_to", sa.Date()),
        sa.Column("jurisdiction", sa.String(16), nullable=False),
        sa.Column("authority_type", sa.String(64), nullable=False),
        sa.Column("content_hash", sa.String(128), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True)),
        sa.Column("updated_at", sa.DateTime(timezone=True)),
    )
    op.create_table(
        "regulatory_rules",
        sa.Column("rule_id", sa.String(128), primary_key=True),
        sa.Column("jurisdiction", sa.String(16), nullable=False),
        sa.Column("category", sa.String(64), nullable=False),
        sa.Column("version", sa.Integer(), nullable=False),
        sa.Column("review_status", sa.String(32), server_default="DRAFT"),
        sa.Column("parameters", postgresql.JSONB(), server_default=sa.text("'{}'::jsonb")),
        sa.Column("authority_source_ids", postgresql.JSONB(), server_default=sa.text("'[]'::jsonb")),
        sa.Column("created_at", sa.DateTime(timezone=True)),
        sa.Column("updated_at", sa.DateTime(timezone=True)),
    )
    op.create_table(
        "coverage_registry",
        sa.Column("id", sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column("jurisdiction", sa.String(16), nullable=False),
        sa.Column("topic", sa.String(64), nullable=False),
        sa.Column("state", sa.String(32), server_default="NOT_STARTED"),
        sa.Column("notes", sa.Text()),
        sa.Column("created_at", sa.DateTime(timezone=True)),
        sa.Column("updated_at", sa.DateTime(timezone=True)),
        sa.UniqueConstraint("jurisdiction", "topic"),
    )
    op.create_table(
        "synthetic_scenarios",
        sa.Column("scenario_id", sa.String(64), primary_key=True),
        sa.Column("tenant_id", sa.String(64), nullable=False),
        sa.Column("is_synthetic", sa.Boolean(), server_default=sa.text("true")),
        sa.Column("payload", postgresql.JSONB(), nullable=False),
        sa.Column("retention_expires_at", sa.DateTime(timezone=True)),
        sa.Column("created_at", sa.DateTime(timezone=True)),
        sa.Column("updated_at", sa.DateTime(timezone=True)),
    )
    op.create_table(
        "inference_runs",
        sa.Column("id", sa.String(64), primary_key=True),
        sa.Column("tenant_id", sa.String(64), nullable=False),
        sa.Column("is_synthetic", sa.Boolean(), server_default=sa.text("true")),
        sa.Column("answer_type", sa.String(64), nullable=False),
        sa.Column("evidence_status", sa.String(64), nullable=False),
        sa.Column("model_version", sa.String(128)),
        sa.Column("duration_ms", sa.Numeric(12, 2)),
        sa.Column("created_at", sa.DateTime(timezone=True)),
        sa.Column("updated_at", sa.DateTime(timezone=True)),
    )
    op.create_table(
        "audit_events",
        sa.Column("id", sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column("request_id", sa.String(64), nullable=False),
        sa.Column("account_ref", sa.String(64)),
        sa.Column("tenant_ref", sa.String(64)),
        sa.Column("category", sa.String(64), nullable=False),
        sa.Column("detail", postgresql.JSONB(), server_default=sa.text("'{}'::jsonb")),
        sa.Column("created_at", sa.DateTime(timezone=True)),
        sa.Column("updated_at", sa.DateTime(timezone=True)),
    )
    op.create_table(
        "privacy_requests",
        sa.Column("id", sa.String(64), primary_key=True),
        sa.Column("tenant_id", sa.String(64), nullable=False),
        sa.Column("is_synthetic", sa.Boolean(), server_default=sa.text("true")),
        sa.Column("request_type", sa.String(64), nullable=False),
        sa.Column("status", sa.String(32), server_default="RECEIVED"),
        sa.Column("created_at", sa.DateTime(timezone=True)),
        sa.Column("updated_at", sa.DateTime(timezone=True)),
    )


def downgrade() -> None:
    for table in [
        "privacy_requests",
        "audit_events",
        "inference_runs",
        "synthetic_scenarios",
        "coverage_registry",
        "regulatory_rules",
        "regulatory_chunks",
        "document_versions",
        "regulatory_documents",
        "regulatory_sources",
        "jurisdictions",
        "organization_memberships",
        "users",
        "organizations",
    ]:
        op.drop_table(table)
