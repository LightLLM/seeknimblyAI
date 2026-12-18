import pytest

from app.security.network_policy import is_blocked_ip, validate_public_url


def test_blocks_private_and_metadata():
    assert is_blocked_ip("127.0.0.1")
    assert is_blocked_ip("10.0.0.5")
    assert is_blocked_ip("169.254.169.254")
    assert is_blocked_ip("192.168.1.1")


def test_https_allowlist():
    validate_public_url("https://www.bclaws.gov.bc.ca/", {"www.bclaws.gov.bc.ca", "bclaws.gov.bc.ca"})
    with pytest.raises(ValueError):
        validate_public_url("http://www.bclaws.gov.bc.ca/", {"www.bclaws.gov.bc.ca"})
    with pytest.raises(ValueError):
        validate_public_url("https://evil.example/", {"www.bclaws.gov.bc.ca"})
