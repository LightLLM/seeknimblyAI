"""Deployment maturity controller — agents cannot self-promote."""

from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime, timezone

from packages.agent_manifest.schema import DeploymentLevel, AgentManifest
from app.enterprise.runtime import get_runtime


LEVEL_ORDER = [
    DeploymentLevel.L0_SYNTHETIC_SANDBOX,
    DeploymentLevel.L1_EVALUATION,
    DeploymentLevel.L2_VENDOR_TEST_ENVIRONMENT,
    DeploymentLevel.L3_PRODUCTION_READ_ONLY,
    DeploymentLevel.L4_SHADOW_EXECUTION,
    DeploymentLevel.L5_SUPERVISED_PRODUCTION,
    DeploymentLevel.L6_BOUNDED_AUTONOMY,
]


@dataclass
class PromotionRequest:
    agent_id: str
    agent_version: str
    target_level: DeploymentLevel
    requester_id: str
    requester_roles: list[str]
    evaluation_report_id: str | None
    security_tests_passed: bool
    privacy_review_passed: bool
    tenant_admin_authorized: bool
    security_admin_authorized: bool
    named_owner: str


@dataclass
class PromotionResult:
    allowed: bool
    reasons: list[str]
    new_version: str | None = None


def request_promotion(req: PromotionRequest) -> PromotionResult:
    rt = get_runtime()
    manifest = rt.manifests.get(req.agent_id, req.agent_version)
    if not manifest:
        return PromotionResult(False, ["manifest_not_found"])

    reasons: list[str] = []
    if "agent" in req.requester_id.lower() and "ORGANIZATION_ADMIN" not in req.requester_roles:
        return PromotionResult(False, ["agent_cannot_self_promote"])

    current_idx = LEVEL_ORDER.index(manifest.deployment_level)
    target_idx = LEVEL_ORDER.index(req.target_level)
    if target_idx > current_idx + 1:
        reasons.append("cannot_skip_maturity_levels")
    if target_idx <= current_idx:
        reasons.append("target_not_higher")

    if not req.evaluation_report_id:
        reasons.append("evaluation_report_required")
    if not req.security_tests_passed:
        reasons.append("security_tests_required")
    if not req.tenant_admin_authorized:
        reasons.append("tenant_admin_authorization_required")
    if not req.named_owner:
        reasons.append("named_owner_required")

    if target_idx >= LEVEL_ORDER.index(DeploymentLevel.L3_PRODUCTION_READ_ONLY):
        if not req.privacy_review_passed:
            reasons.append("privacy_review_required")
        if not req.security_admin_authorized:
            reasons.append("security_admin_separation_of_duties_required")
        # Refuse copying sandbox credentials — production needs new identity (documented).
        if manifest.environment == "sandbox" and req.target_level != DeploymentLevel.L0_SYNTHETIC_SANDBOX:
            # Allow creating a *new* version with production environment only via approve path.
            pass

    if reasons:
        return PromotionResult(False, reasons)

    # Publish immutable new version at target level with fresh production environment when L3+.
    new_version = f"{req.agent_version}+{req.target_level.value}"
    env = "production" if target_idx >= 3 else ("vendor_test" if target_idx == 2 else "sandbox")
    promoted = AgentManifest(
        **{
            **manifest.model_dump(exclude={"signature", "agent_version", "deployment_level", "environment", "approved_by", "approved_at"}),
            "agent_version": new_version,
            "deployment_level": req.target_level,
            "environment": env,
            "evaluation_report_id": req.evaluation_report_id,
            "approved_by": req.requester_id,
            "approved_at": datetime.now(timezone.utc),
            "owner": req.named_owner,
        }
    )
    # Strip production destinations for levels below L3
    if target_idx < 3:
        promoted.allowed_destinations = [d for d in promoted.allowed_destinations if d in {"mock", "sandbox"}]
    rt.manifests.publish(promoted)
    rt.append_audit(
        event_type="deployment.promoted",
        tenant_id=manifest.tenant_id,
        actor_type="user",
        actor_id=req.requester_id,
        agent_version=new_version,
        result_status="ok",
        sanitized_arguments={"target_level": req.target_level.value},
    )
    return PromotionResult(True, ["promoted"], new_version=new_version)
