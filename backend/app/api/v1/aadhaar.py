"""
Aadhaar + OTP API endpoints.

POST /api/v1/aadhaar/validate    → validate Aadhaar, generate OTP
POST /api/v1/aadhaar/verify-otp  → verify the 6-digit OTP
"""

import logging

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.database import get_db
from app.models.submission import OtpSession, SubmissionStatus, UdyamSubmission
from app.schemas.aadhaar import (
    AadhaarValidateRequest,
    AadhaarValidateResponse,
    OtpVerifyRequest,
    OtpVerifyResponse,
)
from app.services.otp_service import create_otp_session, generate_otp, verify_otp
from app.services.validation import hash_sensitive, mask_aadhaar

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/aadhaar", tags=["Aadhaar"])


# ── POST /api/v1/aadhaar/validate ─────────────────────────────────────

@router.post("/validate", response_model=AadhaarValidateResponse)
async def validate_aadhaar(
    body: AadhaarValidateRequest,
    db: AsyncSession = Depends(get_db),
) -> AadhaarValidateResponse:
    """
    Validate the Aadhaar number format and consent, then create a draft
    submission and generate a mock OTP.
    """
    # 1. Create a draft submission (Aadhaar stored hashed + masked)
    submission = UdyamSubmission(
        aadhaar_hash=hash_sensitive(body.aadhaar_number),
        aadhaar_masked=mask_aadhaar(body.aadhaar_number),
        entrepreneur_name=body.entrepreneur_name,
        status=SubmissionStatus.draft,
    )
    db.add(submission)
    await db.flush()  # get generated id

    # 2. Generate & store OTP
    otp_plaintext = generate_otp()
    otp_session = await create_otp_session(db, submission.id, otp_plaintext)

    logger.info(
        "OTP generated for submission %s (Aadhaar: %s)",
        submission.id,
        submission.aadhaar_masked,
    )

    # 3. Return session_id (= otp_session.id) + optional plaintext OTP in dev mode
    return AadhaarValidateResponse(
        session_id=otp_session.id,
        message="OTP has been sent to your Aadhaar-linked mobile number",
        otp=otp_plaintext if settings.DEV_MODE else None,
    )


# ── POST /api/v1/aadhaar/verify-otp ──────────────────────────────────

@router.post("/verify-otp", response_model=OtpVerifyResponse)
async def verify_otp_endpoint(
    body: OtpVerifyRequest,
    db: AsyncSession = Depends(get_db),
) -> OtpVerifyResponse:
    """Verify the OTP code against the stored hash."""
    # 1. Look up OTP session
    result = await db.execute(
        select(OtpSession).where(OtpSession.id == body.session_id)
    )
    otp_session = result.scalar_one_or_none()

    if otp_session is None:
        raise HTTPException(status_code=404, detail="Invalid session ID")

    # 2. Verify OTP (handles expiry, max attempts, hash comparison)
    success, message = await verify_otp(db, body.session_id, body.otp)

    if not success:
        raise HTTPException(status_code=400, detail=message)

    # 3. Mark submission as Aadhaar-verified
    sub_result = await db.execute(
        select(UdyamSubmission).where(
            UdyamSubmission.id == otp_session.submission_id
        )
    )
    submission = sub_result.scalar_one()
    submission.aadhaar_verified = True
    submission.status = SubmissionStatus.step1_complete

    logger.info("Aadhaar verified for submission %s", submission.id)

    return OtpVerifyResponse(verified=True, message=message)
