"""Simple in-process rate limiting for local/dev.

Production must use a distributed limiter (Redis/edge). This implementation
is intentionally not claimed as multi-instance safe.
"""

from __future__ import annotations

import time
from collections import defaultdict, deque

from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request
from starlette.responses import JSONResponse, Response

from app.config import get_settings


class RateLimitMiddleware(BaseHTTPMiddleware):
    def __init__(self, app):
        super().__init__(app)
        self._hits: dict[str, deque[float]] = defaultdict(deque)

    async def dispatch(self, request: Request, call_next) -> Response:
        settings = get_settings()
        if request.url.path.startswith("/health"):
            return await call_next(request)

        key = request.client.host if request.client else "unknown"
        now = time.time()
        window = self._hits[key]
        while window and now - window[0] > 60:
            window.popleft()
        if len(window) >= settings.rate_limit_per_minute:
            return JSONResponse(status_code=429, content={"error": "rate_limit_exceeded"})
        window.append(now)
        return await call_next(request)
