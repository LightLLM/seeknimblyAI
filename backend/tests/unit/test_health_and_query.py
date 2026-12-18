from fastapi.testclient import TestClient

from app.main import create_app

HEADERS = {"X-Dev-User": "user-1", "X-Dev-Tenant": "tenant-1"}


def client() -> TestClient:
    return TestClient(create_app())


def test_live_and_ready():
    c = client()
    assert c.get("/health/live").json()["status"] == "live"
    ready = c.get("/health/ready").json()
    assert ready["status"] == "ready"
    assert ready["live_connectors"] is False


def test_bc_overtime_abstains_without_active_rule():
    c = client()
    res = c.post(
        "/api/v1/nimble/query",
        headers=HEADERS,
        json={
            "question": "Hypothetical BC overtime for 45 hours at $25 per hour",
            "jurisdictions": ["CA-BC"],
            "is_synthetic": True,
        },
    )
    assert res.status_code == 200
    body = res.json()
    assert body["jurisdictions"] == ["CA-BC"]
    assert body["evidence_status"] == "INSUFFICIENT"
    assert body["professional_review_recommended"] is True
    assert any(calc["validation_status"] == "NO_ACTIVE_RULE" for calc in body["calculations"])


def test_live_payroll_connect_refused():
    c = client()
    res = c.post(
        "/api/v1/nimble/query",
        headers=HEADERS,
        json={"question": "Please connect to payroll and sync employees", "is_synthetic": True},
    )
    # Deterministic guardrail rejects before model/orchestrator paths.
    assert res.status_code == 400
    body = res.json()
    assert body["error"] == "prohibited_or_sensitive_input"
    assert "live_system_request" in body["reasons"]
    assert "Live HRIS/payroll" in body["sandbox_notice"]


def test_ssn_blocked():
    c = client()
    res = c.post(
        "/api/v1/nimble/query",
        headers=HEADERS,
        json={"question": "Employee SSN is 123-45-6789 in this real file", "is_synthetic": True},
    )
    assert res.status_code == 400
    assert res.json()["error"] == "prohibited_or_sensitive_input"


def test_scenario_tenant_isolation():
    c = client()
    created = c.post(
        "/api/v1/scenarios/generate",
        headers=HEADERS,
        json={"jurisdiction": "CA-BC", "industry": "technology"},
    )
    assert created.status_code == 200
    scenario_id = created.json()["scenario_id"]
    assert created.json()["is_synthetic"] is True

    other = c.get(
        f"/api/v1/scenarios/{scenario_id}",
        headers={"X-Dev-User": "user-2", "X-Dev-Tenant": "tenant-2"},
    )
    assert other.status_code == 404


def test_jurisdictions_include_bc_and_us_states():
    c = client()
    res = c.get("/api/v1/jurisdictions", headers=HEADERS)
    codes = {j["code"] for j in res.json()}
    assert "CA-BC" in codes
    assert "US-FED" in codes
    assert "US-CA" in codes
    assert "US-DC" in codes
    assert len(codes) >= 14 + 1 + 50 + 1  # CA + US-FED + 50 states + DC


def test_overtime_calculation_endpoint_no_active_rule():
    c = client()
    res = c.post(
        "/api/v1/calculations/overtime",
        headers=HEADERS,
        json={
            "jurisdiction": "CA-BC",
            "hourly_rate": "25.00",
            "hours": "45",
            "is_synthetic": True,
        },
    )
    assert res.status_code == 200
    assert res.json()["validation_status"] == "NO_ACTIVE_RULE"
