"use client";

import { Shield, Check, ChevronRight, Clock } from "lucide-react";

interface PolicyDetailScreenProps {
  title?: string;
  primaryColor?: string;
  items?: unknown[];
  variant?: "mobile" | "desktop";
}

const COVERAGE_ITEMS = [
  { label: "Hospitalization", amount: "10,00,000" },
  { label: "Day Care", amount: "2,00,000" },
  { label: "Pre/Post Hospitalization", amount: "50,000" },
];

export function PolicyDetailScreen({
  title = "Health Insurance",
  primaryColor = "#3b82f6",
  variant = "mobile",
}: PolicyDetailScreenProps) {
  const desktop = variant === "desktop";

  return (
    <div
      className={`flex h-full flex-col overflow-y-auto ${desktop ? "px-8 pt-6 pb-4" : "px-5 pt-4 pb-2"}`}
    >
      {/* Policy Header */}
      <div className="flex items-center gap-3">
        <div
          className="flex size-12 items-center justify-center rounded-full"
          style={{ backgroundColor: `${primaryColor}15` }}
        >
          <Shield className="size-6" style={{ color: primaryColor }} />
        </div>
        <div>
          <p
            className={`font-bold text-gray-900 ${desktop ? "text-xl" : "text-lg"}`}
          >
            {title}
          </p>
          <p className="text-xs text-gray-500">
            Policy No: HDFC-H-2024-78542
          </p>
        </div>
      </div>

      {/* Status Badge */}
      <div className="mt-3 flex items-center gap-2">
        <span className="rounded-full bg-green-50 px-2.5 py-0.5 text-[10px] font-semibold text-green-600">
          Active
        </span>
        <span className="text-[10px] text-gray-400">
          Since Jan 2024
        </span>
      </div>

      {/* Coverage Breakdown */}
      <div className="mt-4">
        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
          Coverage Breakdown
        </p>
        <div className="mt-2 space-y-2">
          {COVERAGE_ITEMS.map((item) => (
            <div
              key={item.label}
              className="flex items-center justify-between rounded-lg border border-gray-100 bg-white px-3 py-2.5"
            >
              <div className="flex items-center gap-2">
                <div
                  className="flex size-5 items-center justify-center rounded-full"
                  style={{ backgroundColor: `${primaryColor}15` }}
                >
                  <Check
                    className="size-3"
                    style={{ color: primaryColor }}
                  />
                </div>
                <span className="text-sm text-gray-700">{item.label}</span>
              </div>
              <span className="text-sm font-semibold text-gray-900">
                ₹{item.amount}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Premium Schedule */}
      <div className="mt-4 rounded-xl border border-gray-100 bg-gray-50 p-4">
        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
          Premium Schedule
        </p>
        <div className="mt-2 flex items-center justify-between">
          <div>
            <p className="text-xl font-bold text-gray-900">₹12,500</p>
            <p className="text-[11px] text-gray-400">per year</p>
          </div>
          <div className="text-right">
            <div className="flex items-center gap-1.5 text-xs text-gray-600">
              <Clock className="size-3 text-gray-400" />
              Next due: Apr 15, 2026
            </div>
          </div>
        </div>
        <div className="mt-3 flex items-center justify-between border-t border-gray-200 pt-3">
          <span className="text-xs text-gray-600">Auto-debit</span>
          <div
            className="h-5 w-9 rounded-full p-0.5"
            style={{ backgroundColor: primaryColor }}
          >
            <div className="ml-auto size-4 rounded-full bg-white shadow-sm" />
          </div>
        </div>
      </div>

      {/* Nominee */}
      <div className="mt-4 rounded-xl border border-gray-100 bg-white p-3.5">
        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
          Nominee
        </p>
        <div className="mt-2 flex items-center gap-3">
          <div className="flex size-8 items-center justify-center rounded-full bg-purple-50 text-xs font-semibold text-purple-600">
            PM
          </div>
          <div>
            <p className="text-sm font-medium text-gray-900">Priya Mehta</p>
            <p className="text-[10px] text-gray-400">Spouse</p>
          </div>
          <ChevronRight className="ml-auto size-4 text-gray-300" />
        </div>
      </div>

      {/* Claim History */}
      <div className="mt-4">
        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
          Claim History
        </p>
        <div className="mt-2 rounded-lg border border-gray-100 bg-white px-3 py-2.5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-900">Dec 2025</p>
              <p className="text-[11px] text-gray-400">
                Hospitalization - Apollo Hospital
              </p>
            </div>
            <div className="text-right">
              <p className="text-sm font-semibold text-gray-900">₹32,000</p>
              <span className="rounded-full bg-green-50 px-2 py-0.5 text-[10px] font-medium text-green-600">
                Approved
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Renew Button */}
      <button
        className="mt-auto w-full rounded-xl py-3.5 text-sm font-semibold text-white shadow-md"
        style={{ backgroundColor: primaryColor }}
      >
        Renew Policy
      </button>
    </div>
  );
}
