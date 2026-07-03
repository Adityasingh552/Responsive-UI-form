"""Pydantic v2 request/response models for PAN validation endpoint."""

from datetime import date

from pydantic import BaseModel, field_validator

from app.models.submission import OrganisationType
from app.services.validation import validate_pan as _validate_pan


class PanValidateRequest(BaseModel):
    """POST /api/v1/pan/validate"""

    session_id: str
    pan_number: str
    organisation_type: OrganisationType
    pan_holder_name: str
    date_of_birth: date

    @field_validator("pan_number")
    @classmethod
    def pan_format(cls, v: str) -> str:
        """Validate and uppercase the PAN number."""
        return _validate_pan(v)  # raises ValueError on bad format

    @field_validator("pan_holder_name")
    @classmethod
    def name_not_empty(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("PAN holder name is required")
        return v.strip()

    @field_validator("date_of_birth")
    @classmethod
    def dob_not_future(cls, v: date) -> date:
        if v > date.today():
            raise ValueError("Date of Birth / Incorporation cannot be in the future")
        return v


class PanValidateResponse(BaseModel):
    """Successful response from PAN validation."""
    verified: bool
    message: str
