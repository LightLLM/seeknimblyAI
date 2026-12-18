"""Tenant context derived from authenticated claims only."""

from __future__ import annotations

from dataclasses import dataclass

from app.security.authentication import Role


@dataclass(frozen=True)
class TenantContext:
    tenant_id: str
    account_id: str
    roles: tuple[Role, ...]

    def require_role(self, *allowed: Role) -> None:
        if not any(role in self.roles for role in allowed):
            raise PermissionError(f"Requires one of roles: {allowed}")
