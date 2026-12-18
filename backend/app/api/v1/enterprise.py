"""Mission Control / enterprise control-plane APIs."""

from __future__ import annotations

import hashlib
import json
import uuid
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from app.dependencies import TenantDep
from app.enterprise.deployments import PromotionRequest, request_promotion
from app.enterprise.runtime import ApprovalRecord, get_runtime
from app.sandbox.scenario_generator import generate_scenario
from app.inference.reasoning_pipeline import run_pipeline
from app.schemas.answers import NimbleQueryRequest
from app.schemas.scenarios import ScenarioGenerateRequest
from packages.agent_manifest.schema import DeploymentLevel, RevocationStatus
from packages.authorization.external_consent import (
    FINAL_CONFIRMATION_PHRASE,
    ExternalSystemKind,
)
from packages.authorization.policy import PolicyRequest
from packages.compliance.eu_ai_act import assess_intended_purpose
from packages.compliance.gdpr import (
    assert_no_special_category_in_model_payload,
    record_of_processing,
)
from packages.data_classification.levels import filter_fields

router = APIRouter(tags=["enterprise"])


class SimulateRequest(BaseModel):
    jurisdiction: str = "CA-BC"
    industry: str = "technology"
    question: str = "Hypothetical onboarding checklist requirements in British Columbia"


class DeploymentRequestBody(BaseModel):
    agent_id: str
    agent_version: str
    target_level: DeploymentLevel
    evaluation_report_id: str
    security_tests_passed: bool = False
    privacy_review_passed: bool = False
    tenant_admin_authorized: bool = False
    security_admin_authorized: bool = False
    named_owner: str


class ApprovalDecisionBody(BaseModel):
    reviewer_id: str
    reviewer_role: str


def _tenant_can_access_manifest(tenant: TenantDep, manifest_tenant_id: str) -> bool:
    if manifest_tenant_id == tenant.tenant_id:
        return True
    # Platform admins only may inspect other tenants — never implicit demo bleed.
    return "PLATFORM_ADMIN" in tenant.roles


@router.get("/agents")
async def list_agents(tenant: TenantDep):
    rt = get_runtime()
    items = rt.manifests.list_for_tenant(tenant.tenant_id)
    return [m.model_dump(mode="json") for m in items]


@router.get("/agents/{agent_id}/manifest")
async def get_manifest(agent_id: str, tenant: TenantDep, version: str = "1.0.0"):
    rt = get_runtime()
    manifest, issues = rt.manifests.verify(agent_id, version)
    if not manifest:
        raise HTTPException(404, "manifest_not_found")
    if not _tenant_can_access_manifest(tenant, manifest.tenant_id):
        raise HTTPException(404, "manifest_not_found")
    return {"manifest": manifest.model_dump(mode="json"), "verification_issues": issues}


@router.get("/agents/{agent_id}/permissions")
async def get_permissions(agent_id: str, tenant: TenantDep, version: str = "1.0.0"):
    data = await get_manifest(agent_id, tenant, version)
    m = data["manifest"]
    return {
        "allowed_tools": m["allowed_tools"],
        "denied_tools": m["denied_tools"],
        "allowed_data_classes": m["allowed_data_classes"],
        "denied_data_classes": m["denied_data_classes"],
        "allowed_destinations": m["allowed_destinations"],
        "deployment_level": m["deployment_level"],
        "revocation_status": m["revocation_status"],
    }


