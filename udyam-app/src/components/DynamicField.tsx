"use client";

/**
 * DynamicField — schema-driven form field renderer.
 *
 * Given a `FormFieldDefinition` from `formSchema.ts`, this component
 * renders the correct HTML input element and wires it into
 * react-hook-form.  No per-field JSX is hard-coded elsewhere.
 *
 * Supported types:
 *  • "text"     → <input type="text">
 *  • "select"   → <select> with <option> children
 *  • "checkbox" → styled <input type="checkbox"> with label
 *  • "date"     → <input type="date">
 *  • "otp"      → handled separately via OtpInput component
 */

import type { FormFieldDefinition } from "@/lib/formSchema";
import type {
  UseFormRegister,
  FieldErrors,
  FieldValues,
  Path,
} from "react-hook-form";

interface DynamicFieldProps<T extends FieldValues> {
  /** Field definition from the schema */
  field: FormFieldDefinition;
  /** react-hook-form register function */
  register: UseFormRegister<T>;
  /** Form errors from react-hook-form */
  errors: FieldErrors<T>;
  /** Whether the field is read-only (e.g. auto-filled values) */
  readOnly?: boolean;
}

export default function DynamicField<T extends FieldValues>({
  field,
  register,
  errors,
  readOnly = false,
}: DynamicFieldProps<T>) {
  const fieldName = field.name as Path<T>;
  const error = errors[field.name];
  const errorMessage = error?.message as string | undefined;
  const hasError = !!error;

  // Base input styles
  const inputClasses = `
    w-full px-4 py-3 rounded-lg border text-base
    transition-all duration-200
    focus:outline-none focus:ring-2
    ${readOnly ? "bg-gray-50 text-gray-600 cursor-not-allowed" : "bg-white"}
    ${
      hasError
        ? "border-red-400 focus:ring-red-300 focus:border-red-500"
        : "border-gray-300 focus:ring-[#5c88f2] focus:border-[#5c88f2]"
    }
  `;

  // ── Checkbox ─────────────────────────────────────────────────────
  if (field.type === "checkbox") {
    return (
      <div className="py-2">
        <label className="flex items-start gap-3 cursor-pointer group">
          <input
            type="checkbox"
            {...register(fieldName)}
            className="
              mt-1 w-5 h-5 rounded border-gray-300
              text-[#2a5f9f] focus:ring-[#5c88f2]
              cursor-pointer flex-shrink-0
              transition-colors duration-200
            "
          />
          <span className="text-sm text-gray-700 leading-relaxed group-hover:text-gray-900 transition-colors">
            {field.checkboxLabel || field.label}
          </span>
        </label>
        {hasError && (
          <p className="text-sm text-red-600 mt-1 ml-8 animate-fadeIn">
            {errorMessage}
          </p>
        )}
      </div>
    );
  }

  // ── Select ───────────────────────────────────────────────────────
  if (field.type === "select") {
    return (
      <div className="space-y-1.5">
        <label
          htmlFor={field.name}
          className="block text-sm font-semibold text-gray-700"
        >
          {field.label}
          {field.required && <span className="text-red-500 ml-1">*</span>}
        </label>
        <select
          id={field.name}
          {...register(fieldName)}
          disabled={readOnly}
          className={inputClasses}
        >
          {field.options?.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        {hasError && (
          <p className="text-sm text-red-600 mt-1 animate-fadeIn">
            {errorMessage}
          </p>
        )}
      </div>
    );
  }

  // ── Date ─────────────────────────────────────────────────────────
  if (field.type === "date") {
    return (
      <div className="space-y-1.5">
        <label
          htmlFor={field.name}
          className="block text-sm font-semibold text-gray-700"
        >
          {field.label}
          {field.required && <span className="text-red-500 ml-1">*</span>}
        </label>
        <input
          type="date"
          id={field.name}
          {...register(fieldName)}
          readOnly={readOnly}
          max={new Date().toISOString().split("T")[0]}
          className={inputClasses}
        />
        {hasError && (
          <p className="text-sm text-red-600 mt-1 animate-fadeIn">
            {errorMessage}
          </p>
        )}
      </div>
    );
  }

  // ── Text (default) ───────────────────────────────────────────────
  return (
    <div className="space-y-1.5">
      <label
        htmlFor={field.name}
        className="block text-sm font-semibold text-gray-700"
      >
        {field.label}
        {field.required && <span className="text-red-500 ml-1">*</span>}
      </label>
      <input
        type="text"
        id={field.name}
        {...register(fieldName, {
          onChange: field.autoUppercase
            ? (e) => {
                e.target.value = e.target.value.toUpperCase();
              }
            : undefined,
        })}
        placeholder={field.placeholder}
        maxLength={field.maxLength}
        readOnly={readOnly}
        inputMode={field.validation?.includes("\\d") ? "numeric" : "text"}
        className={inputClasses}
        onKeyDown={
          // For pure numeric fields (like Aadhaar), block non-digit keys
          field.validation === "^\\d{12}$" || field.validation === "^\\d{6}$"
            ? (e) => {
                if (
                  !/^\d$/.test(e.key) &&
                  ![
                    "Backspace",
                    "Tab",
                    "ArrowLeft",
                    "ArrowRight",
                    "Delete",
                  ].includes(e.key) &&
                  !(e.ctrlKey || e.metaKey)
                ) {
                  e.preventDefault();
                }
              }
            : undefined
        }
      />
      {hasError && (
        <p className="text-sm text-red-600 mt-1 animate-fadeIn">
          {errorMessage}
        </p>
      )}
    </div>
  );
}
