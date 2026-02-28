"use client";

import { Camera, Check, FileText, ChevronRight } from "lucide-react";

interface KYCVerificationScreenProps {
  title?: string;
  primaryColor?: string;
  items?: unknown[];
  variant?: "mobile" | "desktop";
}

const STEPS = ["Documents", "Selfie", "Verification"];

const DOCUMENT_TYPES = [
  { name: "Aadhaar Card", desc: "12-digit UIDAI number", selected: true },
  { name: "PAN Card", desc: "Permanent Account Number", selected: false },
  { name: "Passport", desc: "Indian / Foreign passport", selected: false },
];

export function KYCVerificationScreen({
  title = "KYC Verification",
  primaryColor = "#3b82f6",
  variant = "mobile",
}: KYCVerificationScreenProps) {
  const desktop = variant === "desktop";
  return (
    <div
      className={`flex h-full flex-col overflow-y-auto ${desktop ? "px-8 pt-6 pb-4" : "px-5 pt-4 pb-2"}`}
    >
      <p className="text-lg font-bold text-gray-900">{title}</p>

      {/* Status Tracker */}
      <div className="mt-3 flex items-center gap-2">
        {STEPS.map((step, i) => (
          <div key={step} className="flex items-center gap-2">
            <div
              className={`flex size-6 items-center justify-center rounded-full text-[10px] font-bold ${
                i === 0
                  ? "text-white"
                  : "border border-gray-300 text-gray-400"
              }`}
              style={i === 0 ? { backgroundColor: primaryColor } : undefined}
            >
              {i === 0 ? <Check className="size-3" /> : i + 1}
            </div>
            <span
              className={`text-xs ${i === 0 ? "font-semibold text-gray-900" : "text-gray-400"}`}
            >
              {step}
            </span>
            {i < 2 && <div className="h-px w-4 bg-gray-200" />}
          </div>
        ))}
      </div>

      {/* Document Type Selector */}
      <div className="mt-5">
        <p className="text-sm font-semibold text-gray-900 mb-2">
          Select Document Type
        </p>
        <div
          className={`grid gap-2 ${desktop ? "grid-cols-3" : "grid-cols-1"}`}
        >
          {DOCUMENT_TYPES.map((doc) => (
            <button
              key={doc.name}
              className={`flex items-center gap-3 rounded-xl border-2 p-3 text-left ${
                doc.selected
                  ? "bg-opacity-5"
                  : "border-gray-200"
              }`}
              style={
                doc.selected
                  ? { borderColor: primaryColor, backgroundColor: `${primaryColor}08` }
                  : undefined
              }
            >
              <div
                className={`flex size-9 items-center justify-center rounded-lg ${
                  doc.selected ? "" : "bg-gray-100"
                }`}
                style={
                  doc.selected
                    ? { backgroundColor: `${primaryColor}15` }
                    : undefined
                }
              >
                <FileText
                  className="size-4"
                  style={
                    doc.selected ? { color: primaryColor } : { color: "#9ca3af" }
                  }
                />
              </div>
              <div className="flex-1 min-w-0">
                <p
                  className={`text-sm font-medium ${doc.selected ? "" : "text-gray-900"}`}
                  style={doc.selected ? { color: primaryColor } : undefined}
                >
                  {doc.name}
                </p>
                <p className="text-[10px] text-gray-400">{doc.desc}</p>
              </div>
              {doc.selected && (
                <div
                  className="flex size-5 items-center justify-center rounded-full"
                  style={{ backgroundColor: primaryColor }}
                >
                  <Check className="size-3 text-white" />
                </div>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Upload Area */}
      <div className="mt-5">
        <p className="text-sm font-semibold text-gray-900 mb-2">
          Upload Document
        </p>
        <div
          className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed py-8"
          style={{ borderColor: `${primaryColor}40` }}
        >
          <div
            className="flex size-12 items-center justify-center rounded-full"
            style={{ backgroundColor: `${primaryColor}12` }}
          >
            <Camera className="size-5" style={{ color: primaryColor }} />
          </div>
          <p className="mt-2 text-sm font-medium text-gray-700">
            Take Photo or Upload
          </p>
          <p className="mt-0.5 text-[10px] text-gray-400">
            JPG, PNG or PDF (max 5MB)
          </p>
        </div>
      </div>

      {/* Uploaded Preview */}
      <div className="mt-3 flex items-center gap-3 rounded-xl bg-gray-50 px-3 py-2.5">
        <div className="flex size-10 items-center justify-center rounded-lg bg-gray-200">
          <Check className="size-4 text-green-500" />
        </div>
        <div className="flex-1">
          <p className="text-xs font-medium text-gray-900">
            aadhaar_front.jpg
          </p>
          <p className="text-[10px] text-gray-400">Uploaded successfully</p>
        </div>
        <ChevronRight className="size-4 text-gray-300" />
      </div>

      {/* CTA */}
      <button
        className="mt-auto w-full rounded-xl py-3.5 text-sm font-semibold text-white shadow-md"
        style={{ backgroundColor: primaryColor }}
      >
        Proceed to Selfie
      </button>
    </div>
  );
}