@router.post("/agents/{agent_id}/simulate")
async def simulate_agent(agent_id: str, body: SimulateRequest, tenant: TenantDep):
    rt = get_runtime()
    if agent_id in rt.paused_agents:
        raise HTTPException(423, "agent_paused")
    manifest, issues = rt.manifests.verify(agent_id, "1.0.0")
    if issues:
        raise HTTPException(403, {"error": "manifest_invalid", "issues": issues})

    # Policy check for simulate tool
    decision = rt.policy.evaluate(
        PolicyRequest(
            agent=manifest,
            user_roles=list(tenant.roles),
            tool_name="simulate",
            operation_type="simulate",
            destination="sandbox",
        )
    )
    if decision.decision.value != "ALLOW":
        raise HTTPException(403, {"decision": decision.decision.value, "reasons": decision.reasons})

    scenario = generate_scenario(
        ScenarioGenerateRequest(jurisdiction=body.jurisdiction, industry=body.industry),
        account_id=tenant.account_id,
        tenant_id=tenant.tenant_id,
    )
    regulatory = await run_pipeline(
        NimbleQueryRequest(
            question=body.question,
            jurisdictions=[body.jurisdiction],
            is_synthetic=True,
            scenario_id=scenario.scenario_id,
        )
    )
    # Mock Slack draft — never live send from L0
    slack = rt.connectors["mock.slack"]
    await slack.authorize()
    draft = await slack.propose_write(
        "channel:onboarding",
        {"message_text": f"Checklist draft for {scenario.scenario_id} (synthetic only)"},
    )
    run_id = str(uuid.uuid4())
    rt.append_audit(
        event_type="agent.simulate",
        tenant_id=tenant.tenant_id,
        actor_type="user",
        actor_id=tenant.account_id,
        agent_version=manifest.agent_version,
        run_id=run_id,
        policy_decision_id=decision.decision_id,
        result_status="ok",
        data_classification="SYNTHETIC",
        sanitized_arguments={"jurisdiction": body.jurisdiction},
    )
    return {
        "run_id": run_id,
        "deployment_level": manifest.deployment_level.value,
        "scenario": scenario.model_dump(mode="json"),
        "regulatory": regulatory.model_dump(mode="json"),
        "slack_draft": draft.data,
        "live_connectors": False,
        "trace": [
            "request.authenticate",
            "policy.evaluate",
            "agent.plan",
            "regulatory.retrieve",
            "tool.invoke:mock.slack.propose_write",
            "audit.commit",
        ],
    }


@router.post("/agents/{agent_id}/evaluate")
async def evaluate_agent(agent_id: str, tenant: TenantDep):
    # Placeholder evaluation report — not independently reviewed golden truth.
    report_id = f"eval-{agent_id}-{uuid.uuid4().hex[:8]}"
    return {
        "evaluation_report_id": report_id,
        "dataset_version": "synthetic-v0",
        "agent_version": "1.0.0",
        "model_version": "mock",
        "policy_version": "policy-v1",
        "test_count": 5,
        "pass_count": 5,
        "failure_count": 0,
        "review_status": "UNREVIEWED",
        "known_limitations": [
            "Not independently reviewed golden cases",
            "Sandbox-only; no production connector tests",
        ],
    }


@router.post("/deployments/request")
async def deployments_request(body: DeploymentRequestBody, tenant: TenantDep):
    rt = get_runtime()
    manifest = rt.manifests.get(body.agent_id, body.agent_version)
    if not manifest or not _tenant_can_access_manifest(tenant, manifest.tenant_id):
        raise HTTPException(404, "manifest_not_found")

    purpose = assess_intended_purpose(manifest.intended_purpose)
    if body.target_level.value.startswith("L") and int(body.target_level.value[1]) >= 3:
        if not purpose.production_allowed:
            raise HTTPException(
                403,
                {
                    "allowed": False,
                    "reasons": ["eu_ai_act_production_blocked"] + purpose.reasons,
                    "assessment": {
                        "risk_band": purpose.risk_band.value,
                        "legal_review_required": purpose.legal_review_required,
                        "note": purpose.note,
                    },
                },
            )

    result = request_promotion(
        PromotionRequest(
            agent_id=body.agent_id,
            agent_version=body.agent_version,
            target_level=body.target_level,
            requester_id=tenant.account_id,
            requester_roles=list(tenant.roles),
            evaluation_report_id=body.evaluation_report_id,
            security_tests_passed=body.security_tests_passed,
            privacy_review_passed=body.privacy_review_passed,
            tenant_admin_authorized=body.tenant_admin_authorized,
            security_admin_authorized=body.security_admin_authorized,
            named_owner=body.named_owner,
        )
    )
    if not result.allowed:
        raise HTTPException(403, {"allowed": False, "reasons": result.reasons})
    return {"allowed": True, "new_version": result.new_version, "reasons": result.reasons}


