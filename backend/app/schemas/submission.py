"""Pydantic v2 request/response models for submission + pincode endpoints."""

from datetime import date, datetime

from pydantic import BaseModel


class SubmitRequest(BaseModel):
    """POST /api/v1/submit"""
    session_id: str


class SubmissionResponse(BaseModel):
    """GET /api/v1/submissions/{id} and POST /api/v1/submit response."""

    id: str
    aadhaar_masked: str
    entrepreneur_name: str
    aadhaar_verified: bool
    pan_number: str | None = None
    pan_holder_name: str | None = None
    date_of_birth: date | None = None
    organisation_type: str | None = None
    pan_verified: bool
    pincode: str | None = None
    city: str | None = None
    state: str | None = None
    status: str
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class PincodeResponse(BaseModel):
    """GET /api/v1/pincode/{pincode}"""
    pincode: str
    city: str
    state: str
