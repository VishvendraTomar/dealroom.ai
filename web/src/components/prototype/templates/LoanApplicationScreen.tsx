"use client";

import { Building2, Car, GraduationCap, User } from "lucide-react";

interface LoanApplicationScreenProps {
  title?: string;
  primaryColor?: string;
  items?: unknown[];
  variant?: "mobile" | "desktop";
}

const LOAN_TYPES = [
  { label: "Personal", icon: User, selected: true },
  { label: "Home", icon: Building2, selected: false },
  { label: "Car", icon: Car, selected: false },
  { label: "Education", icon: GraduationCap, selected: false },
];

export function LoanApplicationScreen({
  title = "Loan Application",
  primaryColor = "#3b82f6",
  variant = "mobile",
}: LoanApplicationScreenProps) {
  const desktop = variant === "desktop";
  return (
    <div
      className={`flex h-full flex-col overflow-y-auto ${desktop ? "px-8 pt-6 pb-4" : "px-5 pt-4 pb-2"}`}
    >
      <p className="text-lg font-bold text-gray-900">{title}</p>

      {/* Loan Type Pills */}
      <div className="mt-3 flex gap-2 overflow-x-auto">
        {LOAN_TYPES.map((type) => (
          <button
            key={type.label}
            className={`flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-2 text-xs font-medium ${
              type.selected
                ? "text-white shadow-sm"
                : "border border-gray-200 text-gray-600"
            }`}
            style={type.selected ? { backgroundColor: primaryColor } : undefined}
          >
            <type.icon className="size-3.5" />
            {type.label}
          </button>
        ))}
      </div>

      {/* EMI Calculator */}
      <div className="mt-5 rounded-xl border border-gray-200 p-4">
        <p className="text-sm font-semibold text-gray-900">EMI Calculator</p>

        {/* Amount Slider */}
        <div className="mt-4">
          <div className="flex items-center justify-between">
            <span className="text-xs text-gray-500">Loan Amount</span>
            <span
              className="text-sm font-bold"
              style={{ color: primaryColor }}
            >
              ₹10,00,000
            </span>
          </div>
          <div className="mt-2 h-1.5 w-full rounded-full bg-gray-100">
            <div
              className="h-1.5 rounded-full"
              style={{ backgroundColor: primaryColor, width: "20%" }}
            />
          </div>
          <div className="mt-1 flex justify-between">
            <span className="text-[9px] text-gray-300">₹1L</span>
            <span className="text-[9px] text-gray-300">₹50L</span>
          </div>
        </div>

        {/* Tenure Slider */}
        <div className="mt-4">
          <div className="flex items-center justify-between">
            <span className="text-xs text-gray-500">Tenure</span>
            <span
              className="text-sm font-bold"
              style={{ color: primaryColor }}
            >
              36 months
            </span>
          </div>
          <div className="mt-2 h-1.5 w-full rounded-full bg-gray-100">
            <div
              className="h-1.5 rounded-full"
              style={{ backgroundColor: primaryColor, width: "50%" }}
            />
          </div>
          <div className="mt-1 flex justify-between">
            <span className="text-[9px] text-gray-300">12 mo</span>
            <span className="text-[9px] text-gray-300">60 mo</span>
          </div>
        </div>
      </div>

      {/* EMI Result */}
      <div
        className="mt-4 rounded-xl p-4"
        style={{ backgroundColor: `${primaryColor}08` }}
      >
        <div className="text-center">
          <p className="text-xs text-gray-500">Your Monthly EMI</p>
          <p
            className="mt-1 text-3xl font-bold"
            style={{ color: primaryColor }}
          >
            ₹21,547
          </p>
          <p className="text-[10px] text-gray-400">per month</p>
        </div>

        <div className="mt-3 flex items-center justify-around border-t border-gray-200 pt-3">
          <div className="text-center">
            <p className="text-[10px] text-gray-400">Interest Rate</p>
            <p className="text-sm font-semibold text-gray-900">10.5% p.a.</p>
          </div>
          <div className="h-6 w-px bg-gray-200" />
          <div className="text-center">
            <p className="text-[10px] text-gray-400">Total Interest</p>
            <p className="text-sm font-semibold text-gray-900">₹2,75,692</p>
          </div>
          <div className="h-6 w-px bg-gray-200" />
          <div className="text-center">
            <p className="text-[10px] text-gray-400">Total Amount</p>
            <p className="text-sm font-semibold text-gray-900">₹12,75,692</p>
          </div>
        </div>
      </div>

      {/* CTA */}
      <button
        className="mt-auto w-full rounded-xl py-3.5 text-sm font-semibold text-white shadow-md"
        style={{ backgroundColor: primaryColor }}
      >
        Check Eligibility
      </button>
    </div>
  );
}