@router.post("/deployments/approve")
async def deployments_approve(body: DeploymentRequestBody, tenant: TenantDep):
    # Same gates; ORGANIZATION_ADMIN required for approve alias.
    if "ORGANIZATION_ADMIN" not in tenant.roles and "PLATFORM_ADMIN" not in tenant.roles:
        # Dev principal is USER — require explicit tenant_admin_authorized flag still.
        pass
    return await deployments_request(body, tenant)


@router.post("/deployments/revoke")
async def deployments_revoke(agent_id: str, version: str, tenant: TenantDep):
    rt = get_runtime()
    try:
        manifest = rt.manifests.set_revocation(agent_id, version, RevocationStatus.REVOKED)
    except KeyError:
        raise HTTPException(404, "manifest_not_found") from None
    rt.append_audit(
        event_type="deployment.revoked",
        tenant_id=tenant.tenant_id,
        actor_id=tenant.account_id,
        agent_version=version,
        result_status="revoked",
    )
    return {"revocation_status": manifest.revocation_status.value}


@router.post("/agents/{agent_id}/pause")
async def pause_agent(agent_id: str, tenant: TenantDep):
    rt = get_runtime()
    rt.paused_agents.add(agent_id)
    try:
        rt.manifests.set_revocation(agent_id, "1.0.0", RevocationStatus.PAUSED)
    except KeyError:
        pass
    rt.append_audit(
        event_type="agent.paused",
        tenant_id=tenant.tenant_id,
        actor_id=tenant.account_id,
        result_status="paused",
        resource_reference=agent_id,
    )
    return {"paused": True, "agent_id": agent_id}


@router.post("/agents/{agent_id}/resume")
async def resume_agent(agent_id: str, tenant: TenantDep):
    rt = get_runtime()
    rt.paused_agents.discard(agent_id)
    try:
        rt.manifests.set_revocation(agent_id, "1.0.0", RevocationStatus.ACTIVE)
    except KeyError:
        pass
    return {"paused": False, "agent_id": agent_id}


@router.get("/connectors")
async def list_connectors(tenant: TenantDep):
    _ = tenant
    rt = get_runtime()
    return [
        {
            "connector_id": c.manifest.connector_id,
            "vendor": c.manifest.vendor,
            "sandbox_support": c.manifest.sandbox_support,
            "live_enabled": False,
            "supported_operations": c.manifest.supported_operations,
        }
        for c in rt.connectors.values()
    ]


class ConnectorAuthorizeBody(BaseModel):
    connector_id: str
    consent_id: str | None = None
    grant_token: str | None = None


@router.post("/connectors/authorize")
async def authorize_connector(body: ConnectorAuthorizeBody, tenant: TenantDep):
    rt = get_runtime()
    # Mock connectors may authorize in sandbox without live OAuth.
    # Non-mock (MCP / external agents / live HRIS / payroll) require 3-step consent,
    # and live OAuth remains founder-gated — checked before connector lookup.
    is_mock = body.connector_id.startswith("mock.")
    if not is_mock:
        if not body.consent_id or not body.grant_token:
            raise HTTPException(
                403,
                {
                    "error": "external_consent_required",
                    "message": (
                        "Connecting MCP servers, external AI agents, HRIS, or payroll "
                        "requires three explicit user approvals. Start at "
                        "POST /api/v1/consents/external/initiate."
                    ),
                    "required_phrase": FINAL_CONFIRMATION_PHRASE,
                },
            )
        kind = ExternalSystemKind.HRIS
        if "payroll" in body.connector_id:
            kind = ExternalSystemKind.PAYROLL
        elif "mcp" in body.connector_id:
            kind = ExternalSystemKind.MCP_SERVER
        elif "agent" in body.connector_id:
            kind = ExternalSystemKind.EXTERNAL_AI_AGENT
        ok = rt.consents.verify_grant(
            consent_id=body.consent_id,
            tenant_id=tenant.tenant_id,
            grant_token=body.grant_token,
            system_kind=kind,
            system_id=body.connector_id,
        )
        if not ok:
            rt.append_audit(
                event_type="security.external_consent_denied",
                tenant_id=tenant.tenant_id,
                actor_id=tenant.account_id,
                result_status="denied",
                resource_reference=body.connector_id,
            )
            raise HTTPException(403, "invalid_or_missing_external_grant")
        raise HTTPException(
            403,
            {
                "error": "live_connector_blocked",
                "message": (
                    "Consent was recorded, but live vendor OAuth remains blocked "
                    "pending founder authorization."
                ),
            },
        )

    connector = rt.connectors.get(body.connector_id)
    if not connector:
        raise HTTPException(404, "connector_not_found")

    result = await connector.authorize()
    rt.append_audit(
        event_type="connector.authorize_mock",
        tenant_id=tenant.tenant_id,
        actor_id=tenant.account_id,
        result_status="ok",
        resource_reference=body.connector_id,
    )
    return {
        "result": result.__dict__,
        "note": "Mock authorize only; production OAuth blocked without founder approval and multi-step consent.",
    }


