"use client";

/**
 * FormStep1 — Aadhaar + OTP validation step.
 *
 * Layout mirrors the real Udyam form: form fields on the left, blue
 * information panel on the right (stacked on mobile).
 *
 * Flow:
 *  1. User fills Aadhaar + Name + checks consent.
 *  2. Clicks "Validate & Generate OTP" → mock API call.
 *  3. OTP input appears with countdown timer.
 *  4. User enters OTP → "Validate OTP" → success → advance to Step 2.
 *
 * Fields are rendered via `DynamicField` by mapping over `step1Fields`
 * from the JSON schema.
 */

import { useState, useCallback } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { motion } from "framer-motion";
import toast from "react-hot-toast";

import { step1Fields } from "@/lib/formSchema";
import { step1Schema, type Step1Data } from "@/lib/validation";
import { generateOtp, validateOtp } from "@/lib/mockApi";

import DynamicField from "./DynamicField";
import LoadingButton from "./LoadingButton";
import OtpInput from "./OtpInput";

interface FormStep1Props {
  /** Called when Step 1 is fully completed (Aadhaar + OTP verified). */
  onComplete: (data: Step1Data) => void;
}

export default function FormStep1({ onComplete }: FormStep1Props) {
  // ── Local state ────────────────────────────────────────────────────
  const [otpSent, setOtpSent] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);

  // ── Form setup ─────────────────────────────────────────────────────
  // Use the full schema when OTP has been sent, pre-OTP schema otherwise
  const {
    register,
    handleSubmit,
    formState: { errors },
    getValues,
    trigger,
  } = useForm<Step1Data>({
    resolver: zodResolver(step1Schema),
    mode: "onChange",
    defaultValues: {
      aadhaarNumber: "",
      entrepreneurName: "",
      aadhaarConsent: false as unknown as true,
      otp: "",
    },
  });

  // ── Generate OTP ───────────────────────────────────────────────────
  const handleGenerateOtp = useCallback(async () => {
    // Validate pre-OTP fields first
    const valid = await trigger(["aadhaarNumber", "entrepreneurName", "aadhaarConsent"]);
    if (!valid) return;

    setIsGenerating(true);
    try {
      const { aadhaarNumber, entrepreneurName } = getValues();
      const res = await generateOtp(aadhaarNumber, entrepreneurName);
      if (res.success) {
        setSessionId(res.sessionId);
        setOtpSent(true);
        toast.success(res.message, { duration: 4000 });
      }
    } catch {
      toast.error("Failed to generate OTP. Please try again.");
    } finally {
      setIsGenerating(false);
    }
  }, [trigger, getValues]);

  // ── Verify OTP ─────────────────────────────────────────────────────
  const handleVerifyOtp = useCallback(
    async (data: Step1Data) => {
      if (!sessionId) return;

      setIsVerifying(true);
      try {
        const res = await validateOtp(sessionId, data.otp);
        if (res.success && res.verified) {
          toast.success(res.message, {
            icon: "✅",
            duration: 3000,
          });
          onComplete(data);
        }
      } catch {
        toast.error("OTP verification failed. Please try again.");
      } finally {
        setIsVerifying(false);
      }
    },
    [sessionId, onComplete]
  );

  // ── Resend OTP ─────────────────────────────────────────────────────
  const handleResendOtp = useCallback(async () => {
    setIsResending(true);
    try {
      const { aadhaarNumber, entrepreneurName } = getValues();
      const res = await generateOtp(aadhaarNumber, entrepreneurName);
      if (res.success) {
        setSessionId(res.sessionId);
        toast.success("OTP resent successfully");
      }
    } catch {
      toast.error("Failed to resend OTP.");
    } finally {
      setIsResending(false);
    }
  }, [getValues]);

  // ── Filter schema fields by visibility ─────────────────────────────
  const visibleFields = step1Fields.filter(
    (f) => !f.visibleAfterValidation || otpSent
  );
  const preOtpFields = visibleFields.filter((f) => f.type !== "otp");
  const otpField = visibleFields.find((f) => f.type === "otp");

  // ── Render ─────────────────────────────────────────────────────────
  return (
    <motion.div
      initial={{ opacity: 0, x: -30 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -30 }}
      transition={{ duration: 0.4, ease: "easeOut" }}
    >
      {/* Section heading */}
      <div className="text-center mb-6">
        <h2 className="text-xl sm:text-2xl font-bold text-gray-800">
          Aadhaar Verification
        </h2>
        <div className="w-16 h-1 bg-[#2a5f9f] mx-auto mt-3 rounded-full" />
      </div>

      {/* Split panel layout */}
      <div className="flex flex-col md:flex-row border border-[#5c88f2] rounded-xl overflow-hidden">
        {/* ── LEFT: Form ──────────────────────────────────────────── */}
        <div className="w-full md:w-1/2 p-6 sm:p-8">
          <form onSubmit={handleSubmit(handleVerifyOtp)} className="space-y-5">
            {/* Schema-driven pre-OTP fields */}
            {preOtpFields.map((field) => (
              <DynamicField
                key={field.name}
                field={field}
                register={register}
                errors={errors}
              />
            ))}

            {/* Generate OTP button (shown before OTP is sent) */}
            {!otpSent && (
              <div className="pt-2 text-center">
                <LoadingButton
                  label="Validate & Generate OTP"
                  isLoading={isGenerating}
                  disabled={
                    !!errors.aadhaarNumber ||
                    !!errors.entrepreneurName ||
                    !!errors.aadhaarConsent
                  }
                  onClick={handleGenerateOtp}
                />
              </div>
            )}

            {/* OTP section (shown after OTP is sent) */}
            {otpSent && otpField && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
                className="space-y-4 pt-2"
              >
                <OtpInput
                  register={register("otp")}
                  error={errors.otp?.message}
                  onResend={handleResendOtp}
                  isResending={isResending}
                />

                <div className="text-center pt-2">
                  <LoadingButton
                    label="Validate OTP"
                    type="submit"
                    isLoading={isVerifying}
                    disabled={!!errors.otp}
                  />
                </div>
              </motion.div>
            )}
          </form>
        </div>

        {/* ── RIGHT: Info panel ───────────────────────────────────── */}
        <div className="w-full md:w-1/2 p-6 sm:p-8 bg-gradient-to-br from-[#2a5f9f] to-[#1e4b80] text-white">
          <h3 className="text-lg font-semibold mb-4">Important Information</h3>
          <div className="space-y-3 text-sm leading-relaxed opacity-95">
            <p className="flex gap-2">
              <span className="flex-shrink-0">✔</span>
              <span>
                Aadhaar number shall be required for Udyam Registration.
              </span>
            </p>
            <p className="flex gap-2">
              <span className="flex-shrink-0">✔</span>
              <span>
                The Aadhaar number shall be of the proprietor in the case
                of a proprietorship firm, of the managing partner in the
                case of a partnership firm and of a karta in the case of a
                Hindu Undivided Family (HUF).
              </span>
            </p>
            <p className="flex gap-2">
              <span className="flex-shrink-0">✔</span>
              <span>
                In case of a Company or a Limited Liability Partnership or
                a Cooperative Society or a Society or a Trust, the
                organisation or its authorised signatory shall provide its
                GSTIN and PAN along with its Aadhaar number.
              </span>
            </p>
            <div className="mt-4 p-3 bg-white/15 rounded-lg text-xs">
              <strong>Note:</strong> Your Aadhaar data will not be
              stored/shared by the Ministry of MSME.
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
