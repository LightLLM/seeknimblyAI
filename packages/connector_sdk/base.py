"""Typed connector interface — agents never receive raw credentials."""

from __future__ import annotations

from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from enum import Enum
from typing import Any


class SideEffectType(str, Enum):
    NONE = "NONE"
    MESSAGE = "MESSAGE"
    RECORD_WRITE = "RECORD_WRITE"
    FILE_WRITE = "FILE_WRITE"
    MONEY_MOVEMENT = "MONEY_MOVEMENT"


@dataclass
class ConnectorManifest:
    connector_id: str
    vendor: str
    supported_operations: list[str]
    required_oauth_scopes: list[str]
    readable_fields: list[str]
    writable_fields: list[str]
    data_classifications: list[str]
    side_effect_types: list[SideEffectType]
    idempotency_support: bool
    sandbox_support: bool
    rate_limits: dict[str, Any] = field(default_factory=dict)
    supported_regions: list[str] = field(default_factory=list)
    verification_methods: list[str] = field(default_factory=list)
    rollback_capabilities: list[str] = field(default_factory=list)


@dataclass
class ConnectorResult:
    ok: bool
    operation: str
    data: dict[str, Any] = field(default_factory=dict)
    error: str | None = None
    simulated: bool = True


class BaseConnector(ABC):
    manifest: ConnectorManifest

    @abstractmethod
    async def validate_configuration(self) -> ConnectorResult: ...

    @abstractmethod
    async def authorize(self) -> ConnectorResult: ...

    @abstractmethod
    async def refresh_authorization(self) -> ConnectorResult: ...

    @abstractmethod
    async def read(self, resource: str, fields: list[str]) -> ConnectorResult: ...

    @abstractmethod
    async def propose_write(self, resource: str, payload: dict) -> ConnectorResult: ...

    @abstractmethod
    async def execute_approved_write(
        self, resource: str, payload: dict, execution_grant_id: str
    ) -> ConnectorResult: ...

    @abstractmethod
    async def verify_outcome(self, reference: str) -> ConnectorResult: ...

    @abstractmethod
    async def reconcile_unknown_outcome(self, reference: str) -> ConnectorResult: ...

    @abstractmethod
    async def revoke(self) -> ConnectorResult: ...


class MockConnector(BaseConnector):
    """Sandbox-only connector — never opens network sockets."""

    def __init__(self, manifest: ConnectorManifest):
        self.manifest = manifest
        self._authorized = False
        self._writes: dict[str, dict] = {}

    async def validate_configuration(self) -> ConnectorResult:
        return ConnectorResult(True, "validate_configuration", simulated=True)

    async def authorize(self) -> ConnectorResult:
        self._authorized = True
        return ConnectorResult(True, "authorize", {"grant": "mock-grant"}, simulated=True)

    async def refresh_authorization(self) -> ConnectorResult:
        if not self._authorized:
            return ConnectorResult(False, "refresh_authorization", error="not_authorized")
        return ConnectorResult(True, "refresh_authorization", simulated=True)

    async def read(self, resource: str, fields: list[str]) -> ConnectorResult:
        if not self._authorized:
            return ConnectorResult(False, "read", error="not_authorized")
        allowed = [f for f in fields if f in self.manifest.readable_fields]
        return ConnectorResult(
            True,
            "read",
            {"resource": resource, "fields": {f: f"synthetic:{f}" for f in allowed}},
            simulated=True,
        )

    async def propose_write(self, resource: str, payload: dict) -> ConnectorResult:
        return ConnectorResult(
            True, "propose_write", {"resource": resource, "draft": payload}, simulated=True
        )

    async def execute_approved_write(
        self, resource: str, payload: dict, execution_grant_id: str
    ) -> ConnectorResult:
        if not execution_grant_id:
            return ConnectorResult(False, "execute_approved_write", error="missing_grant")
        # Mock still refuses money movement.
        if SideEffectType.MONEY_MOVEMENT in self.manifest.side_effect_types:
            return ConnectorResult(
                False, "execute_approved_write", error="money_movement_not_permitted"
            )
        self._writes[execution_grant_id] = {"resource": resource, "payload": payload}
        return ConnectorResult(
            True,
            "execute_approved_write",
            {"reference": execution_grant_id, "status": "simulated_applied"},
            simulated=True,
        )

    async def verify_outcome(self, reference: str) -> ConnectorResult:
        if reference in self._writes:
            return ConnectorResult(True, "verify_outcome", {"status": "verified"}, simulated=True)
        return ConnectorResult(False, "verify_outcome", error="unknown_reference")

    async def reconcile_unknown_outcome(self, reference: str) -> ConnectorResult:
        return await self.verify_outcome(reference)

    async def revoke(self) -> ConnectorResult:
        self._authorized = False
        return ConnectorResult(True, "revoke", simulated=True)