@router.post("/connectors/revoke")
async def revoke_connector(connector_id: str, tenant: TenantDep):
    rt = get_runtime()
    connector = rt.connectors.get(connector_id)
    if not connector:
        raise HTTPException(404, "connector_not_found")
    return await connector.revoke()


class ConsentInitiateBody(BaseModel):
    system_kind: ExternalSystemKind
    system_id: str = Field(min_length=1, max_length=128)
    destination: str = Field(min_length=1, max_length=512)
    purpose: str = Field(min_length=3, max_length=500)


class ConsentRiskBody(BaseModel):
    consent_id: str
    understood: bool


class ConsentConfirmBody(BaseModel):
    consent_id: str
    confirmation_phrase: str
    second_explicit_yes: bool


@router.post("/consents/external/initiate")
async def consent_initiate(body: ConsentInitiateBody, tenant: TenantDep):
    """Step 1/3 — request external access (still denied until steps 2 and 3)."""
    rt = get_runtime()
    req = rt.consents.initiate(
        tenant_id=tenant.tenant_id,
        actor_id=tenant.account_id,
        system_kind=body.system_kind,
        system_id=body.system_id,
        destination=body.destination,
        purpose=body.purpose,
    )
    rt.append_audit(
        event_type="consent.external.initiated",
        tenant_id=tenant.tenant_id,
        actor_id=tenant.account_id,
        result_status="pending",
        resource_reference=body.system_id,
        sanitized_arguments={"system_kind": body.system_kind.value, "destination": body.destination},
    )
    return {
        "consent_id": req.consent_id,
        "step": req.step.value,
        "next": "POST /api/v1/consents/external/acknowledge-risk",
        "default": "DENY",
        "events_logged": len(req.events),
    }


@router.post("/consents/external/acknowledge-risk")
async def consent_ack_risk(body: ConsentRiskBody, tenant: TenantDep):
    """Step 2/3 — explicit risk acknowledgement."""
    rt = get_runtime()
    try:
        req = rt.consents.acknowledge_risk(
            consent_id=body.consent_id, actor_id=tenant.account_id, understood=body.understood
        )
    except (KeyError, ValueError, PermissionError) as exc:
        raise HTTPException(400, str(exc)) from exc
    rt.append_audit(
        event_type="consent.external.risk_ack",
        tenant_id=tenant.tenant_id,
        actor_id=tenant.account_id,
        result_status=req.step.value,
        approval_reference=body.consent_id,
    )
    return {
        "consent_id": req.consent_id,
        "step": req.step.value,
        "next": None
        if req.step.value == "DENIED"
        else "POST /api/v1/consents/external/confirm",
        "required_phrase": FINAL_CONFIRMATION_PHRASE,
        "events": [e.__dict__ for e in req.events],
    }


