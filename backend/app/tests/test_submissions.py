"""
Tests for the final submission endpoint and the full happy path.
"""

import pytest
from httpx import AsyncClient


async def _complete_both_steps(client: AsyncClient) -> str:
    """Helper: run Aadhaar + OTP + PAN and return the session_id."""
    # Step 1: Aadhaar + OTP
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

    # Step 2: PAN
    await client.post(
        "/api/v1/pan/validate",
        json={
            "session_id": session_id,
            "pan_number": "ABCDE1234F",
            "organisation_type": "proprietorship",
            "pan_holder_name": "Rajesh Kumar",
            "date_of_birth": "1990-01-15",
        },
    )
    return session_id


@pytest.mark.asyncio
async def test_full_happy_path(async_client: AsyncClient):
    """Full flow: Aadhaar → OTP → PAN → submit → status=submitted."""
    session_id = await _complete_both_steps(async_client)

    resp = await async_client.post(
        "/api/v1/submit",
        json={"session_id": session_id},
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["status"] == "submitted"
    assert data["aadhaar_verified"] is True
    assert data["pan_verified"] is True
    # Aadhaar should be masked
    assert data["aadhaar_masked"].startswith("XXXXXXXX")


@pytest.mark.asyncio
async def test_submit_without_pan_returns_400(async_client: AsyncClient):
    """Submit should fail if PAN step is incomplete."""
    # Only complete Aadhaar step
    gen_resp = await async_client.post(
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

    await async_client.post(
        "/api/v1/aadhaar/verify-otp",
        json={"session_id": session_id, "otp": otp},
    )

    # Try to submit without PAN
    resp = await async_client.post(
        "/api/v1/submit",
        json={"session_id": session_id},
    )
    assert resp.status_code == 400


@pytest.mark.asyncio
async def test_submit_without_aadhaar_returns_400(async_client: AsyncClient):
    """Submit should fail if Aadhaar step is incomplete."""
    gen_resp = await async_client.post(
        "/api/v1/aadhaar/validate",
        json={
            "aadhaar_number": "123456789012",
            "entrepreneur_name": "Test User",
            "consent": True,
        },
    )
    session_id = gen_resp.json()["session_id"]

    # Try to submit without OTP verification
    resp = await async_client.post(
        "/api/v1/submit",
        json={"session_id": session_id},
    )
    assert resp.status_code == 400


@pytest.mark.asyncio
async def test_get_submission_returns_masked_aadhaar(async_client: AsyncClient):
    """GET /submissions/{id} should return a masked Aadhaar number."""
    session_id = await _complete_both_steps(async_client)

    # Submit first
    submit_resp = await async_client.post(
        "/api/v1/submit",
        json={"session_id": session_id},
    )
    submission_id = submit_resp.json()["id"]

    # Retrieve
    get_resp = await async_client.get(f"/api/v1/submissions/{submission_id}")
    assert get_resp.status_code == 200
    data = get_resp.json()
    assert data["aadhaar_masked"] == "XXXXXXXX9012"
    assert "aadhaar_hash" not in data  # hash should NOT be in the response
