"""HMAC manifest signing for Phase 1–2.

Production must move to KMS/HSM-backed signatures. Do not claim HSM strength here.
"""

from __future__ import annotations

import hashlib
import hmac
import json
from datetime import datetime, timezone

from packages.agent_manifest.schema import AgentManifest, RevocationStatus


def _canonical_bytes(manifest: AgentManifest) -> bytes:
    return json.dumps(manifest.canonical_dict(), sort_keys=True, separators=(",", ":")).encode()


def sign_manifest(manifest: AgentManifest, secret: str) -> AgentManifest:
    digest = hmac.new(secret.encode(), _canonical_bytes(manifest), hashlib.sha256).hexdigest()
    return manifest.model_copy(update={"signature": digest})


def verify_manifest(manifest: AgentManifest, secret: str) -> tuple[bool, list[str]]:
    issues: list[str] = []
    if not manifest.signature:
        issues.append("missing_signature")
        return False, issues
    expected = hmac.new(secret.encode(), _canonical_bytes(manifest), hashlib.sha256).hexdigest()
    if not hmac.compare_digest(expected, manifest.signature):
        issues.append("invalid_signature")
    if manifest.revocation_status == RevocationStatus.REVOKED:
        issues.append("revoked")
    if manifest.revocation_status == RevocationStatus.PAUSED:
        issues.append("paused")
    if manifest.expires_at and manifest.expires_at < datetime.now(timezone.utc):
        issues.append("expired")
    return not issues, issues


class ManifestStore:
    """Immutable version store (in-memory for Phase 1–2)."""

    def __init__(self, signing_secret: str):
        self._secret = signing_secret
        self._versions: dict[tuple[str, str], AgentManifest] = {}

    def publish(self, manifest: AgentManifest) -> AgentManifest:
        signed = sign_manifest(manifest, self._secret)
        key = (signed.agent_id, signed.agent_version)
        if key in self._versions:
            raise ValueError("Manifest versions are immutable; bump agent_version")
        self._versions[key] = signed
        return signed

    def get(self, agent_id: str, agent_version: str) -> AgentManifest | None:
        return self._versions.get((agent_id, agent_version))

    def list_for_tenant(self, tenant_id: str) -> list[AgentManifest]:
        return [m for m in self._versions.values() if m.tenant_id == tenant_id]

    def set_revocation(self, agent_id: str, agent_version: str, status: RevocationStatus) -> AgentManifest:
        # Revocation status updates are recorded as a new immutable version suffix in production;
        # Phase 2 allows status mutation only on the stored object for kill-switch demos,
        # while refusing permission field changes.
        current = self.get(agent_id, agent_version)
        if not current:
            raise KeyError("manifest_not_found")
        updated = current.model_copy(update={"revocation_status": status, "signature": None})
        signed = sign_manifest(updated, self._secret)
        self._versions[(agent_id, agent_version)] = signed
        return signed

    def verify(self, agent_id: str, agent_version: str) -> tuple[AgentManifest | None, list[str]]:
        manifest = self.get(agent_id, agent_version)
        if not manifest:
            return None, ["not_found"]
        ok, issues = verify_manifest(manifest, self._secret)
        return (manifest if ok else manifest), issues if not ok else []
