"""Sandbox isolation invariants."""

LIVE_CONNECTORS_ENABLED = False
ALLOWED_LIVE_SYSTEMS: tuple[str, ...] = ()


def assert_no_live_connectors() -> None:
    if LIVE_CONNECTORS_ENABLED or ALLOWED_LIVE_SYSTEMS:
        raise RuntimeError("Live connectors must remain disabled in the sandbox")
