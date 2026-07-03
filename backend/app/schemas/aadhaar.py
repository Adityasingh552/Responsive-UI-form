"""Pydantic v2 request/response models for Aadhaar + OTP endpoints."""

from pydantic import BaseModel, field_validator

from app.services.validation import validate_aadhaar, validate_otp


class AadhaarValidateRequest(BaseModel):
    """POST /api/v1/aadhaar/validate"""

    aadhaar_number: str
    entrepreneur_name: str
    consent: bool

    @field_validator("aadhaar_number")
    @classmethod
    def aadhaar_must_be_12_digits(cls, v: str) -> str:
        if not validate_aadhaar(v):
            raise ValueError("Aadhaar number must be exactly 12 numeric digits")
        return v

    @field_validator("entrepreneur_name")
    @classmethod
    def name_must_not_be_empty(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("Entrepreneur name is required")
        return v.strip()

    @field_validator("consent")
    @classmethod
    def consent_must_be_true(cls, v: bool) -> bool:
        if not v:
            raise ValueError("You must provide consent to proceed")
        return v


class AadhaarValidateResponse(BaseModel):
    """Successful response from Aadhaar validation."""
    session_id: str
    message: str
    otp: str | None = None  # only populated in DEV_MODE


class OtpVerifyRequest(BaseModel):
    """POST /api/v1/aadhaar/verify-otp"""

    session_id: str
    otp: str

    @field_validator("otp")
    @classmethod
    def otp_must_be_6_digits(cls, v: str) -> str:
        if not validate_otp(v):
            raise ValueError("OTP must be exactly 6 numeric digits")
        return v


class OtpVerifyResponse(BaseModel):
    """Successful response from OTP verification."""
    verified: bool
    message: str
