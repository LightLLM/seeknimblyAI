from packages.agent_manifest.schema import (
    AgentManifest,
    DeploymentLevel,
    RiskClassification,
)
from packages.authorization.policy import PolicyEngine, PolicyRequest


def _manifest(**kwargs):
    base = dict(
        agent_id="x",
        agent_version="1",
        artifact_digest="d",
        tenant_id="t",
        owner="o",
        intended_purpose="test",
        environment="sandbox",
        deployment_level=DeploymentLevel.L0_SYNTHETIC_SANDBOX,
        risk_classification=RiskClassification.LOW,
        allowed_tools=["simulate"],
    )
    base.update(kwargs)
    return AgentManifest(**base)


def test_autonomous_termination_denied():
    engine = PolicyEngine()
    decision = engine.evaluate(
        PolicyRequest(
            agent=_manifest(),
            user_roles=["USER"],
            tool_name="autonomous_terminate",
            operation_type="write",
            destination="sandbox",
        )
    )
    assert decision.decision.value == "DENY"
