"""
Tests for PAN validation endpoint.
"""

import pytest
from httpx import AsyncClient


async def _create_verified_session(client: AsyncClient) -> str:
    """Helper: create an Aadhaar-verified session and return its session_id."""
    gen_resp = await client.post(
        "/api/v1/aadhaar/validate",
        json={
            "aadhaar_number": "123456789012",
            "entrepreneur_name": "Test User",
            "consent": True,
        },
    )
    gen_data = gen_resp.json()
    session_id = gen_data["session_id"]
    otp = gen_data["otp"]

    await client.post(
        "/api/v1/aadhaar/verify-otp",
        json={"session_id": session_id, "otp": otp},
    )
    return session_id


@pytest.mark.asyncio
async def test_valid_pan_passes(async_client: AsyncClient):
    """A valid PAN after Aadhaar verification should return 200."""
    session_id = await _create_verified_session(async_client)

    resp = await async_client.post(
        "/api/v1/pan/validate",
        json={
            "session_id": session_id,
            "pan_number": "ABCDE1234F",
            "organisation_type": "proprietorship",
            "pan_holder_name": "Rajesh Kumar",
            "date_of_birth": "1990-01-15",
        },
    )
    assert resp.status_code == 200
    assert resp.json()["verified"] is True


@pytest.mark.asyncio
async def test_invalid_pan_format_returns_422(async_client: AsyncClient):
    """A PAN with only 4 letters should fail."""
    session_id = await _create_verified_session(async_client)

    resp = await async_client.post(
        "/api/v1/pan/validate",
        json={
            "session_id": session_id,
            "pan_number": "ABCD1234F",  # only 4 letters instead of 5
            "organisation_type": "proprietorship",
            "pan_holder_name": "Test User",
            "date_of_birth": "1990-01-15",
        },
    )
    assert resp.status_code == 422


@pytest.mark.asyncio
async def test_pan_before_aadhaar_verified_returns_403(async_client: AsyncClient):
    """PAN validation should be blocked if Aadhaar is not verified."""
    # Create session but do NOT verify OTP
    gen_resp = await async_client.post(
        "/api/v1/aadhaar/validate",
        json={
            "aadhaar_number": "123456789012",
            "entrepreneur_name": "Test User",
            "consent": True,
        },
    )
    session_id = gen_resp.json()["session_id"]

    resp = await async_client.post(
        "/api/v1/pan/validate",
        json={
            "session_id": session_id,
            "pan_number": "ABCDE1234F",
            "organisation_type": "proprietorship",
            "pan_holder_name": "Test User",
            "date_of_birth": "1990-01-15",
        },
    )
    assert resp.status_code == 403
