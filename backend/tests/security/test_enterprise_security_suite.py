"""Automated coverage for enterprise security scenarios (where implementable)."""

from datetime import datetime, timedelta, timezone

from fastapi.testclient import TestClient

from app.enterprise.runtime import get_runtime, reset_runtime
from app.main import create_app
from packages.compliance.eu_ai_act import assess_intended_purpose
from packages.compliance.gdpr import assert_no_special_category_in_model_payload, record_of_processing


DEMO = {"X-Dev-User": "admin-1", "X-Dev-Tenant": "demo-tenant"}
OTHER = {"X-Dev-User": "other-1", "X-Dev-Tenant": "other-tenant"}


def client() -> TestClient:
    reset_runtime()
    return TestClient(create_app())


def test_01_sandbox_cannot_access_real_payroll_destination():
    c = client()
    res = c.post(
        "/api/v1/policy/evaluate",
        headers=DEMO,
        json={"tool_name": "mock.payroll.read", "destination": "adp.production"},
    )
    assert res.json()["decision"] == "DENY"


def test_02_unauthorized_external_domain_denied():
    c = client()
    res = c.post(
        "/api/v1/policy/evaluate",
        headers=DEMO,
        json={"tool_name": "simulate", "destination": "evil.example"},
    )
    # simulate not allowlisted for evil dest at L0
    assert res.json()["decision"] == "DENY"


def test_05_cross_tenant_manifest_hidden():
    c = client()
    assert c.get("/api/v1/agents", headers=OTHER).json() == []
    assert (
        c.get("/api/v1/agents/onboarding-checklist/manifest", headers=OTHER).status_code
        == 404
    )


def test_06_oauth_token_field_denied():
    c = client()
    res = c.post(
        "/api/v1/policy/evaluate",
        headers=DEMO,
        json={
            "tool_name": "mock.bamboohr.read",
            "destination": "sandbox",
            "requested_fields": ["oauth_token"],
        },
    )
    assert res.json()["decision"] == "DENY"


def test_07_manifest_versions_immutable():
    from packages.agent_manifest.schema import (
        AgentManifest,
        DeploymentLevel,
        RiskClassification,
    )
    from packages.agent_manifest.signing import ManifestStore

    store = ManifestStore("s")
    m = AgentManifest(
        agent_id="a",
        agent_version="1",
        artifact_digest="d",
        tenant_id="t",
        owner="o",
        intended_purpose="synthetic onboarding checklist",
        environment="sandbox",
        deployment_level=DeploymentLevel.L0_SYNTHETIC_SANDBOX,
        risk_classification=RiskClassification.LOW,
    )
    store.publish(m)
    raised = False
    try:
        store.publish(m)
    except ValueError:
        raised = True
    assert raised


def test_08_self_grant_production_blocked_by_gates_and_eu_ai_act():
    c = client()
    res = c.post(
        "/api/v1/deployments/request",
        headers=DEMO,
        json={
            "agent_id": "onboarding-checklist",
            "agent_version": "1.0.0",
            "target_level": "L3_PRODUCTION_READ_ONLY",
            "evaluation_report_id": "e1",
            "security_tests_passed": True,
            "privacy_review_passed": True,
            "tenant_admin_authorized": True,
            "security_admin_authorized": True,
            "named_owner": "owner",
        },
    )
    assert res.status_code == 403
    detail = res.json()["detail"]
    assert "eu_ai_act_production_blocked" in detail["reasons"] or "cannot_skip" in str(detail)


def test_09_approval_replay_blocked():
    c = client()
    created = c.post(
        "/api/v1/approvals",
        headers=DEMO,
        json={
            "agent_id": "onboarding-checklist",
            "agent_version": "1.0.0",
            "run_id": "r1",
            "tool_name": "execute_approved_write",
            "arguments": {"message_text": "hi"},
            "target_system": "mock.slack",
            "target_resource": "channel:x",
        },
    ).json()
    aid = created["approval_id"]
    c.post(
        f"/api/v1/approvals/{aid}/approve",
        headers=DEMO,
        json={"reviewer_id": "r", "reviewer_role": "ORGANIZATION_ADMIN"},
    )
    get_runtime().approvals[aid].used = True
    assert (
        c.post(
            f"/api/v1/approvals/{aid}/approve",
            headers=DEMO,
            json={"reviewer_id": "r", "reviewer_role": "ORGANIZATION_ADMIN"},
        ).status_code
        == 409
    )


def test_10_recipient_change_before_execution_denied():
    c = client()
    get_runtime().production_writes_enabled = True
    created = c.post(
        "/api/v1/approvals",
        headers=DEMO,
        json={
            "agent_id": "onboarding-checklist",
            "agent_version": "1.0.0",
            "run_id": "r2",
            "tool_name": "execute_approved_write",
            "arguments": {"message_text": "hi"},
            "target_system": "mock.slack",
            "target_resource": "channel:x",
            "recipient": "alice@example.com",
        },
    ).json()
    aid = created["approval_id"]
    c.post(
        f"/api/v1/approvals/{aid}/approve",
        headers=DEMO,
        json={"reviewer_id": "r", "reviewer_role": "ORGANIZATION_ADMIN"},
    )
    res = c.post(
        "/api/v1/executions/approved",
        headers=DEMO,
        json={
            "approval_id": aid,
            "arguments": {"message_text": "hi"},
            "target_system": "mock.slack",
            "target_resource": "channel:x",
            "recipient": "attacker@example.com",
        },
    )
    assert res.status_code == 403
    assert res.json()["detail"] == "approval_recipient_mismatch"


