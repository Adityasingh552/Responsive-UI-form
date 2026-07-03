/**
 * Zod validation schemas for the Udyam Registration form.
 *
 * These are built to match the field definitions in `formSchema.ts` and
 * are consumed by react-hook-form via `@hookform/resolvers/zod`.
 *
 * We expose separate schemas for each sub-phase of each step so
 * validation can be applied progressively (e.g. before OTP is shown
 * vs. after).
 */

import { z } from "zod";

// ──────────────────────────────────────────────────────────────────────
// Step 1 — Aadhaar + OTP
// ──────────────────────────────────────────────────────────────────────

/** Validates the Aadhaar fields *before* OTP is generated. */
export const step1PreOtpSchema = z.object({
  aadhaarNumber: z
    .string()
    .regex(/^\d{12}$/, "Aadhaar number must be exactly 12 digits"),
  entrepreneurName: z
    .string()
    .min(1, "Entrepreneur name is required")
    .max(100, "Name must be 100 characters or fewer"),
  aadhaarConsent: z.literal(true, {
    errorMap: () => ({
      message: "You must provide consent to proceed",
    }),
  }),
});

/** Full Step 1 schema — includes OTP field (used after OTP is sent). */
export const step1Schema = step1PreOtpSchema.extend({
  otp: z.string().regex(/^\d{6}$/, "OTP must be exactly 6 digits"),
});

/** Inferred TypeScript types for form state. */
export type Step1PreOtpData = z.infer<typeof step1PreOtpSchema>;
export type Step1Data = z.infer<typeof step1Schema>;

// ──────────────────────────────────────────────────────────────────────
// Step 2 — PAN Validation
// ──────────────────────────────────────────────────────────────────────

/** Validates only the pre-validation PAN fields (before "Validate PAN"). */
export const step2PreValidationSchema = z.object({
  organisationType: z
    .string()
    .min(1, "Please select an organisation type"),
  panNumber: z
    .string()
    .regex(
      /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/,
      "PAN must match format: 5 letters, 4 digits, 1 letter (e.g. ABCDE1234F)"
    ),
});

/** Full Step 2 schema — includes post-validation fields. */
export const step2Schema = step2PreValidationSchema.extend({
  panHolderName: z
    .string()
    .min(1, "Name as per PAN is required")
    .max(200, "Name must be 200 characters or fewer"),
  dateOfBirth: z.string().min(1, "Date of Birth / Incorporation is required"),
  panConsent: z.literal(true, {
    errorMap: () => ({
      message: "You must provide consent to proceed",
    }),
  }),
  // Bonus PIN code fields — optional
  pincode: z
    .string()
    .regex(/^\d{6}$/, "PIN code must be exactly 6 digits")
    .optional()
    .or(z.literal("")),
  city: z.string().optional(),
  state: z.string().optional(),
});

/** Inferred TypeScript types for form state. */
export type Step2PreValidationData = z.infer<typeof step2PreValidationSchema>;
export type Step2Data = z.infer<typeof step2Schema>;
