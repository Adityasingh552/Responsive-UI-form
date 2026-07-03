"""
Tests for Aadhaar validation + OTP verification endpoints.
"""

import pytest
from httpx import AsyncClient


# ── Aadhaar Validation Tests ─────────────────────────────────────────

@pytest.mark.asyncio
async def test_valid_aadhaar_returns_session_id(async_client: AsyncClient):
    """A valid 12-digit Aadhaar with consent should return 200 + session_id."""
    resp = await async_client.post(
        "/api/v1/aadhaar/validate",
        json={
            "aadhaar_number": "123456789012",
            "entrepreneur_name": "Rajesh Kumar",
            "consent": True,
        },
    )
    assert resp.status_code == 200
    data = resp.json()
    assert "session_id" in data
    assert data["message"]
    # DEV_MODE should include plaintext OTP
    assert "otp" in data


@pytest.mark.asyncio
async def test_short_aadhaar_returns_422(async_client: AsyncClient):
    """An 11-digit Aadhaar should fail validation."""
    resp = await async_client.post(
        "/api/v1/aadhaar/validate",
        json={
            "aadhaar_number": "12345678901",  # 11 digits
            "entrepreneur_name": "Test User",
            "consent": True,
        },
    )
    assert resp.status_code == 422


@pytest.mark.asyncio
async def test_aadhaar_with_letters_returns_422(async_client: AsyncClient):
    """Aadhaar with alphabetic characters should fail."""
    resp = await async_client.post(
        "/api/v1/aadhaar/validate",
        json={
            "aadhaar_number": "12345678ABCD",
            "entrepreneur_name": "Test User",
            "consent": True,
        },
    )
    assert resp.status_code == 422


@pytest.mark.asyncio
async def test_missing_consent_returns_422(async_client: AsyncClient):
    """consent=false should be rejected."""
    resp = await async_client.post(
        "/api/v1/aadhaar/validate",
        json={
            "aadhaar_number": "123456789012",
            "entrepreneur_name": "Test User",
            "consent": False,
        },
    )
    assert resp.status_code == 422


# ── OTP Verification Tests ───────────────────────────────────────────

@pytest.mark.asyncio
async def test_otp_verify_success(async_client: AsyncClient):
    """Full flow: validate Aadhaar → generate OTP → verify OTP."""
    # Step 1: Generate OTP
    gen_resp = await async_client.post(
        "/api/v1/aadhaar/validate",
        json={
            "aadhaar_number": "123456789012",
            "entrepreneur_name": "Test User",
            "consent": True,
        },
    )
    assert gen_resp.status_code == 200
    gen_data = gen_resp.json()
    session_id = gen_data["session_id"]
    otp = gen_data["otp"]  # available in DEV_MODE

    # Step 2: Verify OTP
    verify_resp = await async_client.post(
        "/api/v1/aadhaar/verify-otp",
        json={"session_id": session_id, "otp": otp},
    )
    assert verify_resp.status_code == 200
    assert verify_resp.json()["verified"] is True


@pytest.mark.asyncio
async def test_wrong_otp_returns_400(async_client: AsyncClient):
    """A wrong OTP should return 400."""
    gen_resp = await async_client.post(
        "/api/v1/aadhaar/validate",
        json={
            "aadhaar_number": "123456789012",
            "entrepreneur_name": "Test User",
            "consent": True,
        },
    )
    session_id = gen_resp.json()["session_id"]

    verify_resp = await async_client.post(
        "/api/v1/aadhaar/verify-otp",
        json={"session_id": session_id, "otp": "000000"},
    )
    assert verify_resp.status_code == 400


@pytest.mark.asyncio
async def test_invalid_session_returns_404(async_client: AsyncClient):
    """A nonexistent session_id should return 404."""
    resp = await async_client.post(
        "/api/v1/aadhaar/verify-otp",
        json={"session_id": "nonexistent-id", "otp": "123456"},
    )
    assert resp.status_code == 404
