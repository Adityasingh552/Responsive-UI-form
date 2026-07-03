"""
PAN validation API endpoint.

POST /api/v1/pan/validate → validate PAN, update submission record
"""

import logging

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.models.submission import OtpSession, SubmissionStatus, UdyamSubmission
from app.schemas.pan import PanValidateRequest, PanValidateResponse
from app.services.validation import validate_dob

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/pan", tags=["PAN"])


@router.post("/validate", response_model=PanValidateResponse)
async def validate_pan(
    body: PanValidateRequest,
    db: AsyncSession = Depends(get_db),
) -> PanValidateResponse:
    """
    Validate the PAN number, organisation type, and DOB.

    **Pre-condition**: Aadhaar must already be verified on this session
    (i.e. ``aadhaar_verified = True``).  Returns 403 if not.
    """
    # 1. Look up the OTP session → parent submission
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

    # 2. Ensure Aadhaar step is complete
    if not submission.aadhaar_verified:
        raise HTTPException(
            status_code=403,
            detail="Aadhaar verification must be completed before PAN validation",
        )

    # 3. Validate DOB against business rules
    if not validate_dob(body.date_of_birth, body.organisation_type.value):
        raise HTTPException(
            status_code=400,
            detail="Invalid date of birth: must be a past date; person must be 18+ for individual organisation types",
        )

    # 4. Update submission with PAN data
    submission.pan_number = body.pan_number  # already uppercased by Pydantic validator
    submission.pan_holder_name = body.pan_holder_name
    submission.date_of_birth = body.date_of_birth
    submission.organisation_type = body.organisation_type
    submission.pan_verified = True
    submission.status = SubmissionStatus.step2_complete

    logger.info(
        "PAN verified for submission %s (PAN: %s)",
        submission.id,
        body.pan_number,
    )

    return PanValidateResponse(verified=True, message="PAN verified successfully")
