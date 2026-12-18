from __future__ import annotations

from datetime import datetime
from enum import Enum
from typing import Any

from pydantic import BaseModel, Field


class DeploymentLevel(str, Enum):
    L0_SYNTHETIC_SANDBOX = "L0_SYNTHETIC_SANDBOX"
    L1_EVALUATION = "L1_EVALUATION"
    L2_VENDOR_TEST_ENVIRONMENT = "L2_VENDOR_TEST_ENVIRONMENT"
    L3_PRODUCTION_READ_ONLY = "L3_PRODUCTION_READ_ONLY"
    L4_SHADOW_EXECUTION = "L4_SHADOW_EXECUTION"
    L5_SUPERVISED_PRODUCTION = "L5_SUPERVISED_PRODUCTION"
    L6_BOUNDED_AUTONOMY = "L6_BOUNDED_AUTONOMY"


class RiskClassification(str, Enum):
    LOW = "LOW"
    MEDIUM = "MEDIUM"
    HIGH = "HIGH"
    PROHIBITED = "PROHIBITED"


class RevocationStatus(str, Enum):
    ACTIVE = "ACTIVE"
    PAUSED = "PAUSED"
    REVOKED = "REVOKED"


class AgentManifest(BaseModel):
    agent_id: str
    agent_version: str
    artifact_digest: str
    tenant_id: str
    owner: str
    intended_purpose: str
    environment: str  # sandbox | vendor_test | production
    deployment_level: DeploymentLevel
    risk_classification: RiskClassification
    approved_model_versions: list[str] = Field(default_factory=list)
    allowed_tools: list[str] = Field(default_factory=list)
    denied_tools: list[str] = Field(default_factory=list)
    allowed_data_classes: list[str] = Field(default_factory=list)
    denied_data_classes: list[str] = Field(default_factory=lambda: ["RESTRICTED"])
    allowed_fields: list[str] = Field(default_factory=list)
    allowed_destinations: list[str] = Field(default_factory=list)
    allowed_recipients: list[str] = Field(default_factory=list)
    max_tool_calls: int = 20
    max_runtime_seconds: int = 300
    max_token_budget: int = 50_000
    max_run_cost: float = 5.0
    approval_requirements: list[str] = Field(default_factory=list)
    evaluation_report_id: str | None = None
    policy_version: str = "policy-v1"
    approved_by: str | None = None
    approved_at: datetime | None = None
    expires_at: datetime | None = None
    signature: str | None = None
    revocation_status: RevocationStatus = RevocationStatus.ACTIVE

    def canonical_dict(self) -> dict[str, Any]:
        data = self.model_dump(mode="json")
        data.pop("signature", None)
        return data
