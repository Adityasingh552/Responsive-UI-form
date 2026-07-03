"use client";

/**
 * OtpInput — specialised 6-digit OTP entry with resend countdown.
 *
 * Features:
 * - Single input field with numeric-only filtering and maxLength 6
 * - "Resend OTP" link with a 30-second countdown timer
 * - Integrates with react-hook-form via register() props
 */

import { useState, useEffect, useCallback } from "react";
import type { UseFormRegisterReturn } from "react-hook-form";

interface OtpInputProps {
  /** react-hook-form register return for the OTP field */
  register: UseFormRegisterReturn;
  /** Validation error message, if any */
  error?: string;
  /** Callback when "Resend OTP" is clicked */
  onResend: () => void;
  /** Whether a resend is in progress */
  isResending?: boolean;
}

const COUNTDOWN_SECONDS = 30;

export default function OtpInput({
  register,
  error,
  onResend,
  isResending = false,
}: OtpInputProps) {
  const [countdown, setCountdown] = useState(COUNTDOWN_SECONDS);
  const [canResend, setCanResend] = useState(false);

  // Start countdown on mount
  useEffect(() => {
    if (countdown <= 0) {
      setCanResend(true);
      return;
    }
    const timer = setInterval(() => {
      setCountdown((c) => c - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [countdown]);

  const handleResend = useCallback(() => {
    if (!canResend || isResending) return;
    onResend();
    setCountdown(COUNTDOWN_SECONDS);
    setCanResend(false);
  }, [canResend, isResending, onResend]);

  return (
    <div className="space-y-2">
      <label className="block text-sm font-semibold text-gray-700">
        Enter OTP
      </label>

      <input
        {...register}
        type="text"
        inputMode="numeric"
        maxLength={6}
        placeholder="Enter 6-digit OTP"
        autoComplete="one-time-code"
        className={`
          w-full px-4 py-3 rounded-lg border text-base tracking-[0.3em]
          font-mono text-center
          transition-all duration-200
          focus:outline-none focus:ring-2
          ${
            error
              ? "border-red-400 focus:ring-red-300 focus:border-red-500"
              : "border-gray-300 focus:ring-[#5c88f2] focus:border-[#5c88f2]"
          }
        `}
        onKeyDown={(e) => {
          // Allow only digits, backspace, tab, arrow keys
          if (
            !/^\d$/.test(e.key) &&
            !["Backspace", "Tab", "ArrowLeft", "ArrowRight", "Delete"].includes(e.key)
          ) {
            e.preventDefault();
          }
        }}
      />

      {/* Error message */}
      {error && (
        <p className="text-sm text-red-600 mt-1 animate-fadeIn">{error}</p>
      )}

      {/* Resend row */}
      <div className="flex items-center justify-between text-sm mt-2">
        <span className="text-gray-500">
          {!canResend && `Resend OTP in ${countdown}s`}
        </span>
        <button
          type="button"
          onClick={handleResend}
          disabled={!canResend || isResending}
          className={`
            font-medium transition-colors duration-200
            ${
              canResend && !isResending
                ? "text-[#2a5f9f] hover:text-[#1e4b80] underline cursor-pointer"
                : "text-gray-400 cursor-not-allowed"
            }
          `}
        >
          {isResending ? "Sending…" : "Resend OTP"}
        </button>
      </div>
    </div>
  );
}
