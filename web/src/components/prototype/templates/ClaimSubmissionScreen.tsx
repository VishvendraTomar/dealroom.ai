"use client";

import { Check, Clock, Camera, ChevronRight } from "lucide-react";

interface ClaimSubmissionScreenProps {
  title?: string;
  primaryColor?: string;
  items?: unknown[];
  variant?: "mobile" | "desktop";
}

const STEPS = ["Claim Type", "Details", "Documents", "Submit"];

const CLAIM_TYPES = [
  { label: "Hospitalization", selected: true },
  { label: "OPD", selected: false },
  { label: "Accident", selected: false },
];

const DOCUMENTS = [
  { name: "Hospital Bills", status: "uploaded" },
  { name: "Discharge Summary", status: "uploaded" },
  { name: "Prescription", status: "pending" },
];

export function ClaimSubmissionScreen({
  title = "Submit Claim",
  primaryColor = "#3b82f6",
  variant = "mobile",
}: ClaimSubmissionScreenProps) {
  const desktop = variant === "desktop";
  const activeStep = 1; // 0-indexed, "Details" is active

  return (
    <div
      className={`flex h-full flex-col overflow-y-auto ${desktop ? "px-8 pt-6 pb-4" : "px-5 pt-4 pb-2"}`}
    >
      <p
        className={`font-bold text-gray-900 ${desktop ? "text-xl" : "text-lg"}`}
      >
        {title}
      </p>

      {/* Step Indicator */}
      <div className="mt-4 flex items-center justify-between">
        {STEPS.map((step, i) => (
          <div key={step} className="flex items-center">
            <div className="flex flex-col items-center">
              <div
                className={`flex size-7 items-center justify-center rounded-full text-[10px] font-semibold ${
                  i < activeStep
                    ? "text-white"
                    : i === activeStep
                      ? "text-white"
                      : "border-2 border-gray-200 text-gray-400"
                }`}
                style={
                  i <= activeStep
                    ? { backgroundColor: primaryColor }
                    : undefined
                }
              >
                {i < activeStep ? (
                  <Check className="size-3.5" />
                ) : (
                  i + 1
                )}
              </div>
              <span
                className={`mt-1 text-[9px] font-medium ${
                  i <= activeStep ? "text-gray-900" : "text-gray-400"
                }`}
              >
                {step}
              </span>
            </div>
            {i < STEPS.length - 1 && (
              <div
                className={`mx-1 h-0.5 w-4 ${desktop ? "w-8" : "w-4"} rounded ${
                  i < activeStep ? "" : "bg-gray-200"
                }`}
                style={
                  i < activeStep
                    ? { backgroundColor: primaryColor }
                    : undefined
                }
              />
            )}
          </div>
        ))}
      </div>

      {/* Claim Type Pills */}
      <div className="mt-5">
        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
          Claim Type
        </p>
        <div className="mt-2 flex gap-2">
          {CLAIM_TYPES.map((type) => (
            <button
              key={type.label}
              className={`rounded-full px-3 py-1.5 text-xs font-medium ${
                type.selected
                  ? "text-white"
                  : "border border-gray-200 text-gray-600"
              }`}
              style={
                type.selected
                  ? { backgroundColor: primaryColor }
                  : undefined
              }
            >
              {type.label}
            </button>
          ))}
        </div>
      </div>

      {/* Form Fields */}
      <div className="mt-4 space-y-3">
        <div>
          <label className="text-[11px] font-medium text-gray-500">
            Hospital Name
          </label>
          <div className="mt-1 rounded-lg border border-gray-200 bg-white px-3 py-2.5">
            <span className="text-sm text-gray-900">Apollo Hospital</span>
          </div>
        </div>
        <div className={`${desktop ? "grid grid-cols-2 gap-3" : "grid grid-cols-2 gap-2"}`}>
          <div>
            <label className="text-[11px] font-medium text-gray-500">
              Admission Date
            </label>
            <div className="mt-1 rounded-lg border border-gray-200 bg-white px-3 py-2.5">
              <span className="text-sm text-gray-400">Select date</span>
            </div>
          </div>
          <div>
            <label className="text-[11px] font-medium text-gray-500">
              Discharge Date
            </label>
            <div className="mt-1 rounded-lg border border-gray-200 bg-white px-3 py-2.5">
              <span className="text-sm text-gray-400">Select date</span>
            </div>
          </div>
        </div>
        <div>
          <label className="text-[11px] font-medium text-gray-500">
            Claim Amount
          </label>
          <div className="mt-1 flex items-center rounded-lg border border-gray-200 bg-white px-3 py-2.5">
            <span className="text-sm text-gray-400 mr-1">₹</span>
            <span className="text-sm font-medium text-gray-900">45,000</span>
          </div>
        </div>
      </div>

      {/* Document Upload */}
      <div className="mt-4">
        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
          Documents
        </p>
        <div className="mt-2 space-y-2">
          {DOCUMENTS.map((doc) => (
            <div
              key={doc.name}
              className="flex items-center justify-between rounded-lg border border-gray-100 bg-white px-3 py-2.5"
            >
              <div className="flex items-center gap-2">
                {doc.status === "uploaded" ? (
                  <div className="flex size-6 items-center justify-center rounded-full bg-green-50">
                    <Check className="size-3.5 text-green-500" />
                  </div>
                ) : (
                  <div className="flex size-6 items-center justify-center rounded-full bg-amber-50">
                    <Clock className="size-3.5 text-amber-500" />
                  </div>
                )}
                <span className="text-sm text-gray-700">{doc.name}</span>
              </div>
              {doc.status === "pending" ? (
                <button className="flex items-center gap-1 text-xs font-medium" style={{ color: primaryColor }}>
                  <Camera className="size-3" />
                  Upload
                </button>
              ) : (
                <span className="text-[10px] font-medium text-green-600">
                  Uploaded
                </span>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Submit Button */}
      <button
        className="mt-auto flex w-full items-center justify-center gap-2 rounded-xl py-3.5 text-sm font-semibold text-white shadow-md"
        style={{ backgroundColor: primaryColor }}
      >
        Submit Claim
        <ChevronRight className="size-4" />
      </button>
    </div>
  );
}
