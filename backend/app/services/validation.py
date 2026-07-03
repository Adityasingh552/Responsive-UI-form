"""
Centralized validation helpers for the Udyam Registration backend.

Every regex / business-rule check lives here so the API endpoints stay
thin and the logic is easy to unit-test.
"""

import hashlib
import re
from datetime import date, timedelta


# ── Compiled regex patterns ───────────────────────────────────────────

_AADHAAR_RE = re.compile(r"^\d{12}$")
_OTP_RE = re.compile(r"^\d{6}$")
_PAN_RE = re.compile(r"^[A-Za-z]{5}[0-9]{4}[A-Za-z]$")
_PINCODE_RE = re.compile(r"^\d{6}$")

# Organisation types where the applicant is a natural person (must be 18+)
_INDIVIDUAL_ORG_TYPES = {"proprietorship", "huf"}


# ── Public helpers ────────────────────────────────────────────────────

def validate_aadhaar(number: str) -> bool:
    """Return True if *number* is exactly 12 numeric digits."""
    return bool(_AADHAAR_RE.match(number))


def validate_otp(otp: str) -> bool:
    """Return True if *otp* is exactly 6 numeric digits."""
    return bool(_OTP_RE.match(otp))


def validate_pan(pan: str) -> str:
    """
    Validate a PAN string and return its uppercased form.

    Raises ``ValueError`` if the format is invalid.
    """
    if not _PAN_RE.match(pan):
        raise ValueError(
            "PAN must match format: 5 letters, 4 digits, 1 letter (e.g. ABCDE1234F)"
        )
    return pan.upper()


def validate_pincode(pincode: str) -> bool:
    """Return True if *pincode* is exactly 6 numeric digits."""
    return bool(_PINCODE_RE.match(pincode))


def validate_dob(dob: date, org_type: str) -> bool:
    """
    Validate date-of-birth / date-of-incorporation.

    Rules
    -----
    * Must not be in the future.
    * For individual organisation types (proprietorship, HUF) the person
      must be at least 18 years old.
    """
    today = date.today()
    if dob > today:
        return False

    if org_type in _INDIVIDUAL_ORG_TYPES:
        # 18 years = 6570 days (approximate, ignoring leap seconds)
        min_dob = today - timedelta(days=18 * 365)
        if dob > min_dob:
            return False

    return True


def mask_aadhaar(number: str) -> str:
    """
    Mask an Aadhaar number for safe display / storage.

    ``"123456781234"`` → ``"XXXXXXXX1234"``
    """
    if len(number) < 4:
        return "X" * len(number)
    return "X" * (len(number) - 4) + number[-4:]


def hash_sensitive(value: str) -> str:
    """Return the SHA-256 hex-digest of *value* (used for Aadhaar & OTP)."""
    return hashlib.sha256(value.encode("utf-8")).hexdigest()
