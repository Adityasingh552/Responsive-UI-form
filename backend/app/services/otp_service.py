"""
Mock OTP service.

In production you would call the UIDAI API; here we simply generate a
random 6-digit code, hash it, and persist it in the ``otp_sessions``
table with an expiry timestamp.
"""

import random
import string
from datetime import datetime, timedelta, timezone

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.models.submission import OtpSession
from app.services.validation import hash_sensitive


def generate_otp() -> str:
    """Generate a random 6-digit numeric OTP string."""
    return "".join(random.choices(string.digits, k=6))


async def create_otp_session(
    db: AsyncSession,
    submission_id: str,
    otp: str,
) -> OtpSession:
    """
    Hash the OTP and persist a new :class:`OtpSession`.

    Parameters
    ----------
    db : AsyncSession
        Active database session.
    submission_id : str
        UUID of the parent :class:`UdyamSubmission`.
    otp : str
        The plaintext 6-digit OTP (hashed before storage).

    Returns
    -------
    OtpSession
        The newly created session row (with ``id`` set).
    """
    session = OtpSession(
        submission_id=submission_id,
        otp_hash=hash_sensitive(otp),
        expires_at=datetime.now(timezone.utc) + timedelta(seconds=settings.OTP_EXPIRY_SECONDS),
    )
    db.add(session)
    await db.flush()
    return session


async def verify_otp(
    db: AsyncSession,
    session_id: str,
    otp: str,
) -> tuple[bool, str]:
    """
    Verify an OTP against the stored hash.

    Returns
    -------
    (success, message) tuple.

    Business rules
    ──────────────
    * The session must exist.
    * The session must not already be verified.
    * Max 3 attempts allowed.
    * The OTP must not have expired.
    * The hash must match.
    """
    result = await db.execute(
        select(OtpSession).where(OtpSession.id == session_id)
    )
    otp_session = result.scalar_one_or_none()

    if otp_session is None:
        return False, "Invalid session ID"

    if otp_session.verified:
        return False, "OTP already verified"

    if otp_session.attempts >= 3:
        return False, "Maximum verification attempts exceeded"

    if datetime.now(timezone.utc) > otp_session.expires_at:
        return False, "OTP has expired. Please request a new one"

    # Increment attempt count regardless of match
    otp_session.attempts += 1

    if hash_sensitive(otp) != otp_session.otp_hash:
        await db.flush()
        return False, "Invalid OTP. Please try again"

    # Success
    otp_session.verified = True
    await db.flush()
    return True, "OTP verified successfully"
