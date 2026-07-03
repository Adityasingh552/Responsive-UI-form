"use client";

/**
 * LoadingButton — reusable submit / action button with loading state.
 *
 * Renders a government-blue button that shows a spinner and
 * "Please wait…" text when `isLoading` is true.
 */

import { Spinner } from "./icons";

interface LoadingButtonProps {
  /** Button label when idle */
  label: string;
  /** Whether the button is in a loading / processing state */
  isLoading?: boolean;
  /** Whether the button is disabled (separate from loading) */
  disabled?: boolean;
  /** HTML button type */
  type?: "button" | "submit";
  /** Click handler */
  onClick?: () => void;
  /** Additional Tailwind classes */
  className?: string;
}

export default function LoadingButton({
  label,
  isLoading = false,
  disabled = false,
  type = "button",
  onClick,
  className = "",
}: LoadingButtonProps) {
  const isDisabled = disabled || isLoading;

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={isDisabled}
      className={`
        relative inline-flex items-center justify-center gap-2
        px-6 py-3 rounded-full
        text-sm sm:text-base font-semibold text-white
        transition-all duration-300 ease-in-out
        focus:outline-none focus:ring-4 focus:ring-[#2a5f9f]/30
        ${
          isDisabled
            ? "bg-gray-400 cursor-not-allowed opacity-70"
            : "bg-[#2a5f9f] hover:bg-[#1e4b80] active:scale-[0.97] shadow-md hover:shadow-lg"
        }
        ${className}
      `}
    >
      {isLoading && <Spinner className="w-5 h-5" />}
      <span>{isLoading ? "Please wait…" : label}</span>
    </button>
  );
}
