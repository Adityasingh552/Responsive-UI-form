"""
Submission + PIN code proxy API endpoints.

POST  /api/v1/submit              → finalize registration
GET   /api/v1/submissions/{id}    → retrieve a submission
GET   /api/v1/pincode/{pincode}   → proxy India Post PIN code API
"""

import logging

import httpx
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.models.submission import OtpSession, SubmissionStatus, UdyamSubmission
from app.schemas.submission import (
    PincodeResponse,
    SubmissionResponse,
    SubmitRequest,
)
from app.services.validation import validate_pincode

logger = logging.getLogger(__name__)

router = APIRouter(tags=["Submissions"])


# ── POST /api/v1/submit ──────────────────────────────────────────────

@router.post("/submit", response_model=SubmissionResponse)
async def submit_registration(
    body: SubmitRequest,
    db: AsyncSession = Depends(get_db),
) -> SubmissionResponse:
    """
    Finalize a registration.

    Both ``aadhaar_verified`` and ``pan_verified`` must be ``True``
    before submission is allowed.
    """
    # Look up OTP session → submission
    otp_result = await db.execute(
        select(OtpSession).where(OtpSession.id == body.session_id)
    )
    otp_session = otp_result.scalar_one_or_none()
    if otp_session is None:
        raise HTTPException(status_code=404, detail="Invalid session ID")

    sub_result = await db.execute(
        select(UdyamSubmission).where(
            UdyamSubmission.id == otp_session.submission_id
        )
    )
    submission = sub_result.scalar_one_or_none()
    if submission is None:
        raise HTTPException(status_code=404, detail="Submission not found")

    # Enforce both steps completed
    if not submission.aadhaar_verified:
        raise HTTPException(
            status_code=400,
            detail="Aadhaar verification must be completed before submission",
        )
    if not submission.pan_verified:
        raise HTTPException(
            status_code=400,
            detail="PAN verification must be completed before submission",
        )

    # Finalize
    submission.status = SubmissionStatus.submitted
    await db.flush()

    logger.info("Submission %s finalized", submission.id)

    return SubmissionResponse.model_validate(submission)


# ── GET /api/v1/submissions/{id} ─────────────────────────────────────

@router.get("/submissions/{submission_id}", response_model=SubmissionResponse)
async def get_submission(
    submission_id: str,
    db: AsyncSession = Depends(get_db),
) -> SubmissionResponse:
    """Retrieve a submission by ID (for verification / testing)."""
    result = await db.execute(
        select(UdyamSubmission).where(UdyamSubmission.id == submission_id)
    )
    submission = result.scalar_one_or_none()
    if submission is None:
        raise HTTPException(status_code=404, detail="Submission not found")

    return SubmissionResponse.model_validate(submission)


# ── GET /api/v1/pincode/{pincode} ────────────────────────────────────

@router.get("/pincode/{pincode}", response_model=PincodeResponse)
async def get_pincode_info(pincode: str) -> PincodeResponse:
    """
    Proxy the India Post PIN code API and return city + state.

    Validates the PIN format before making the external request.
    """
    if not validate_pincode(pincode):
        raise HTTPException(
            status_code=400, detail="PIN code must be exactly 6 digits"
        )

    async with httpx.AsyncClient(timeout=10.0) as client:
        try:
            resp = await client.get(
                f"https://api.postalpincode.in/pincode/{pincode}"
            )
            resp.raise_for_status()
            data = resp.json()
        except (httpx.HTTPError, ValueError) as exc:
            logger.warning("India Post API error for PIN %s: %s", pincode, exc)
            raise HTTPException(
                status_code=502, detail="PIN code lookup service unavailable"
            ) from exc

    if (
        not data
        or data[0].get("Status") != "Success"
        or not data[0].get("PostOffice")
    ):
        raise HTTPException(status_code=404, detail="Invalid PIN code")

    po = data[0]["PostOffice"][0]
    return PincodeResponse(
        pincode=pincode,
        city=po.get("District", po.get("Name", "")),
        state=po.get("State", ""),
    )
