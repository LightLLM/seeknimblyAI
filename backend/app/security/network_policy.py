"""Default-deny network helpers for inference and ingestion.

The inference runtime must not browse arbitrarily. Ingestion uses a separate
allowlist and must revalidate redirects and resolved addresses.
"""

from __future__ import annotations

import ipaddress
from urllib.parse import urlparse

BLOCKED_NETWORKS = [
    ipaddress.ip_network("0.0.0.0/8"),
    ipaddress.ip_network("10.0.0.0/8"),
    ipaddress.ip_network("127.0.0.0/8"),
    ipaddress.ip_network("169.254.0.0/16"),
    ipaddress.ip_network("172.16.0.0/12"),
    ipaddress.ip_network("192.168.0.0/16"),
    ipaddress.ip_network("::1/128"),
    ipaddress.ip_network("fc00::/7"),
    ipaddress.ip_network("fe80::/10"),
]

# Cloud metadata endpoints
BLOCKED_HOSTS = {
    "metadata.google.internal",
    "169.254.169.254",
}


def is_blocked_ip(ip_str: str) -> bool:
    try:
        ip = ipaddress.ip_address(ip_str)
    except ValueError:
        # Not an IP literal — hostname allowlisting is handled separately.
        return False
    return any(ip in net for net in BLOCKED_NETWORKS)


def validate_public_url(url: str, allowlist_hosts: set[str] | None = None) -> None:
    parsed = urlparse(url)
    if parsed.scheme not in {"https"}:
        raise ValueError("Only HTTPS URLs are permitted")
    host = (parsed.hostname or "").lower()
    if not host or host in BLOCKED_HOSTS:
        raise ValueError("Blocked host")
    if allowlist_hosts is not None and host not in allowlist_hosts:
        # Also allow exact suffix match for known gov domains when configured.
        if not any(host == h or host.endswith("." + h) for h in allowlist_hosts):
            raise ValueError(f"Host not in allowlist: {host}")
    # Hostname that looks like an IP must be checked.
    try:
        if is_blocked_ip(host):
            raise ValueError("Private or link-local destination blocked")
    except ValueError as exc:
        if "Private" in str(exc) or "blocked" in str(exc).lower():
            raise
