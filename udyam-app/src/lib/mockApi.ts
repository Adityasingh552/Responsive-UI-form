/**
 * Mock API functions for the Udyam Registration form.
 *
 * Each function simulates a ~1 s network delay and returns a
 * deterministic success response.  When the real backend is ready,
 * replace these with `fetch()` / `axios` calls pointing at the FastAPI
 * endpoints.
 */

// ── Helpers ──────────────────────────────────────────────────────────

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

// ── Types ────────────────────────────────────────────────────────────

export interface GenerateOtpResponse {
  success: boolean;
  sessionId: string;
  message: string;
}

export interface ValidateOtpResponse {
  success: boolean;
  verified: boolean;
  message: string;
}

export interface ValidatePanResponse {
  success: boolean;
  verified: boolean;
  panHolderName: string;
  dateOfBirth: string;
  message: string;
}

export interface PincodeResponse {
  success: boolean;
  city: string;
  state: string;
}

// ── Mock implementations ─────────────────────────────────────────────

/**
 * Simulate Aadhaar validation + OTP generation.
 *
 * In production this calls `POST /api/v1/aadhaar/validate`.
 */
export async function generateOtp(
  aadhaarNumber: string,
  entrepreneurName: string,
): Promise<GenerateOtpResponse> {
  await delay(1000);
  // Stub: always succeed
  console.log(
    `[mock] OTP generated for Aadhaar ${aadhaarNumber.slice(-4)} — entrepreneur: ${entrepreneurName}`
  );
  return {
    success: true,
    sessionId: crypto.randomUUID(),
    message: "OTP has been sent to your Aadhaar-linked mobile number",
  };
}

/**
 * Simulate OTP verification.
 *
 * In production this calls `POST /api/v1/aadhaar/verify-otp`.
 */
export async function validateOtp(
  sessionId: string,
  otp: string,
): Promise<ValidateOtpResponse> {
  await delay(1000);
  // Stub: any 6-digit OTP is accepted
  console.log(`[mock] OTP ${otp} verified for session ${sessionId}`);
  return {
    success: true,
    verified: true,
    message: "Aadhaar verified successfully",
  };
}

/**
 * Simulate PAN validation.
 *
 * In production this calls `POST /api/v1/pan/validate`.
 */
export async function validatePan(
  sessionId: string,
  panNumber: string,
  organisationType: string,
): Promise<ValidatePanResponse> {
  await delay(1000);
  console.log(
    `[mock] PAN ${panNumber} validated (org: ${organisationType}) for session ${sessionId}`
  );
  return {
    success: true,
    verified: true,
    panHolderName: "RAJESH KUMAR",
    dateOfBirth: "1990-05-15",
    message: "PAN verified successfully",
  };
}

/**
 * Fetch city/state from an Indian PIN code.
 *
 * This calls the real India Post API — no mock needed.
 */
export async function fetchPincode(pincode: string): Promise<PincodeResponse> {
  try {
    const res = await fetch(
      `https://api.postalpincode.in/pincode/${pincode}`
    );
    const data = await res.json();

    if (
      data &&
      data[0] &&
      data[0].Status === "Success" &&
      data[0].PostOffice?.length > 0
    ) {
      const po = data[0].PostOffice[0];
      return {
        success: true,
        city: po.District || po.Name,
        state: po.State,
      };
    }
    return { success: false, city: "", state: "" };
  } catch {
    return { success: false, city: "", state: "" };
  }
}
