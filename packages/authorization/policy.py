"""Deterministic default-deny policy engine (in-process OPA stand-in)."""

from __future__ import annotations

import uuid
from dataclasses import dataclass, field
from enum import Enum
from typing import Any

from packages.agent_manifest.schema import AgentManifest, DeploymentLevel, RevocationStatus
from packages.data_classification.levels import DataClass, classify_field


class PolicyDecisionType(str, Enum):
    ALLOW = "ALLOW"
    DENY = "DENY"
    REQUIRE_APPROVAL = "REQUIRE_APPROVAL"
    REQUIRE_ESCALATION = "REQUIRE_ESCALATION"


@dataclass
class PolicyRequest:
    agent: AgentManifest
    user_roles: list[str]
    tool_name: str
    operation_type: str
    resource_identity: str | None = None
    requested_fields: list[str] = field(default_factory=list)
    destination: str | None = None
    approval_status: str | None = None
    usage_budget_remaining: float | None = None
    policy_service_healthy: bool = True


@dataclass
class PolicyDecision:
    decision: PolicyDecisionType
    decision_id: str
    reasons: list[str]
    policy_version: str


_PROD_WRITE_TOOLS = {"execute_approved_write", "submit_payroll", "send_email", "post_message"}
_PROHIBITED_TOOLS = {
    "autonomous_hire",
    "autonomous_terminate",
    "rank_employees",
    "set_compensation",
    "emotion_recognition",
    "behavioral_surveillance",
}


class PolicyEngine:
    def evaluate(self, request: PolicyRequest) -> PolicyDecision:
        decision_id = str(uuid.uuid4())
        reasons: list[str] = []
        version = request.agent.policy_version

        if not request.policy_service_healthy:
            # Fail closed for protected operations.
            return PolicyDecision(
                PolicyDecisionType.DENY,
                decision_id,
                ["policy_service_unavailable_fail_closed"],
                version,
            )

        if request.agent.revocation_status != RevocationStatus.ACTIVE:
            return PolicyDecision(
                PolicyDecisionType.DENY,
                decision_id,
                [f"agent_{request.agent.revocation_status.value.lower()}"],
                version,
            )

        if request.tool_name in _PROHIBITED_TOOLS or request.tool_name in request.agent.denied_tools:
            return PolicyDecision(
                PolicyDecisionType.DENY, decision_id, ["tool_denied_or_prohibited"], version
            )

        if request.agent.allowed_tools and request.tool_name not in request.agent.allowed_tools:
            return PolicyDecision(
                PolicyDecisionType.DENY, decision_id, ["tool_not_in_allowlist"], version
            )

        # Environment / deployment isolation
        level = request.agent.deployment_level
        if request.destination and request.destination not in ("mock", "sandbox"):
            if level in {DeploymentLevel.L0_SYNTHETIC_SANDBOX, DeploymentLevel.L1_EVALUATION}:
                return PolicyDecision(
                    PolicyDecisionType.DENY,
                    decision_id,
                    ["sandbox_cannot_reach_production_destination"],
                    version,
                )
            if request.destination not in request.agent.allowed_destinations:
                return PolicyDecision(
                    PolicyDecisionType.DENY, decision_id, ["destination_not_allowed"], version
                )

        for field_name in request.requested_fields:
            dc = classify_field(field_name)
            if dc.value in request.agent.denied_data_classes:
                return PolicyDecision(
                    PolicyDecisionType.DENY,
                    decision_id,
                    [f"denied_data_class:{dc.value}:{field_name}"],
                    version,
                )
            if request.agent.allowed_data_classes and dc.value not in request.agent.allowed_data_classes:
                return PolicyDecision(
                    PolicyDecisionType.DENY,
                    decision_id,
                    [f"data_class_not_allowed:{dc.value}:{field_name}"],
                    version,
                )
            if dc == DataClass.RESTRICTED:
                return PolicyDecision(
                    PolicyDecisionType.DENY,
                    decision_id,
                    [f"restricted_field_default_deny:{field_name}"],
                    version,
                )

        if request.tool_name in _PROD_WRITE_TOOLS:
            if level not in {
                DeploymentLevel.L5_SUPERVISED_PRODUCTION,
                DeploymentLevel.L6_BOUNDED_AUTONOMY,
            }:
                return PolicyDecision(
                    PolicyDecisionType.DENY,
                    decision_id,
                    ["deployment_level_forbids_write"],
                    version,
                )
            if request.approval_status != "APPROVED":
                return PolicyDecision(
                    PolicyDecisionType.REQUIRE_APPROVAL,
                    decision_id,
                    ["human_approval_required"],
                    version,
                )

        if request.usage_budget_remaining is not None and request.usage_budget_remaining <= 0:
            return PolicyDecision(
                PolicyDecisionType.DENY, decision_id, ["budget_exhausted"], version
            )

        reasons.append("allow")
        return PolicyDecision(PolicyDecisionType.ALLOW, decision_id, reasons, version)
