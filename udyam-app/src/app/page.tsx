"use client";

/**
 * Main page — orchestrates the multi-step Udyam Registration form.
 *
 * Manages:
 *  • Current step state (1 or 2)
 *  • Data collected from each step
 *  • Framer Motion AnimatePresence for smooth step transitions
 *  • Rendering the Stepper + active FormStep component
 */

import { useState, useCallback } from "react";
import { AnimatePresence } from "framer-motion";

import Stepper from "@/components/Stepper";
import FormStep1 from "@/components/FormStep1";
import FormStep2 from "@/components/FormStep2";
import type { Step1Data } from "@/lib/validation";
import type { Step2Data } from "@/lib/validation";

export default function Home() {
  const [currentStep, setCurrentStep] = useState(1);
  const [step1Data, setStep1Data] = useState<Step1Data | null>(null);
  const [isComplete, setIsComplete] = useState(false);

  // ── Step 1 complete handler ────────────────────────────────────────
  const handleStep1Complete = useCallback((data: Step1Data) => {
    setStep1Data(data);
    setCurrentStep(2);
  }, []);

  // ── Step 2 complete handler ────────────────────────────────────────
  const handleStep2Complete = useCallback((_data: Step2Data) => {
    setIsComplete(true);
  }, []);

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 sm:py-12">
      {/* Stepper progress bar */}
      <Stepper currentStep={isComplete ? 3 : currentStep} />

      {/* Form container card */}
      <div className="bg-white rounded-2xl shadow-[0_4px_24px_rgba(0,0,0,0.08)] overflow-hidden">
        <AnimatePresence mode="wait">
          {!isComplete && currentStep === 1 && (
            <div key="step1" className="p-4 sm:p-6">
              <FormStep1 onComplete={handleStep1Complete} />
            </div>
          )}

          {!isComplete && currentStep === 2 && (
            <div key="step2" className="p-4 sm:p-6">
              <FormStep2
                onComplete={handleStep2Complete}
                sessionId={step1Data?.aadhaarNumber}
              />
            </div>
          )}

          {isComplete && (
            <div key="complete" className="p-8 sm:p-12 text-center">
              <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-green-100 flex items-center justify-center">
                <svg
                  className="w-10 h-10 text-green-500"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2.5}
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M5 13l4 4L19 7"
                  />
                </svg>
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold text-gray-800 mb-3">
                Registration Complete!
              </h2>
              <p className="text-gray-600 max-w-md mx-auto mb-6">
                Your Udyam Registration has been submitted successfully.
                You will receive a confirmation on your Aadhaar-linked
                mobile number.
              </p>
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-green-50 text-green-700 rounded-full text-sm font-medium">
                <span>✅</span>
                Both Aadhaar and PAN have been verified
              </div>

              {/* Start over button */}
              <div className="mt-8">
                <button
                  onClick={() => {
                    setCurrentStep(1);
                    setStep1Data(null);
                    setIsComplete(false);
                  }}
                  className="text-[#2a5f9f] hover:text-[#1e4b80] font-medium underline transition-colors"
                >
                  Start a new registration
                </button>
              </div>
            </div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
