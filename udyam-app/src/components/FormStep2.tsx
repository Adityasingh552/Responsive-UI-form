"use client";

/**
 * FormStep2 — PAN validation step.
 *
 * Flow:
 *  1. User selects Organisation Type + enters PAN (auto-uppercased).
 *  2. Clicks "Validate PAN" → mock API call.
 *  3. Post-validation fields appear (Name as per PAN, DOB, consent).
 *  4. Bonus: PIN code auto-fetches city/state from India Post API.
 *  5. User fills remaining fields + consent → "Submit" → done.
 *
 * Fields are rendered via `DynamicField` by mapping over `step2Fields`
 * from the JSON schema.
 */

import { useState, useCallback, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { motion } from "framer-motion";
import toast from "react-hot-toast";

import { step2Fields } from "@/lib/formSchema";
import {
  step2Schema,
  type Step2Data,
} from "@/lib/validation";
import { validatePan, fetchPincode } from "@/lib/mockApi";

import DynamicField from "./DynamicField";
import LoadingButton from "./LoadingButton";
import { Spinner } from "./icons";

interface FormStep2Props {
  /** Called when Step 2 is fully completed. */
  onComplete: (data: Step2Data) => void;
  /** Session ID from Step 1. */
  sessionId?: string;
}

export default function FormStep2({ onComplete, sessionId }: FormStep2Props) {
  // ── Local state ────────────────────────────────────────────────────
  const [panValidated, setPanValidated] = useState(false);
  const [isValidating, setIsValidating] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isFetchingPin, setIsFetchingPin] = useState(false);

  // ── Form setup ─────────────────────────────────────────────────────
  const {
    register,
    handleSubmit,
    formState: { errors },
    trigger,
    getValues,
    setValue,
    watch,
  } = useForm<Step2Data>({
    resolver: zodResolver(step2Schema),
    mode: "onChange",
    defaultValues: {
      organisationType: "",
      panNumber: "",
      panHolderName: "",
      dateOfBirth: "",
      panConsent: false as unknown as true,
      pincode: "",
      city: "",
      state: "",
    },
  });

  // Watch PIN code for auto-fetch
  const pincodeValue = watch("pincode");

  // ── PIN code auto-fetch ────────────────────────────────────────────
  useEffect(() => {
    if (!panValidated) return;
    if (!pincodeValue || !/^\d{6}$/.test(pincodeValue)) return;

    let cancelled = false;
    const doFetch = async () => {
      setIsFetchingPin(true);
      const res = await fetchPincode(pincodeValue);
      if (!cancelled) {
        if (res.success) {
          setValue("city", res.city);
          setValue("state", res.state);
          toast.success(`Location: ${res.city}, ${res.state}`);
        } else {
          setValue("city", "");
          setValue("state", "");
          toast.error("Invalid PIN code or service unavailable");
        }
        setIsFetchingPin(false);
      }
    };
    doFetch();
    return () => {
      cancelled = true;
    };
  }, [pincodeValue, panValidated, setValue]);

  // ── Validate PAN ───────────────────────────────────────────────────
  const handleValidatePan = useCallback(async () => {
    const valid = await trigger(["organisationType", "panNumber"]);
    if (!valid) return;

    setIsValidating(true);
    try {
      const { panNumber, organisationType } = getValues();
      const res = await validatePan(
        sessionId || "",
        panNumber,
        organisationType
      );
      if (res.success && res.verified) {
        // Auto-fill post-validation fields from mock response
        setValue("panHolderName", res.panHolderName);
        setValue("dateOfBirth", res.dateOfBirth);
        setPanValidated(true);
        toast.success(res.message, { icon: "✅", duration: 3000 });
      }
    } catch {
      toast.error("PAN validation failed. Please try again.");
    } finally {
      setIsValidating(false);
    }
  }, [trigger, getValues, sessionId, setValue]);

  // ── Final submit ───────────────────────────────────────────────────
  const handleFinalSubmit = useCallback(
    async (data: Step2Data) => {
      setIsSubmitting(true);
      // Simulate a short delay for the final submit
      await new Promise((r) => setTimeout(r, 500));
      setIsSubmitting(false);
      toast.success("Registration submitted successfully!", {
        icon: "🎉",
        duration: 5000,
      });
      onComplete(data);
    },
    [onComplete]
  );

  // ── Filter schema fields by visibility ─────────────────────────────
  const preValidationFields = step2Fields.filter(
    (f) => !f.visibleAfterValidation
  );
  const postValidationFields = step2Fields.filter(
    (f) => f.visibleAfterValidation
  );

  // ── Render ─────────────────────────────────────────────────────────
  return (
    <motion.div
      initial={{ opacity: 0, x: 30 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 30 }}
      transition={{ duration: 0.4, ease: "easeOut" }}
    >
      {/* Section heading */}
      <div className="text-center mb-6">
        <h2 className="text-xl sm:text-2xl font-bold text-gray-800">
          PAN Validation
        </h2>
        <div className="w-16 h-1 bg-[#2a5f9f] mx-auto mt-3 rounded-full" />
      </div>

      <div className="border border-[#5c88f2] rounded-xl overflow-hidden">
        <div className="p-6 sm:p-8">
          <form
            onSubmit={handleSubmit(handleFinalSubmit)}
            className="space-y-5"
          >
            {/* Pre-validation fields (Organisation Type + PAN) */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {preValidationFields.map((field) => (
                <DynamicField
                  key={field.name}
                  field={field}
                  register={register}
                  errors={errors}
                  readOnly={panValidated}
                />
              ))}
            </div>

            {/* Validate PAN button (before validation) */}
            {!panValidated && (
              <div className="pt-2 text-center">
                <LoadingButton
                  label="Validate PAN"
                  isLoading={isValidating}
                  disabled={
                    !!errors.organisationType || !!errors.panNumber
                  }
                  onClick={handleValidatePan}
                />
              </div>
            )}

            {/* Post-validation fields */}
            {panValidated && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4 }}
                className="space-y-5"
              >
                {/* Success banner */}
                <div className="flex items-center gap-2 p-3 bg-green-50 border border-green-200 rounded-lg text-green-700 text-sm">
                  <span className="text-lg">✅</span>
                  <span className="font-medium">
                    PAN verified successfully
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {postValidationFields.map((field) => {
                    // Name as per PAN and DOB are read-only (auto-filled)
                    const isAutoFilled =
                      field.name === "panHolderName" ||
                      field.name === "dateOfBirth";
                    // City and State are auto-filled from PIN code
                    const isPinAutoFilled =
                      field.name === "city" || field.name === "state";

                    return (
                      <div key={field.name} className="relative">
                        <DynamicField
                          field={field}
                          register={register}
                          errors={errors}
                          readOnly={isAutoFilled || isPinAutoFilled}
                        />
                        {/* PIN code loading spinner */}
                        {field.name === "pincode" && isFetchingPin && (
                          <div className="absolute right-3 top-9">
                            <Spinner className="w-5 h-5 text-[#2a5f9f]" />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Final submit button */}
                <div className="pt-4 text-center">
                  <LoadingButton
                    label="Complete Registration"
                    type="submit"
                    isLoading={isSubmitting}
                  />
                </div>
              </motion.div>
            )}
          </form>
        </div>
      </div>
    </motion.div>
  );
}
