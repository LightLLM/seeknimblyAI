"""Authentication helpers.

Phase A supports:
- `dev` mode: trusted headers from local Next.js BFF / tests only
- `jwt` mode: HS256 JWT issued by the Next.js BFF (audience/issuer checked)

MFA and managed OIDC are planned; not claimed as implemented.
"""

from __future__ import annotations

import hashlib
import hmac
import json
import base64
from dataclasses import dataclass, field
from typing import Literal

from app.config import Settings

Role = Literal[
    "USER",
    "ORGANIZATION_ADMIN",
    "REGULATORY_REVIEWER",
    "SECURITY_ADMIN",
    "PLATFORM_ADMIN",
]


@dataclass(frozen=True)
class AuthenticatedPrincipal:
    account_id: str
    tenant_id: str
    email_hash: str | None = None
    roles: tuple[Role, ...] = ("USER",)


def _b64url_decode(data: str) -> bytes:
    padding = "=" * (-len(data) % 4)
    return base64.urlsafe_b64decode(data + padding)


def _verify_hs256_jwt(token: str, secret: str, audience: str, issuer: str) -> dict:
    try:
        header_b64, payload_b64, sig_b64 = token.split(".")
    except ValueError as exc:
        raise ValueError("Malformed token") from exc

    signing_input = f"{header_b64}.{payload_b64}".encode()
    expected = hmac.new(secret.encode(), signing_input, hashlib.sha256).digest()
    actual = _b64url_decode(sig_b64)
    if not hmac.compare_digest(expected, actual):
        raise ValueError("Invalid token signature")

    payload = json.loads(_b64url_decode(payload_b64))
    if payload.get("aud") != audience:
        raise ValueError("Invalid token audience")
    if payload.get("iss") != issuer:
        raise ValueError("Invalid token issuer")
    if not payload.get("sub") or not payload.get("tenant_id"):
        raise ValueError("Token missing required claims")
    return payload


def authenticate_request(
    *,
    authorization: str | None,
    dev_user: str | None,
    dev_tenant: str | None,
    settings: Settings,
) -> AuthenticatedPrincipal:
    if settings.auth_mode == "dev":
        if not dev_user or not dev_tenant:
            raise ValueError("Dev auth requires X-Dev-User and X-Dev-Tenant")
        return AuthenticatedPrincipal(
            account_id=dev_user,
            tenant_id=dev_tenant,
            roles=("USER",),
        )

    if not authorization or not authorization.startswith("Bearer "):
        raise ValueError("Missing bearer token")
    token = authorization.removeprefix("Bearer ").strip()
    claims = _verify_hs256_jwt(
        token,
        secret=settings.jwt_secret,
        audience=settings.jwt_audience,
        issuer=settings.jwt_issuer,
    )
    roles_raw = claims.get("roles") or ["USER"]
    roles = tuple(roles_raw)  # type: ignore[arg-type]
    return AuthenticatedPrincipal(
        account_id=str(claims["sub"]),
        tenant_id=str(claims["tenant_id"]),
        email_hash=claims.get("email_hash"),
        roles=roles,
    )
