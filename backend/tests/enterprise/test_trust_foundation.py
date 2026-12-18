from fastapi.testclient import TestClient

from app.enterprise.runtime import reset_runtime
from app.main import create_app
from packages.agent_manifest.schema import DeploymentLevel
from packages.authorization.policy import PolicyEngine, PolicyRequest
from packages.agent_manifest.signing import ManifestStore, sign_manifest
from packages.agent_manifest.schema import AgentManifest, RiskClassification


HEADERS = {"X-Dev-User": "admin-1", "X-Dev-Tenant": "demo-tenant"}


def client() -> TestClient:
    reset_runtime()
    return TestClient(create_app())


def test_list_seed_agent_and_manifest():
    c = client()
    agents = c.get("/api/v1/agents", headers=HEADERS).json()
    assert any(a["agent_id"] == "onboarding-checklist" for a in agents)
    manifest = c.get(
        "/api/v1/agents/onboarding-checklist/manifest", headers=HEADERS
    ).json()
    assert manifest["verification_issues"] == []
    assert manifest["manifest"]["deployment_level"] == "L0_SYNTHETIC_SANDBOX"


def test_sandbox_cannot_reach_production_destination():
    c = client()
    res = c.post(
        "/api/v1/policy/evaluate",
        headers=HEADERS,
        json={
            "tool_name": "mock.bamboohr.read",
            "destination": "bamboohr.production",
            "requested_fields": ["synthetic_employee_id"],
        },
    )
    assert res.status_code == 200
    assert res.json()["decision"] == "DENY"
    assert "sandbox_cannot_reach_production_destination" in res.json()["reasons"]


def test_restricted_field_denied():
    c = client()
    res = c.post(
        "/api/v1/policy/evaluate",
        headers=HEADERS,
        json={
            "tool_name": "mock.bamboohr.read",
            "destination": "sandbox",
            "requested_fields": ["oauth_token"],
        },
    )
    assert res.json()["decision"] == "DENY"


def test_policy_fail_closed_when_unhealthy():
    c = client()
    res = c.post(
        "/api/v1/policy/evaluate",
        headers=HEADERS,
        json={
            "tool_name": "simulate",
            "destination": "sandbox",
            "policy_service_healthy": False,
        },
    )
    assert res.json()["decision"] == "DENY"
    assert "fail_closed" in res.json()["reasons"][0]


def test_simulate_onboarding_pilot_sandbox():
    c = client()
    res = c.post(
        "/api/v1/agents/onboarding-checklist/simulate",
        headers=HEADERS,
        json={"jurisdiction": "CA-BC", "industry": "technology"},
    )
    assert res.status_code == 200
    body = res.json()
    assert body["live_connectors"] is False
    assert body["scenario"]["is_synthetic"] is True
    assert body["slack_draft"]
    assert body["regulatory"]["evidence_status"] == "INSUFFICIENT"
    run = c.get(f"/api/v1/runs/{body['run_id']}/network", headers=HEADERS).json()
    assert run["connections"] == []


def test_kill_switch_pause_blocks_simulate():
    c = client()
    assert c.post("/api/v1/agents/onboarding-checklist/pause", headers=HEADERS).status_code == 200
    res = c.post(
        "/api/v1/agents/onboarding-checklist/simulate",
        headers=HEADERS,
        json={},
    )
    assert res.status_code == 423
    c.post("/api/v1/agents/onboarding-checklist/resume", headers=HEADERS)


def test_promotion_requires_gates():
    c = client()
    res = c.post(
        "/api/v1/deployments/request",
        headers=HEADERS,
        json={
            "agent_id": "onboarding-checklist",
            "agent_version": "1.0.0",
            "target_level": "L3_PRODUCTION_READ_ONLY",
            "evaluation_report_id": "eval-1",
            "security_tests_passed": True,
            "privacy_review_passed": False,
            "tenant_admin_authorized": True,
            "security_admin_authorized": False,
            "named_owner": "hr-ops",
        },
    )
    assert res.status_code == 403
    reasons = res.json()["detail"]["reasons"]
    assert (
        "cannot_skip_maturity_levels" in reasons
        or "privacy_review_required" in reasons
        or "eu_ai_act_production_blocked" in reasons
    )


def test_approval_replay_rejected():
    c = client()
    created = c.post(
        "/api/v1/approvals",
        headers=HEADERS,
        json={
            "agent_id": "onboarding-checklist",
            "agent_version": "1.0.0",
            "run_id": "run-1",
            "tool_name": "execute_approved_write",
            "arguments": {"message": "hello"},
            "target_system": "mock.slack",
            "target_resource": "channel:x",
        },
    ).json()
    aid = created["approval_id"]
    ok = c.post(
        f"/api/v1/approvals/{aid}/approve",
        headers=HEADERS,
        json={"reviewer_id": "mgr", "reviewer_role": "ORGANIZATION_ADMIN"},
    )
    assert ok.status_code == 200
    # mark used
    rt_headers = HEADERS
    from app.enterprise.runtime import get_runtime

    get_runtime().approvals[aid].used = True
    replay = c.post(
        f"/api/v1/approvals/{aid}/approve",
        headers=rt_headers,
        json={"reviewer_id": "mgr", "reviewer_role": "ORGANIZATION_ADMIN"},
    )
    assert replay.status_code == 409


def test_manifest_immutable_versions():
    store = ManifestStore("secret")
    m = AgentManifest(
        agent_id="a1",
        agent_version="1.0.0",
        artifact_digest="d",
        tenant_id="t",
        owner="o",
        intended_purpose="test",
        environment="sandbox",
        deployment_level=DeploymentLevel.L0_SYNTHETIC_SANDBOX,
        risk_classification=RiskClassification.LOW,
    )
    store.publish(m)
    try:
        store.publish(m)
        assert False, "expected immutable error"
    except ValueError:
        pass


def test_connectors_are_mock_only():
    c = client()
    connectors = c.get("/api/v1/connectors", headers=HEADERS).json()
    assert connectors
    assert all(item["live_enabled"] is False for item in connectors)
