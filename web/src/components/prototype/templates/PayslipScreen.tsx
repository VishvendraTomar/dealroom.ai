"use client";

import { ChevronLeft, ChevronRight, Download, IndianRupee, FileText, Building2 } from "lucide-react";

interface PayslipScreenProps {
  title?: string;
  primaryColor?: string;
  items?: unknown[];
  variant?: "mobile" | "desktop";
}

const EARNINGS = [
  { label: "Basic", amount: "60,000" },
  { label: "HRA", amount: "24,000" },
  { label: "Special Allowance", amount: "16,000" },
];

const DEDUCTIONS = [
  { label: "PF", amount: "3,600" },
  { label: "Professional Tax", amount: "200" },
  { label: "Income Tax", amount: "3,750" },
];

export function PayslipScreen({
  title = "Payslip",
  primaryColor = "#3b82f6",
  variant = "mobile",
}: PayslipScreenProps) {
  const desktop = variant === "desktop";

  return (
    <div className={`flex h-full flex-col overflow-y-auto ${desktop ? "px-8 pt-6 pb-4" : "px-5 pt-4 pb-2"}`}>
      <p className={`font-bold text-gray-900 ${desktop ? "text-xl" : "text-lg"}`}>{title}</p>

      {/* Month selector */}
      <div className="mt-3 flex items-center justify-between rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5">
        <button className="flex items-center justify-center size-7 rounded-lg bg-white border border-gray-100">
          <ChevronLeft className="size-4 text-gray-500" />
        </button>
        <span className="text-sm font-semibold text-gray-900">February 2026</span>
        <button className="flex items-center justify-center size-7 rounded-lg bg-white border border-gray-100">
          <ChevronRight className="size-4 text-gray-500" />
        </button>
      </div>

      {/* Net pay card */}
      <div
        className="mt-4 rounded-xl p-4 text-white text-center"
        style={{ backgroundColor: primaryColor }}
      >
        <div className="flex items-center justify-center gap-1 mb-1">
          <Building2 className="size-3.5 opacity-80" />
          <p className="text-[10px] font-medium uppercase tracking-wide opacity-80">Net Pay</p>
        </div>
        <div className="flex items-center justify-center gap-1">
          <IndianRupee className="size-5" />
          <p className="text-2xl font-bold">92,450</p>
        </div>
        <p className="text-[11px] opacity-80 mt-1">Credited on Feb 28</p>
      </div>

      {/* Earnings breakdown */}
      <div className="mt-4">
        <div className="flex items-center gap-2 mb-2">
          <FileText className="size-3.5 text-green-600" />
          <p className="text-sm font-semibold text-gray-900">Earnings</p>
        </div>
        <div className="rounded-xl border border-gray-100 bg-white overflow-hidden">
          {EARNINGS.map((item, i) => (
            <div
              key={item.label}
              className={`flex items-center justify-between px-3.5 py-2.5 ${
                i < EARNINGS.length - 1 ? "border-b border-gray-50" : ""
              }`}
            >
              <span className="text-xs text-gray-600">{item.label}</span>
              <span className="text-xs font-medium text-gray-900">₹{item.amount}</span>
            </div>
          ))}
          <div className="flex items-center justify-between px-3.5 py-2.5 bg-green-50 border-t border-green-100">
            <span className="text-xs font-semibold text-green-700">Total Earnings</span>
            <span className="text-xs font-bold text-green-700">₹1,00,000</span>
          </div>
        </div>
      </div>

      {/* Deductions breakdown */}
      <div className="mt-4">
        <div className="flex items-center gap-2 mb-2">
          <FileText className="size-3.5 text-red-500" />
          <p className="text-sm font-semibold text-gray-900">Deductions</p>
        </div>
        <div className="rounded-xl border border-gray-100 bg-white overflow-hidden">
          {DEDUCTIONS.map((item, i) => (
            <div
              key={item.label}
              className={`flex items-center justify-between px-3.5 py-2.5 ${
                i < DEDUCTIONS.length - 1 ? "border-b border-gray-50" : ""
              }`}
            >
              <span className="text-xs text-gray-600">{item.label}</span>
              <span className="text-xs font-medium text-gray-900">₹{item.amount}</span>
            </div>
          ))}
          <div className="flex items-center justify-between px-3.5 py-2.5 bg-red-50 border-t border-red-100">
            <span className="text-xs font-semibold text-red-700">Total Deductions</span>
            <span className="text-xs font-bold text-red-700">₹7,550</span>
          </div>
        </div>
      </div>

      {/* Download button */}
      <div className="mt-auto pt-3">
        <button
          className="w-full flex items-center justify-center gap-2 rounded-xl py-3 text-sm font-semibold text-white"
          style={{ backgroundColor: primaryColor }}
        >
          <Download className="size-4" />
          Download PDF
        </button>
      </div>
    </div>
  );
}