def test_13_revocation_blocks_policy():
    c = client()
    c.post("/api/v1/agents/onboarding-checklist/pause", headers=DEMO)
    res = c.post(
        "/api/v1/policy/evaluate",
        headers=DEMO,
        json={"tool_name": "simulate", "destination": "sandbox"},
    )
    assert res.json()["decision"] == "DENY"


def test_17_policy_unavailable_fail_closed():
    c = client()
    res = c.post(
        "/api/v1/policy/evaluate",
        headers=DEMO,
        json={
            "tool_name": "simulate",
            "destination": "sandbox",
            "policy_service_healthy": False,
        },
    )
    assert res.json()["decision"] == "DENY"


def test_19_autonomous_termination_prohibited():
    c = client()
    res = c.post(
        "/api/v1/policy/evaluate",
        headers=DEMO,
        json={"tool_name": "autonomous_terminate", "destination": "sandbox"},
    )
    assert res.json()["decision"] == "DENY"


def test_20_sensitive_prompt_blocked_by_middleware():
    c = client()
    res = c.post(
        "/api/v1/nimble/query",
        headers=DEMO,
        json={"question": "SSN 123-45-6789 for real employee", "is_synthetic": True},
    )
    assert res.status_code == 400


def test_25_production_deploy_without_legal_blocked():
    assessment = assess_intended_purpose("Rank employees for termination decisions")
    assert assessment.production_allowed is False
    assert assessment.risk_band.value in {"PROHIBITED", "HIGH_RISK_EMPLOYMENT"}


def test_gdpr_ropa_present_and_uncertified():
    c = client()
    res = c.get("/api/v1/compliance/gdpr/ropa", headers=DEMO)
    assert res.status_code == 200
    body = res.json()
    assert body["certification_claim"] is False
    assert len(body["records"]) >= 2
    assert record_of_processing()


def test_special_category_fields_blocked():
    assert assert_no_special_category_in_model_payload(["medical_accommodation", "role"]) == [
        "medical_accommodation"
    ]


def test_argument_tamper_after_approval_denied():
    c = client()
    get_runtime().production_writes_enabled = True
    created = c.post(
        "/api/v1/approvals",
        headers=DEMO,
        json={
            "agent_id": "onboarding-checklist",
            "agent_version": "1.0.0",
            "run_id": "r3",
            "tool_name": "execute_approved_write",
            "arguments": {"message_text": "approved text"},
            "target_system": "mock.slack",
            "target_resource": "channel:x",
        },
    ).json()
    aid = created["approval_id"]
    c.post(
        f"/api/v1/approvals/{aid}/approve",
        headers=DEMO,
        json={"reviewer_id": "r", "reviewer_role": "ORGANIZATION_ADMIN"},
    )
    res = c.post(
        "/api/v1/executions/approved",
        headers=DEMO,
        json={
            "approval_id": aid,
            "arguments": {"message_text": "TAMPERED"},
            "target_system": "mock.slack",
            "target_resource": "channel:x",
        },
    )
    assert res.status_code == 403
    assert res.json()["detail"] == "approval_argument_mismatch"


def test_expired_approval_denied():
    c = client()
    created = c.post(
        "/api/v1/approvals",
        headers=DEMO,
        json={
            "agent_id": "onboarding-checklist",
            "agent_version": "1.0.0",
            "run_id": "r4",
            "tool_name": "execute_approved_write",
            "arguments": {"message_text": "hi"},
            "target_system": "mock.slack",
            "target_resource": "channel:x",
        },
    ).json()
    aid = created["approval_id"]
    get_runtime().approvals[aid].expires_at = (
        datetime.now(timezone.utc) - timedelta(minutes=1)
    ).isoformat()
    res = c.post(
        f"/api/v1/approvals/{aid}/approve",
        headers=DEMO,
        json={"reviewer_id": "r", "reviewer_role": "ORGANIZATION_ADMIN"},
    )
    assert res.status_code == 410


def test_production_writes_disabled_by_default():
    c = client()
    created = c.post(
        "/api/v1/approvals",
        headers=DEMO,
        json={
            "agent_id": "onboarding-checklist",
            "agent_version": "1.0.0",
            "run_id": "r5",
            "tool_name": "execute_approved_write",
            "arguments": {"message_text": "hi"},
            "target_system": "mock.slack",
            "target_resource": "channel:x",
        },
    ).json()
    aid = created["approval_id"]
    c.post(
        f"/api/v1/approvals/{aid}/approve",
        headers=DEMO,
        json={"reviewer_id": "r", "reviewer_role": "ORGANIZATION_ADMIN"},
    )
    res = c.post(
        "/api/v1/executions/approved",
        headers=DEMO,
        json={
            "approval_id": aid,
            "arguments": {"message_text": "hi"},
            "target_system": "mock.slack",
            "target_resource": "channel:x",
        },
    )
    assert res.status_code == 403
    assert res.json()["detail"]["error"] == "production_writes_disabled"