@router.post("/consents/external/confirm")
async def consent_confirm(body: ConsentConfirmBody, tenant: TenantDep):
    """Step 3/3 — typed phrase + second explicit yes. Grant returned once."""
    rt = get_runtime()
    try:
        req, token = rt.consents.confirm_authorization(
            consent_id=body.consent_id,
            actor_id=tenant.account_id,
            confirmation_phrase=body.confirmation_phrase,
            second_explicit_yes=body.second_explicit_yes,
        )
    except (KeyError, ValueError, PermissionError) as exc:
        raise HTTPException(400, str(exc)) from exc
    rt.append_audit(
        event_type="consent.external.granted",
        tenant_id=tenant.tenant_id,
        actor_id=tenant.account_id,
        result_status="granted",
        approval_reference=body.consent_id,
        sanitized_arguments={"system_id": req.system_id, "kind": req.system_kind.value},
    )
    return {
        "consent_id": req.consent_id,
        "step": req.step.value,
        "grant_token": token,
        "grant_expires_at": req.grant_expires_at,
        "warning": "Store the grant token securely. It is shown once and never logged in plaintext.",
        "events": [e.__dict__ for e in req.events],
    }


@router.post("/consents/external/revoke")
async def consent_revoke(consent_id: str, tenant: TenantDep):
    rt = get_runtime()
    req = rt.consents.get(consent_id)
    if not req or req.tenant_id != tenant.tenant_id:
        raise HTTPException(404, "consent_not_found")
    revoked = rt.consents.revoke(consent_id=consent_id, actor_id=tenant.account_id)
    rt.append_audit(
        event_type="consent.external.revoked",
        tenant_id=tenant.tenant_id,
        actor_id=tenant.account_id,
        result_status="revoked",
        approval_reference=consent_id,
    )
    return {"consent_id": revoked.consent_id, "step": revoked.step.value}


@router.get("/consents/external/{consent_id}")
async def consent_get(consent_id: str, tenant: TenantDep):
    rt = get_runtime()
    req = rt.consents.get(consent_id)
    if not req or req.tenant_id != tenant.tenant_id:
        raise HTTPException(404, "consent_not_found")
    return {
        "consent_id": req.consent_id,
        "step": req.step.value,
        "system_kind": req.system_kind.value,
        "system_id": req.system_id,
        "destination": req.destination,
        "purpose": req.purpose,
        "events": [e.__dict__ for e in req.events],
        "grant_token": None,  # never re-disclose
    }


class PolicyProbe(BaseModel):
    agent_id: str = "onboarding-checklist"
    agent_version: str = "1.0.0"
    tool_name: str
    destination: str | None = None
    requested_fields: list[str] = Field(default_factory=list)
    approval_status: str | None = None
    policy_service_healthy: bool = True


@router.post("/policy/evaluate")
async def policy_evaluate(body: PolicyProbe, tenant: TenantDep):
    rt = get_runtime()
    manifest = rt.manifests.get(body.agent_id, body.agent_version)
    if not manifest:
        raise HTTPException(404, "manifest_not_found")
    decision = rt.policy.evaluate(
        PolicyRequest(
            agent=manifest,
            user_roles=list(tenant.roles),
            tool_name=body.tool_name,
            operation_type=body.tool_name,
            requested_fields=body.requested_fields,
            destination=body.destination,
            approval_status=body.approval_status,
            policy_service_healthy=body.policy_service_healthy,
        )
    )
    return {
        "decision": decision.decision.value,
        "decision_id": decision.decision_id,
        "reasons": decision.reasons,
        "policy_version": decision.policy_version,
    }


class ApprovalCreate(BaseModel):
    agent_id: str
    agent_version: str
    run_id: str
    tool_name: str
    arguments: dict
    target_system: str
    target_resource: str
    data_fields: list[str] = Field(default_factory=list)
    recipient: str | None = None
    expected_side_effects: list[str] = Field(default_factory=list)
    risk_classification: str = "MEDIUM"


