"""Privacy-preserving request audit middleware.

Does not log raw prompts, credentials, or unredacted conversation content.
"""

from __future__ import annotations

import time
import uuid
from dataclasses import asdict, dataclass
from typing import Any

from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request
from starlette.responses import Response

# In-memory append-only buffer for Phase A local demos.
# Not immutable storage — do not describe as tamper-proof.
_AUDIT_BUFFER: list[dict[str, Any]] = []


@dataclass
class AuditEvent:
    request_id: str
    method: str
    path: str
    status_code: int
    duration_ms: float
    security_category: str = "request"


def record_event(event: AuditEvent) -> None:
    _AUDIT_BUFFER.append(asdict(event))


def list_events(limit: int = 100) -> list[dict[str, Any]]:
    return _AUDIT_BUFFER[-limit:]


class AuditMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next) -> Response:
        request_id = request.headers.get("X-Request-ID") or str(uuid.uuid4())
        started = time.perf_counter()
        response = await call_next(request)
        duration_ms = (time.perf_counter() - started) * 1000
        record_event(
            AuditEvent(
                request_id=request_id,
                method=request.method,
                path=request.url.path,
                status_code=response.status_code,
                duration_ms=round(duration_ms, 2),
            )
        )
        response.headers["X-Request-ID"] = request_id
        return response
