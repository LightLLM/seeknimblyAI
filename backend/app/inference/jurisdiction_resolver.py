"""Jurisdiction resolution — never from IP/geo alone."""

from __future__ import annotations

import re

from app.schemas.answers import NimbleQueryRequest
from app.services.jurisdictions import get_jurisdiction

_CODE = re.compile(r"\b((?:CA|US)-[A-Z]{2,3})\b", re.I)

_NAME_MAP = {
    "british columbia": "CA-BC",
    "bc": "CA-BC",
    "ontario": "CA-ON",
    "alberta": "CA-AB",
    "quebec": "CA-QC",
    "california": "US-CA",
    "washington": "US-WA",
    "texas": "US-TX",
    "new york": "US-NY",
    "federal canada": "CA-FED",
    "us federal": "US-FED",
}


def resolve_jurisdictions(request: NimbleQueryRequest) -> list[str]:
    found: list[str] = []
    for code in request.jurisdictions:
        j = get_jurisdiction(code)
        if j:
            found.append(j.code)
    for match in _CODE.findall(request.question):
        j = get_jurisdiction(match.upper())
        if j and j.code not in found:
            found.append(j.code)
    q = request.question.lower()
    for name, code in _NAME_MAP.items():
        if name in q and code not in found:
            found.append(code)
    return found
