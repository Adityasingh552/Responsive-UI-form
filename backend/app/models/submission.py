"""
SQLAlchemy models for the Udyam Registration backend.

Tables
------
- udyam_submissions : stores all registration data across both steps.
- otp_sessions      : tracks OTP generation, hashing, expiry, and
                      verification attempts.

Security notes
--------------
* Aadhaar numbers are **never** stored in plaintext. We persist only a
  SHA-256 hash (`aadhaar_hash`) and a masked display string
  (`aadhaar_masked`, e.g. "XXXXXXXX1234").
* OTP codes are likewise hashed before storage (`otp_hash`).
"""

import enum
import uuid
from datetime import datetime, timezone

from sqlalchemy import (
    Boolean,
    Date,
    DateTime,
    Enum,
    ForeignKey,
    Integer,
    String,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


# ── Enums ─────────────────────────────────────────────────────────────

class OrganisationType(str, enum.Enum):
    """Legal structure of the enterprise."""
    proprietorship = "proprietorship"
    partnership = "partnership"
    huf = "huf"
    private_limited = "private_limited"
    public_limited = "public_limited"
    llp = "llp"
    cooperative = "cooperative"
    trust = "trust"
    society = "society"
    section_8 = "section_8"
    other = "other"


class SubmissionStatus(str, enum.Enum):
    """Tracks how far the applicant has progressed."""
    draft = "draft"
    step1_complete = "step1_complete"
    step2_complete = "step2_complete"
    submitted = "submitted"


# ── Helper ────────────────────────────────────────────────────────────

def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


# ── Models ────────────────────────────────────────────────────────────

class UdyamSubmission(Base):
    """Primary registration record — one row per applicant session."""

    __tablename__ = "udyam_submissions"

    id: Mapped[str] = mapped_column(
        String(36), primary_key=True, default=lambda: str(uuid.uuid4())
    )

    # Aadhaar (PII-safe storage)
    aadhaar_hash: Mapped[str] = mapped_column(String(128), nullable=False)
    aadhaar_masked: Mapped[str] = mapped_column(String(16), nullable=False)
    entrepreneur_name: Mapped[str] = mapped_column(String(200), nullable=False)
    aadhaar_verified: Mapped[bool] = mapped_column(Boolean, default=False)

    # PAN
    pan_number: Mapped[str | None] = mapped_column(String(10), nullable=True)
    pan_holder_name: Mapped[str | None] = mapped_column(String(200), nullable=True)
    date_of_birth: Mapped[datetime | None] = mapped_column(Date, nullable=True)
    organisation_type: Mapped[OrganisationType | None] = mapped_column(
        Enum(OrganisationType), nullable=True
    )
    pan_verified: Mapped[bool] = mapped_column(Boolean, default=False)

    # Bonus: address auto-fill via PIN code
    pincode: Mapped[str | None] = mapped_column(String(6), nullable=True)
    city: Mapped[str | None] = mapped_column(String(100), nullable=True)
    state: Mapped[str | None] = mapped_column(String(100), nullable=True)

    # Status & timestamps
    status: Mapped[SubmissionStatus] = mapped_column(
        Enum(SubmissionStatus), default=SubmissionStatus.draft
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=_utcnow
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=_utcnow, onupdate=_utcnow
    )

    # Relationships
    otp_sessions: Mapped[list["OtpSession"]] = relationship(
        back_populates="submission", cascade="all, delete-orphan"
    )


class OtpSession(Base):
    """Tracks a single OTP issuance for an Aadhaar validation attempt."""

    __tablename__ = "otp_sessions"

    id: Mapped[str] = mapped_column(
        String(36), primary_key=True, default=lambda: str(uuid.uuid4())
    )
    submission_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("udyam_submissions.id"), nullable=False
    )
    otp_hash: Mapped[str] = mapped_column(String(128), nullable=False)
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    attempts: Mapped[int] = mapped_column(Integer, default=0)
    verified: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=_utcnow
    )

    # Relationships
    submission: Mapped["UdyamSubmission"] = relationship(back_populates="otp_sessions")
