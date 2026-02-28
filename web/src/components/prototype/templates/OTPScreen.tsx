"use client";

import { ArrowLeft, Smartphone } from "lucide-react";

interface OTPScreenProps {
  title?: string;
  primaryColor?: string;
  items?: unknown[];
  variant?: "mobile" | "desktop";
  onNavigate?: (target: string) => void;
  [key: string]: unknown;
}

export function OTPScreen({
  title = "Verify Your Number",
  primaryColor = "#3b82f6",
  variant = "mobile",
  onNavigate,
}: OTPScreenProps) {
  const desktop = variant === "desktop";
  const digits = ["4", "8", "2", "", "", ""];

  return (
    <div className={`flex h-full flex-col overflow-y-auto ${desktop ? "px-8 pt-6 pb-4" : "px-5 pt-4 pb-4"}`}>
      {/* Back button */}
      <button className="flex items-center gap-1 text-sm text-gray-500 mb-6 cursor-pointer hover:text-gray-700 transition-colors" onClick={() => onNavigate?.("__back__")}>
        <ArrowLeft className="size-4" />
        Back
      </button>

      {/* Icon */}
      <div className="flex justify-center mb-4">
        <div
          className="flex size-14 items-center justify-center rounded-2xl"
          style={{ backgroundColor: `${primaryColor}15` }}
        >
          <Smartphone className="size-7" style={{ color: primaryColor }} />
        </div>
      </div>

      <p className="text-lg font-bold text-gray-900 text-center">{title}</p>
      <p className="text-sm text-gray-500 text-center mt-1.5">
        We sent a 6-digit code to <span className="font-medium text-gray-700">+1 (555) 482-****</span>
      </p>

      {/* OTP input boxes */}
      <div className={`flex justify-center gap-2.5 mt-6 ${desktop ? "gap-3" : ""}`}>
        {digits.map((d, i) => (
          <div
            key={i}
            className={`flex items-center justify-center rounded-xl border-2 text-xl font-bold text-gray-900 ${
              d ? "" : "border-dashed"
            } ${i === 3 ? "border-2" : ""}`}
            style={{
              width: desktop ? 52 : 44,
              height: desktop ? 56 : 48,
              borderColor: i === 3 ? primaryColor : d ? "#d1d5db" : "#e5e7eb",
              backgroundColor: d ? "#f9fafb" : "white",
            }}
          >
            {d || (i === 3 && (
              <div
                className="w-0.5 h-5 animate-pulse rounded"
                style={{ backgroundColor: primaryColor }}
              />
            ))}
          </div>
        ))}
      </div>

      {/* Resend timer */}
      <p className="text-center text-sm text-gray-400 mt-5">
        Didn&apos;t receive the code?{" "}
        <span className="font-medium" style={{ color: primaryColor }}>
          Resend in 0:42
        </span>
      </p>

      {/* Verify button */}
      <button
        className="mt-auto w-full rounded-xl py-3.5 text-sm font-semibold text-white shadow-md cursor-pointer transition-transform active:scale-[0.98]"
        style={{ backgroundColor: primaryColor }}
        onClick={() => onNavigate?.("home_dashboard")}
      >
        Verify Code
      </button>
    </div>
  );
}