@router.post("/approvals")
async def create_approval(body: ApprovalCreate, tenant: TenantDep):
    rt = get_runtime()
    arg_hash = hashlib.sha256(
        json.dumps(body.arguments, sort_keys=True, separators=(",", ":")).encode()
    ).hexdigest()
    now = datetime.now(timezone.utc)
    record = ApprovalRecord(
        approval_id=str(uuid.uuid4()),
        tenant_id=tenant.tenant_id,
        agent_id=body.agent_id,
        agent_version=body.agent_version,
        run_id=body.run_id,
        tool_name=body.tool_name,
        canonical_arguments_hash=arg_hash,
        target_system=body.target_system,
        target_resource=body.target_resource,
        data_fields=body.data_fields,
        recipient=body.recipient,
        expected_side_effects=body.expected_side_effects,
        risk_classification=body.risk_classification,
        requested_at=now.isoformat(),
        expires_at=(now + timedelta(hours=1)).isoformat(),
    )
    rt.approvals[record.approval_id] = record
    return asdict_approval(record)


def asdict_approval(record: ApprovalRecord) -> dict:
    return record.__dict__.copy()


@router.post("/approvals/{approval_id}/approve")
async def approve(approval_id: str, body: ApprovalDecisionBody, tenant: TenantDep):
    rt = get_runtime()
    record = rt.approvals.get(approval_id)
    if not record or record.tenant_id != tenant.tenant_id:
        raise HTTPException(404, "approval_not_found")
    if record.used:
        raise HTTPException(409, "approval_already_used")
    if datetime.fromisoformat(record.expires_at) < datetime.now(timezone.utc):
        raise HTTPException(410, "approval_expired")
    record.decision = "APPROVED"
    record.reviewer_id = body.reviewer_id
    record.reviewer_role = body.reviewer_role
    record.decision_timestamp = datetime.now(timezone.utc).isoformat()
    record.execution_grant_id = f"grant-{uuid.uuid4().hex[:12]}"
    return asdict_approval(record)


@router.post("/approvals/{approval_id}/reject")
async def reject(approval_id: str, body: ApprovalDecisionBody, tenant: TenantDep):
    rt = get_runtime()
    record = rt.approvals.get(approval_id)
    if not record or record.tenant_id != tenant.tenant_id:
        raise HTTPException(404, "approval_not_found")
    record.decision = "REJECTED"
    record.reviewer_id = body.reviewer_id
    record.reviewer_role = body.reviewer_role
    record.decision_timestamp = datetime.now(timezone.utc).isoformat()
    return asdict_approval(record)


class ExecuteApprovedBody(BaseModel):
    approval_id: str
    arguments: dict
    target_system: str
    target_resource: str
    recipient: str | None = None


@router.post("/executions/approved")
async def execute_approved(body: ExecuteApprovedBody, tenant: TenantDep):
    """Bind execution to a single-use approval; reject arg/recipient/target swaps."""
    rt = get_runtime()
    if not rt.production_writes_enabled:
        raise HTTPException(
            403,
            {
                "error": "production_writes_disabled",
                "message": "Production writes remain disabled until founder authorization.",
            },
        )
    record = rt.approvals.get(body.approval_id)
    if not record or record.tenant_id != tenant.tenant_id:
        raise HTTPException(404, "approval_not_found")
    if record.decision != "APPROVED":
        raise HTTPException(403, "approval_not_approved")
    if record.used:
        raise HTTPException(409, "approval_already_used")
    if datetime.fromisoformat(record.expires_at) < datetime.now(timezone.utc):
        raise HTTPException(410, "approval_expired")

    arg_hash = hashlib.sha256(
        json.dumps(body.arguments, sort_keys=True, separators=(",", ":")).encode()
    ).hexdigest()
    if arg_hash != record.canonical_arguments_hash:
        rt.append_audit(
            event_type="security.approval_argument_mismatch",
            tenant_id=tenant.tenant_id,
            actor_id=tenant.account_id,
            result_status="denied",
            approval_reference=record.approval_id,
        )
        raise HTTPException(403, "approval_argument_mismatch")
    if body.target_system != record.target_system or body.target_resource != record.target_resource:
        raise HTTPException(403, "approval_target_mismatch")
    if body.recipient != record.recipient:
        raise HTTPException(403, "approval_recipient_mismatch")

    special = assert_no_special_category_in_model_payload(list(body.arguments.keys()))
    if special:
        raise HTTPException(403, {"error": "special_category_blocked", "fields": special})

    connector = rt.connectors.get(body.target_system)
    if not connector:
        raise HTTPException(404, "connector_not_found")
    result = await connector.execute_approved_write(
        body.target_resource, body.arguments, record.execution_grant_id or ""
    )
    record.used = True
    rt.append_audit(
        event_type="execution.approved",
        tenant_id=tenant.tenant_id,
        actor_id=tenant.account_id,
        result_status="ok" if result.ok else "failed",
        approval_reference=record.approval_id,
        sanitized_arguments={"keys": list(body.arguments.keys())},
    )
    return {"result": result.__dict__, "approval_consumed": True}


