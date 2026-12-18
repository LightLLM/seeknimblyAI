"""Encryption helpers placeholders.

TLS is terminated at the reverse proxy / platform. Application-level field
encryption for highly sensitive account data is planned; Phase A stores
synthetic sandbox data only and hashes email references where needed.
"""

from __future__ import annotations

import hashlib


def hash_identifier(value: str, *, salt: str = "nimble-phase-a") -> str:
    return hashlib.sha256(f"{salt}:{value}".encode()).hexdigest()
