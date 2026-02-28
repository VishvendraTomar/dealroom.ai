"use client";

import { Check, ChevronRight, User } from "lucide-react";

interface FundTransferScreenProps {
  title?: string;
  primaryColor?: string;
  items?: unknown[];
  variant?: "mobile" | "desktop";
}

const STEPS = ["Details", "Review", "Confirm"];

const RECENT_CONTACTS = [
  { name: "Priya S.", initials: "PS", color: "#e879f9" },
  { name: "Rahul M.", initials: "RM", color: "#38bdf8" },
  { name: "Ankit K.", initials: "AK", color: "#fb923c" },
];

export function FundTransferScreen({
  title = "Fund Transfer",
  primaryColor = "#3b82f6",
  variant = "mobile",
}: FundTransferScreenProps) {
  const desktop = variant === "desktop";
  return (
    <div
      className={`flex h-full flex-col overflow-y-auto ${desktop ? "px-8 pt-6 pb-4" : "px-5 pt-4 pb-2"}`}
    >
      <p className="text-lg font-bold text-gray-900">{title}</p>

      {/* Step Indicator */}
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

      {/* From Account */}
      <div className="mt-5">
        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
          From
        </p>
        <div className="mt-1.5 flex items-center justify-between rounded-xl border border-gray-200 p-3">
          <div>
            <p className="text-sm font-medium text-gray-900">
              Savings ****4521
            </p>
            <p className="text-xs text-gray-400">Balance: ₹4,25,680</p>
          </div>
          <ChevronRight className="size-4 text-gray-400" />
        </div>
      </div>

      {/* To - Beneficiary */}
      <div className="mt-4">
        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
          To
        </p>
        <div className="mt-2">
          <p className="text-[10px] text-gray-400 mb-2">Recent Contacts</p>
          <div
            className={`flex gap-4 ${desktop ? "gap-6" : "gap-4"}`}
          >
            {RECENT_CONTACTS.map((contact) => (
              <button
                key={contact.name}
                className="flex flex-col items-center gap-1"
              >
                <div
                  className="flex size-11 items-center justify-center rounded-full text-xs font-bold text-white"
                  style={{ backgroundColor: contact.color }}
                >
                  {contact.initials}
                </div>
                <span className="text-[10px] text-gray-600">
                  {contact.name}
                </span>
              </button>
            ))}
            <button className="flex flex-col items-center gap-1">
              <div
                className="flex size-11 items-center justify-center rounded-full border-2 border-dashed"
                style={{ borderColor: primaryColor }}
              >
                <User className="size-4" style={{ color: primaryColor }} />
              </div>
              <span className="text-[10px] text-gray-600">New</span>
            </button>
          </div>
        </div>
      </div>

      {/* Amount Input */}
      <div className="mt-5">
        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
          Amount
        </p>
        <div className="mt-1.5 flex items-baseline gap-1 rounded-xl border border-gray-200 px-4 py-3">
          <span className="text-xl font-bold text-gray-400">₹</span>
          <span className="text-2xl font-bold text-gray-900">5,000</span>
        </div>
      </div>

      {/* IFSC */}
      <div className="mt-4">
        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
          IFSC Code
        </p>
        <div className="mt-1.5 rounded-xl border border-gray-200 px-4 py-3">
          <span className="text-sm text-gray-900">HDFC0001234</span>
        </div>
      </div>

      {/* CTA */}
      <button
        className="mt-auto w-full rounded-xl py-3.5 text-sm font-semibold text-white shadow-md"
        style={{ backgroundColor: primaryColor }}
      >
        Review Transfer
      </button>
    </div>
  );
}
