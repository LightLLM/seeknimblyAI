"""Shared enterprise runtime singletons (local/dev)."""

from __future__ import annotations

import hashlib
import json
import os
import uuid
from dataclasses import asdict, dataclass, field
from datetime import datetime, timezone
from typing import Any

from packages.agent_manifest.schema import (
    AgentManifest,
    DeploymentLevel,
    RiskClassification,
    RevocationStatus,
)
from packages.agent_manifest.signing import ManifestStore
from packages.authorization.external_consent import ExternalConsentBroker
from packages.authorization.policy import PolicyEngine
from connectors.mock import bamboohr_mock, payroll_mock, slack_mock


def _secret() -> str:
    return os.getenv("MANIFEST_SIGNING_SECRET", "dev-manifest-secret-change-me")


@dataclass
class ApprovalRecord:
    approval_id: str
    tenant_id: str
    agent_id: str
    agent_version: str
    run_id: str
    tool_name: str
    canonical_arguments_hash: str
    target_system: str
    target_resource: str
    data_fields: list[str]
    recipient: str | None
    expected_side_effects: list[str]
    risk_classification: str
    requested_at: str
    expires_at: str
    reviewer_id: str | None = None
    reviewer_role: str | None = None
    decision: str = "PENDING"
    decision_timestamp: str | None = None
    policy_version: str = "policy-v1"
    execution_grant_id: str | None = None
    used: bool = False


@dataclass
class AuditEvent:
    event_id: str
    event_type: str
    timestamp_utc: str
    tenant_id: str
    actor_type: str
    actor_id: str
    agent_version: str | None
    run_id: str | None
    trace_id: str | None
    policy_decision_id: str | None
    resource_reference: str | None
    data_classification: str | None
    sanitized_arguments: dict[str, Any]
    result_status: str
    approval_reference: str | None
    previous_event_hash: str
    event_hash: str
    signature: str


@dataclass
class EnterpriseRuntime:
    manifests: ManifestStore = field(default_factory=lambda: ManifestStore(_secret()))
    policy: PolicyEngine = field(default_factory=PolicyEngine)
    consents: ExternalConsentBroker = field(default_factory=ExternalConsentBroker)
    approvals: dict[str, ApprovalRecord] = field(default_factory=dict)
    audit_events: list[AuditEvent] = field(default_factory=list)
    connectors: dict[str, Any] = field(default_factory=dict)
    paused_agents: set[str] = field(default_factory=set)
    production_writes_enabled: bool = False
    # External MCP / AI agents / live HRIS / payroll are denied until multi-step consent.
    external_integrations_enabled: bool = False

    def __post_init__(self) -> None:
        if not self.connectors:
            self.connectors = {
                "mock.slack": slack_mock(),
                "mock.bamboohr": bamboohr_mock(),
                "mock.payroll": payroll_mock(),
            }
        # Seed onboarding checklist agent at L0 sandbox.
        if not self.manifests.list_for_tenant("demo-tenant"):
            seed = AgentManifest(
                agent_id="onboarding-checklist",
                agent_version="1.0.0",
                artifact_digest="sha256:demo-onboarding-checklist",
                tenant_id="demo-tenant",
                owner="platform",
                intended_purpose="Synthetic employee onboarding checklist coordination",
                environment="sandbox",
                deployment_level=DeploymentLevel.L0_SYNTHETIC_SANDBOX,
                risk_classification=RiskClassification.LOW,
                approved_model_versions=["mock"],
                allowed_tools=["simulate", "regulatory.query", "mock.slack.propose_write", "mock.bamboohr.read"],
                denied_tools=["execute_approved_write", "submit_payroll", "autonomous_terminate"],
                allowed_data_classes=["PUBLIC", "SYNTHETIC", "INTERNAL"],
                denied_data_classes=["RESTRICTED", "SENSITIVE_PERSONAL_DATA"],
                allowed_fields=["synthetic_employee_id", "fictional_role", "channel_id", "message_text"],
                allowed_destinations=["mock", "sandbox"],
                approval_requirements=[],
                approved_by="system-seed",
                approved_at=datetime.now(timezone.utc),
            )
            self.manifests.publish(seed)

    def append_audit(self, **kwargs: Any) -> AuditEvent:
        prev = self.audit_events[-1].event_hash if self.audit_events else "GENESIS"
        payload = {
            "event_type": kwargs["event_type"],
            "timestamp_utc": kwargs.get("timestamp_utc") or datetime.now(timezone.utc).isoformat(),
            "tenant_id": kwargs["tenant_id"],
            "actor_type": kwargs.get("actor_type", "system"),
            "actor_id": kwargs.get("actor_id", "system"),
            "agent_version": kwargs.get("agent_version"),
            "run_id": kwargs.get("run_id"),
            "trace_id": kwargs.get("trace_id"),
            "policy_decision_id": kwargs.get("policy_decision_id"),
            "resource_reference": kwargs.get("resource_reference"),
            "data_classification": kwargs.get("data_classification"),
            "sanitized_arguments": kwargs.get("sanitized_arguments") or {},
            "result_status": kwargs.get("result_status", "ok"),
            "approval_reference": kwargs.get("approval_reference"),
            "previous_event_hash": prev,
        }
        raw = json.dumps(payload, sort_keys=True, separators=(",", ":")).encode()
        event_hash = hashlib.sha256(raw).hexdigest()
        signature = hashlib.sha256((event_hash + _secret()).encode()).hexdigest()
        event = AuditEvent(
            event_id=str(uuid.uuid4()),
            event_hash=event_hash,
            signature=signature,
            **payload,
        )
        self.audit_events.append(event)
        return event


_RUNTIME: EnterpriseRuntime | None = None


def get_runtime() -> EnterpriseRuntime:
    global _RUNTIME
    if _RUNTIME is None:
        _RUNTIME = EnterpriseRuntime()
    return _RUNTIME


def reset_runtime() -> EnterpriseRuntime:
    global _RUNTIME
    _RUNTIME = EnterpriseRuntime()
    return _RUNTIME
