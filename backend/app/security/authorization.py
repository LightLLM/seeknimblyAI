"""Role-based authorization helpers."""

from fastapi import HTTPException, status

from app.security.tenant_context import TenantContext
from app.security.authentication import Role


def require_roles(tenant: TenantContext, *roles: Role) -> None:
    try:
        tenant.require_role(*roles)
    except PermissionError as exc:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(exc)) from exc
