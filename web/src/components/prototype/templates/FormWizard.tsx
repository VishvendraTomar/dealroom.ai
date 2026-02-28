"use client";

import { Check, ChevronDown, Calendar } from "lucide-react";

interface FormWizardProps {
  title?: string;
  primaryColor?: string;
  items?: unknown[];
  variant?: "mobile" | "desktop";
}

const STEPS = ["Personal Info", "Medical History", "Insurance", "Review"];

export function FormWizard({
  title = "Patient Intake",
  primaryColor = "#3b82f6",
  variant = "mobile",
}: FormWizardProps) {
  const desktop = variant === "desktop";
  const currentStep = 1; // 0-indexed, show step 2

  return (
    <div className={`flex h-full flex-col overflow-y-auto ${desktop ? "px-8 pt-6 pb-4" : "px-5 pt-4 pb-4"}`}>
      <p className={`font-bold text-gray-900 ${desktop ? "text-xl" : "text-lg"}`}>{title}</p>

      {/* Step progress */}
      <div className="mt-4 flex items-center gap-1">
        {STEPS.map((step, i) => (
          <div key={step} className="flex items-center gap-1 flex-1">
            <div className="flex flex-col items-center flex-1">
              <div
                className={`flex size-6 items-center justify-center rounded-full text-[10px] font-bold ${
                  i < currentStep
                    ? "text-white"
                    : i === currentStep
                    ? "text-white"
                    : "border-2 border-gray-200 text-gray-400"
                }`}
                style={
                  i <= currentStep
                    ? { backgroundColor: primaryColor, opacity: i < currentStep ? 0.6 : 1 }
                    : undefined
                }
              >
                {i < currentStep ? <Check className="size-3" /> : i + 1}
              </div>
              <span className={`text-[9px] mt-1 text-center ${
                i === currentStep ? "font-semibold text-gray-900" : "text-gray-400"
              }`}>
                {step}
              </span>
            </div>
            {i < STEPS.length - 1 && (
              <div
                className={`h-0.5 flex-1 rounded-full -mt-3 mx-0.5 ${
                  i < currentStep ? "" : "bg-gray-200"
                }`}
                style={i < currentStep ? { backgroundColor: primaryColor } : undefined}
              />
            )}
          </div>
        ))}
      </div>

      {/* Section title */}
      <div className="mt-5 mb-3">
        <p className="text-sm font-semibold text-gray-900">
          Step {currentStep + 1}: {STEPS[currentStep]}
        </p>
        <p className="text-xs text-gray-500 mt-0.5">Please fill in your medical details</p>
      </div>

      {/* Mixed form fields */}
      <div className={`space-y-3 ${desktop ? "max-w-lg" : ""}`}>
        {/* Text input */}
        <div>
          <label className="text-[11px] font-medium text-gray-500 mb-1 block">Primary Physician</label>
          <div className="rounded-xl border border-gray-200 bg-gray-50 px-4 py-3">
            <span className="text-sm text-gray-900">Dr. Sarah Mitchell</span>
          </div>
        </div>

        {/* Dropdown */}
        <div>
          <label className="text-[11px] font-medium text-gray-500 mb-1 block">Blood Type</label>
          <div className="flex items-center justify-between rounded-xl border border-gray-200 bg-gray-50 px-4 py-3">
            <span className="text-sm text-gray-900">O Positive</span>
            <ChevronDown className="size-4 text-gray-400" />
          </div>
        </div>

        {/* Radio group */}
        <div>
          <label className="text-[11px] font-medium text-gray-500 mb-2 block">Any Allergies?</label>
          <div className="flex gap-3">
            {["Yes", "No", "Unsure"].map((opt, i) => (
              <button
                key={opt}
                className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm ${
                  i === 0 ? "border-2 font-medium" : "border-gray-200 text-gray-600"
                }`}
                style={i === 0 ? { borderColor: primaryColor, color: primaryColor } : undefined}
              >
                <div
                  className={`size-4 rounded-full border-2 flex items-center justify-center ${
                    i === 0 ? "" : "border-gray-300"
                  }`}
                  style={i === 0 ? { borderColor: primaryColor } : undefined}
                >
                  {i === 0 && (
                    <div className="size-2 rounded-full" style={{ backgroundColor: primaryColor }} />
                  )}
                </div>
                {opt}
              </button>
            ))}
          </div>
        </div>

        {/* Textarea */}
        <div>
          <label className="text-[11px] font-medium text-gray-500 mb-1 block">Allergy Details</label>
          <div className="rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 min-h-[72px]">
            <span className="text-sm text-gray-900">Penicillin — causes mild rash. Shellfish — severe reaction.</span>
          </div>
        </div>

        {/* Date field */}
        <div>
          <label className="text-[11px] font-medium text-gray-500 mb-1 block">Last Checkup</label>
          <div className="flex items-center gap-3 rounded-xl border border-gray-200 bg-gray-50 px-4 py-3">
            <Calendar className="size-4 text-gray-400" />
            <span className="text-sm text-gray-900">January 15, 2026</span>
          </div>
        </div>
      </div>

      {/* Navigation buttons */}
      <div className={`mt-auto flex gap-3 pt-4 ${desktop ? "max-w-lg" : ""}`}>
        <button className="flex-1 rounded-xl border border-gray-200 py-3 text-sm font-medium text-gray-700">
          Back
        </button>
        <button
          className="flex-1 rounded-xl py-3 text-sm font-semibold text-white shadow-md"
          style={{ backgroundColor: primaryColor }}
        >
          Next
        </button>
      </div>
    </div>
  );
}
