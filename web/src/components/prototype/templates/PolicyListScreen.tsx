"use client";

import { Shield, Heart, Car, Plus, ChevronRight } from "lucide-react";

interface PolicyListScreenProps {
  title?: string;
  primaryColor?: string;
  items?: unknown[];
  variant?: "mobile" | "desktop";
}

const POLICIES = [
  {
    name: "Health Insurance",
    icon: Shield,
    coverage: "10,00,000",
    premium: "12,500",
    renewDate: "Apr 2026",
    iconBg: "#dcfce7",
    iconColor: "#16a34a",
  },
  {
    name: "Term Life",
    icon: Heart,
    coverage: "1,00,00,000",
    premium: "8,200",
    renewDate: "Jun 2026",
    iconBg: "#fee2e2",
    iconColor: "#dc2626",
  },
  {
    name: "Motor Insurance",
    icon: Car,
    coverage: "5,00,000",
    premium: "4,800",
    renewDate: "Mar 2026",
    iconBg: "#dbeafe",
    iconColor: "#2563eb",
  },
];

export function PolicyListScreen({
  title = "My Policies",
  primaryColor = "#3b82f6",
  variant = "mobile",
}: PolicyListScreenProps) {
  const desktop = variant === "desktop";

  return (
    <div
      className={`flex h-full flex-col overflow-y-auto ${desktop ? "px-8 pt-6 pb-4" : "px-5 pt-4 pb-2"}`}
    >
      <p
        className={`font-bold text-gray-900 ${desktop ? "text-xl" : "text-lg"}`}
      >
        {title}
      </p>
      <p className="mt-1 text-xs text-gray-500">
        3 active policies
      </p>

      {/* Policy Cards */}
      <div className={`mt-4 space-y-3 ${desktop ? "grid grid-cols-2 gap-4 space-y-0" : ""}`}>
        {POLICIES.map((policy) => {
          const Icon = policy.icon;
          return (
            <div
              key={policy.name}
              className="rounded-xl border border-gray-100 bg-white p-4 shadow-sm"
            >
              <div className="flex items-start gap-3">
                <div
                  className="flex size-10 shrink-0 items-center justify-center rounded-full"
                  style={{ backgroundColor: policy.iconBg }}
                >
                  <Icon
                    className="size-5"
                    style={{ color: policy.iconColor }}
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold text-gray-900">
                      {policy.name}
                    </p>
                    <span className="rounded-full bg-green-50 px-2 py-0.5 text-[10px] font-medium text-green-600">
                      Active
                    </span>
                  </div>
                  <div className="mt-2 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] text-gray-400">
                        Coverage
                      </span>
                      <span className="text-xs font-medium text-gray-700">
                        ₹{policy.coverage}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] text-gray-400">
                        Premium
                      </span>
                      <span className="text-xs font-medium text-gray-700">
                        ₹{policy.premium}/yr
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] text-gray-400">
                        Renews
                      </span>
                      <span className="text-xs font-medium text-gray-700">
                        {policy.renewDate}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
              <button className="mt-3 flex w-full items-center justify-center gap-1 rounded-lg border border-gray-100 py-1.5 text-xs font-medium text-gray-500 hover:bg-gray-50">
                View Details
                <ChevronRight className="size-3" />
              </button>
            </div>
          );
        })}
      </div>

      {/* Add New Policy */}
      <button
        className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed py-3 text-sm font-semibold"
        style={{
          borderColor: `${primaryColor}40`,
          color: primaryColor,
        }}
      >
        <Plus className="size-4" />
        Add New Policy
      </button>
    </div>
  );
}