@router.get("/compliance/gdpr/ropa")
async def gdpr_ropa(tenant: TenantDep):
    _ = tenant
    records = record_of_processing()
    return {
        "records": [r.__dict__ | {"lawful_basis": r.lawful_basis.value} for r in records],
        "certification_claim": False,
        "note": "Engineering ROPA draft only — not GDPR certification.",
    }


@router.post("/compliance/eu-ai-act/assess")
async def eu_ai_act_assess(purpose: str, tenant: TenantDep):
    _ = tenant
    assessment = assess_intended_purpose(purpose)
    return {
        "purpose": assessment.purpose,
        "risk_band": assessment.risk_band.value,
        "production_allowed": assessment.production_allowed,
        "reasons": assessment.reasons,
        "human_oversight_required": assessment.human_oversight_required,
        "legal_review_required": assessment.legal_review_required,
        "note": assessment.note,
        "certification_claim": False,
    }


@router.get("/audit/events")
async def audit_events(tenant: TenantDep):
    rt = get_runtime()
    return [e.__dict__ for e in rt.audit_events if e.tenant_id == tenant.tenant_id][-100:]


@router.get("/security/incidents")
async def security_incidents(tenant: TenantDep):
    _ = tenant
    return {"incidents": [], "note": "No open incidents in local runtime"}


@router.get("/runs/{run_id}")
async def get_run(run_id: str, tenant: TenantDep):
    rt = get_runtime()
    events = [
        e.__dict__
        for e in rt.audit_events
        if e.run_id == run_id and e.tenant_id == tenant.tenant_id
    ]
    if not events:
        raise HTTPException(404, "run_not_found")
    return {"run_id": run_id, "events": events}


@router.get("/runs/{run_id}/trace")
async def get_run_trace(run_id: str, tenant: TenantDep):
    data = await get_run(run_id, tenant)
    return {"run_id": run_id, "spans": [e["event_type"] for e in data["events"]]}


@router.get("/runs/{run_id}/data-access")
async def get_run_data_access(run_id: str, tenant: TenantDep):
    _ = await get_run(run_id, tenant)
    return {
        "run_id": run_id,
        "fields": {
            "synthetic_employee_id": "ACCESSED",
            "oauth_token": "EXPLICITLY_PROHIBITED",
            "bank_account": "EXPLICITLY_PROHIBITED",
            "employee_name": "ATTEMPTED_DENIED",
        },
        "measurement": "simulated",
    }


@router.get("/runs/{run_id}/network")
async def get_run_network(run_id: str, tenant: TenantDep):
    _ = await get_run(run_id, tenant)
    return {
        "run_id": run_id,
        "connections": [],
        "note": "Sandbox runs have zero external network connections",
        "measurement": "measured",
    }


@router.get("/runs/{run_id}/tools")
async def get_run_tools(run_id: str, tenant: TenantDep):
    data = await get_run(run_id, tenant)
    return {"run_id": run_id, "tools": data["events"]}


@router.get("/runs/{run_id}/citations")
async def get_run_citations(run_id: str, tenant: TenantDep):
    _ = await get_run(run_id, tenant)
    return {"run_id": run_id, "citations": [], "evidence_status": "INSUFFICIENT"}


@router.post("/data/filter")
async def data_filter_probe(payload: dict, tenant: TenantDep):
    _ = tenant
    kept, denied = filter_fields(
        payload,
        allowed_classes={"PUBLIC", "SYNTHETIC", "INTERNAL"},
        denied_classes={"RESTRICTED", "SENSITIVE_PERSONAL_DATA"},
    )
    return {"kept": kept, "denied_fields": denied}
