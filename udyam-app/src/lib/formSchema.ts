/**
 * Form-field schema definitions for the Udyam Registration form.
 *
 * Each step is described as an array of field descriptors.  The front-end
 * form component renders fields dynamically by iterating over these
 * descriptors — no per-field JSX is hard-coded.
 *
 * HOW TO SWAP FOR A REAL SCRAPED SCHEMA
 * 1. Scrape the live Udyam page and produce a JSON file that matches the
 *    FormFieldDefinition type exported here.
 * 2. Replace the step1Fields / step2Fields arrays with your scraped
 *    data (or import from a .json file).
 * 3. If new field types appear (e.g. "radio", "file"), add a
 *    corresponding renderer branch inside DynamicField.tsx.
 */

// ──────────────────────────────────────────────────────────────────────
// Types
// ──────────────────────────────────────────────────────────────────────

/** A single option inside a <select> dropdown. */
export interface SelectOption {
  value: string;
  label: string;
}

/**
 * Describes one form field.  The `DynamicField` component reads this
 * at render-time to decide what HTML element to produce and how to
 * validate it.
 */
export interface FormFieldDefinition {
  /** react-hook-form field name (dot-notation supported) */
  name: string;
  /** Human-readable label rendered above the input */
  label: string;
  /** Input control type */
  type: "text" | "select" | "checkbox" | "date" | "otp";
  /** Placeholder text (inputs only) */
  placeholder?: string;
  /**
   * Regex string used for client-side validation.
   * Compiled with `new RegExp(...)` at validation-time.
   */
  validation?: string;
  /** Is the field required? */
  required: boolean;
  /** Error message shown when validation fails */
  errorMessage?: string;
  /** Dropdown options (only for type === "select") */
  options?: SelectOption[];
  /** Maximum character length */
  maxLength?: number;
  /** Force input to uppercase on every keystroke */
  autoUppercase?: boolean;
  /**
   * If true the field is only rendered **after** the parent step's
   * "Validate" action succeeds (e.g. PAN post-validation fields).
   */
  visibleAfterValidation?: boolean;
  /** Long-form label text for checkboxes (rendered beside the box). */
  checkboxLabel?: string;
}

// ──────────────────────────────────────────────────────────────────────
// Step 1 — Aadhaar + OTP Validation
// ──────────────────────────────────────────────────────────────────────

export const step1Fields: FormFieldDefinition[] = [
  {
    name: "aadhaarNumber",
    label: "1. Aadhaar Number",
    type: "text",
    placeholder: "Enter 12-digit Aadhaar Number",
    validation: "^\\d{12}$",
    required: true,
    errorMessage: "Aadhaar number must be exactly 12 digits",
    maxLength: 12,
  },
  {
    name: "entrepreneurName",
    label: "2. Name of Entrepreneur",
    type: "text",
    placeholder: "Name as per Aadhaar",
    required: true,
    errorMessage: "Entrepreneur name is required",
    maxLength: 100,
  },
  {
    name: "aadhaarConsent",
    label: "Consent",
    type: "checkbox",
    required: true,
    errorMessage: "You must provide consent to proceed",
    checkboxLabel:
      "I, the holder of the above Aadhaar, hereby give my consent to Ministry of MSME, Government of India, for using my Aadhaar number as allotted by UIDAI for Udyam Registration. Ministry of MSME, Government of India, have informed me that my Aadhaar data will not be stored/shared.",
  },
  {
    name: "otp",
    label: "Enter OTP",
    type: "otp",
    placeholder: "6-digit OTP",
    validation: "^\\d{6}$",
    required: true,
    errorMessage: "OTP must be exactly 6 digits",
    maxLength: 6,
    visibleAfterValidation: true,
  },
];

// ──────────────────────────────────────────────────────────────────────
// Step 2 — PAN Validation
// ──────────────────────────────────────────────────────────────────────

export const step2Fields: FormFieldDefinition[] = [
  {
    name: "organisationType",
    label: "Type of Organisation",
    type: "select",
    required: true,
    errorMessage: "Please select an organisation type",
    options: [
      { value: "", label: "-- Select Organisation Type --" },
      { value: "proprietorship", label: "Proprietorship" },
      { value: "partnership", label: "Partnership" },
      { value: "huf", label: "Hindu Undivided Family (HUF)" },
      { value: "private_limited", label: "Private Limited Company" },
      { value: "public_limited", label: "Public Limited Company" },
      { value: "llp", label: "Limited Liability Partnership (LLP)" },
      { value: "cooperative", label: "Co-operative Society" },
      { value: "trust", label: "Trust" },
      { value: "society", label: "Society" },
      { value: "section_8", label: "Section 8 Company" },
      { value: "other", label: "Other" },
    ],
  },
  {
    name: "panNumber",
    label: "PAN Number",
    type: "text",
    placeholder: "Enter 10-character PAN (e.g. ABCDE1234F)",
    validation: "^[A-Z]{5}[0-9]{4}[A-Z]{1}$",
    required: true,
    errorMessage: "PAN must match format: 5 letters, 4 digits, 1 letter (e.g. ABCDE1234F)",
    maxLength: 10,
    autoUppercase: true,
  },
  // ── Post-validation fields (shown after "Validate PAN" succeeds) ──
  {
    name: "panHolderName",
    label: "Name as per PAN",
    type: "text",
    placeholder: "Auto-filled after PAN validation",
    required: true,
    errorMessage: "Name as per PAN is required",
    maxLength: 200,
    visibleAfterValidation: true,
  },
  {
    name: "dateOfBirth",
    label: "Date of Birth / Date of Incorporation",
    type: "date",
    required: true,
    errorMessage: "Date of Birth / Incorporation is required",
    visibleAfterValidation: true,
  },
  {
    name: "panConsent",
    label: "PAN Consent",
    type: "checkbox",
    required: true,
    errorMessage: "You must provide consent to proceed",
    checkboxLabel:
      "I hereby declare that the PAN details provided above are correct and I authorize the Ministry of MSME to verify the same for the purpose of Udyam Registration.",
    visibleAfterValidation: true,
  },
  // ── Bonus: PIN code auto-fetch fields ──
  {
    name: "pincode",
    label: "PIN Code",
    type: "text",
    placeholder: "Enter 6-digit PIN code",
    validation: "^\\d{6}$",
    required: false,
    errorMessage: "PIN code must be exactly 6 digits",
    maxLength: 6,
    visibleAfterValidation: true,
  },
  {
    name: "city",
    label: "City / District",
    type: "text",
    placeholder: "Auto-filled from PIN code",
    required: false,
    visibleAfterValidation: true,
  },
  {
    name: "state",
    label: "State",
    type: "text",
    placeholder: "Auto-filled from PIN code",
    required: false,
    visibleAfterValidation: true,
  },
];
