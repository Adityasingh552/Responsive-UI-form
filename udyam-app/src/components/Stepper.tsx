"use client";

/**
 * Stepper — visual progress tracker for the multi-step form.
 *
 * Renders two steps ("Aadhaar Validation" → "PAN Validation") with an
 * active/completed/upcoming state per step.  On mobile the labels stay
 * compact; on desktop we get a full horizontal bar matching the
 * government Udyam site's styling.
 */

import { motion } from "framer-motion";
import { Check } from "./icons";

interface StepperProps {
  /** 1-indexed currently active step (1 or 2). */
  currentStep: number;
}

const steps = [
  { number: 1, label: "Aadhaar Validation" },
  { number: 2, label: "PAN Validation" },
];

export default function Stepper({ currentStep }: StepperProps) {
  return (
    <div className="w-full mb-8">
      <div className="flex items-center justify-center gap-0">
        {steps.map((step, idx) => {
          const isCompleted = currentStep > step.number;
          const isActive = currentStep === step.number;

          return (
            <div key={step.number} className="flex items-center">
              {/* Step circle + label */}
              <div className="flex flex-col items-center gap-2">
                <motion.div
                  initial={{ scale: 0.8 }}
                  animate={{ scale: isActive ? 1.1 : 1 }}
                  transition={{ type: "spring", stiffness: 300 }}
                  className={`
                    relative flex items-center justify-center
                    w-10 h-10 sm:w-12 sm:h-12 rounded-full
                    text-sm sm:text-base font-bold
                    transition-colors duration-300
                    ${
                      isCompleted
                        ? "bg-green-500 text-white shadow-lg shadow-green-500/30"
                        : isActive
                        ? "bg-[#2a5f9f] text-white shadow-lg shadow-[#2a5f9f]/40 ring-4 ring-[#2a5f9f]/20"
                        : "bg-gray-200 text-gray-500"
                    }
                  `}
                >
                  {isCompleted ? (
                    <Check className="w-5 h-5 sm:w-6 sm:h-6" />
                  ) : (
                    step.number
                  )}

                  {/* Active pulse ring */}
                  {isActive && (
                    <motion.span
                      className="absolute inset-0 rounded-full border-2 border-[#2a5f9f]"
                      initial={{ opacity: 0.6, scale: 1 }}
                      animate={{ opacity: 0, scale: 1.6 }}
                      transition={{ duration: 1.5, repeat: Infinity }}
                    />
                  )}
                </motion.div>

                {/* Label */}
                <span
                  className={`
                    text-xs sm:text-sm font-medium text-center
                    max-w-[100px] sm:max-w-none leading-tight
                    ${
                      isActive
                        ? "text-[#2a5f9f] font-semibold"
                        : isCompleted
                        ? "text-green-600"
                        : "text-gray-400"
                    }
                  `}
                >
                  {step.label}
                </span>
              </div>

              {/* Connector line between steps */}
              {idx < steps.length - 1 && (
                <div className="relative w-16 sm:w-32 lg:w-48 h-1 mx-2 sm:mx-4 -mt-6 sm:-mt-7">
                  <div className="absolute inset-0 bg-gray-200 rounded-full" />
                  <motion.div
                    className="absolute inset-y-0 left-0 bg-green-500 rounded-full"
                    initial={{ width: "0%" }}
                    animate={{
                      width: isCompleted ? "100%" : isActive ? "0%" : "0%",
                    }}
                    transition={{ duration: 0.6, ease: "easeInOut" }}
                  />
                  {/* Arrow indicator */}
                  {currentStep > step.number && (
                    <motion.div
                      className="absolute -right-1 top-1/2 -translate-y-1/2 w-0 h-0
                        border-t-[6px] border-t-transparent
                        border-b-[6px] border-b-transparent
                        border-l-[8px] border-l-green-500"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: 0.4 }}
                    />
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
