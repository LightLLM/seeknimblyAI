"""FastAPI dependencies for auth, tenant context, and DB sessions."""

from collections.abc import AsyncGenerator
from typing import Annotated

from fastapi import Depends, Header, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

from app.config import Settings, get_settings
from app.security.authentication import AuthenticatedPrincipal, authenticate_request
from app.security.tenant_context import TenantContext

_engine = None
_session_factory: async_sessionmaker[AsyncSession] | None = None


def get_engine(settings: Settings | None = None):
    global _engine, _session_factory
    settings = settings or get_settings()
    if _engine is None:
        _engine = create_async_engine(settings.database_url, pool_pre_ping=True)
        _session_factory = async_sessionmaker(_engine, expire_on_commit=False)
    return _engine


async def get_db() -> AsyncGenerator[AsyncSession, None]:
    get_engine()
    assert _session_factory is not None
    async with _session_factory() as session:
        yield session


async def get_principal(
    authorization: Annotated[str | None, Header()] = None,
    x_dev_user: Annotated[str | None, Header(alias="X-Dev-User")] = None,
    x_dev_tenant: Annotated[str | None, Header(alias="X-Dev-Tenant")] = None,
    settings: Settings = Depends(get_settings),
) -> AuthenticatedPrincipal:
    try:
        return authenticate_request(
            authorization=authorization,
            dev_user=x_dev_user,
            dev_tenant=x_dev_tenant,
            settings=settings,
        )
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail=str(exc)) from exc


async def get_tenant(
    principal: AuthenticatedPrincipal = Depends(get_principal),
) -> TenantContext:
    # Tenant identity is derived from verified auth claims — never from client body.
    return TenantContext(
        tenant_id=principal.tenant_id,
        account_id=principal.account_id,
        roles=principal.roles,
    )


SettingsDep = Annotated[Settings, Depends(get_settings)]
PrincipalDep = Annotated[AuthenticatedPrincipal, Depends(get_principal)]
TenantDep = Annotated[TenantContext, Depends(get_tenant)]
DbDep = Annotated[AsyncSession, Depends(get_db)]
