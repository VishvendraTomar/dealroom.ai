"use client";

import {
  Zap,
  Droplets,
  Phone,
  Tv,
  Flame,
  Wifi,
  Clock,
  ChevronRight,
} from "lucide-react";

interface BillPaymentScreenProps {
  title?: string;
  primaryColor?: string;
  items?: unknown[];
  variant?: "mobile" | "desktop";
}

const CATEGORIES = [
  { label: "Electricity", icon: Zap },
  { label: "Water", icon: Droplets },
  { label: "Phone", icon: Phone },
  { label: "DTH", icon: Tv },
  { label: "Gas", icon: Flame },
  { label: "Internet", icon: Wifi },
];

const RECENT_BILLERS = [
  {
    name: "BESCOM - Electricity",
    account: "CA No: 3829104756",
    due: "₹1,850",
    dueDate: "Mar 05",
    icon: Zap,
  },
  {
    name: "Jio Postpaid",
    account: "+91 98765 43210",
    due: "₹599",
    dueDate: "Mar 01",
    icon: Phone,
  },
];

export function BillPaymentScreen({
  title = "Pay Bills",
  primaryColor = "#3b82f6",
  variant = "mobile",
}: BillPaymentScreenProps) {
  const desktop = variant === "desktop";
  return (
    <div
      className={`flex h-full flex-col overflow-y-auto ${desktop ? "px-8 pt-6 pb-4" : "px-5 pt-4 pb-2"}`}
    >
      <p className="text-lg font-bold text-gray-900">{title}</p>

      {/* Biller Category Grid */}
      <div className="mt-4">
        <p className="text-sm font-semibold text-gray-900 mb-2">Categories</p>
        <div
          className={`grid gap-3 ${desktop ? "grid-cols-4" : "grid-cols-3"}`}
        >
          {CATEGORIES.map((cat) => (
            <button
              key={cat.label}
              className="flex flex-col items-center gap-2 rounded-xl border border-gray-200 p-3 hover:bg-gray-50"
            >
              <div
                className="flex size-10 items-center justify-center rounded-full"
                style={{ backgroundColor: `${primaryColor}12` }}
              >
                <cat.icon
                  className="size-5"
                  style={{ color: primaryColor }}
                />
              </div>
              <span className="text-[10px] font-medium text-gray-600">
                {cat.label}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Recent Billers */}
      <div className="mt-5">
        <p className="text-sm font-semibold text-gray-900 mb-2">
          Recent Billers
        </p>
        <div className="space-y-2">
          {RECENT_BILLERS.map((biller) => (
            <div
              key={biller.name}
              className="flex items-center gap-3 rounded-xl border border-gray-200 p-3"
            >
              <div
                className="flex size-10 items-center justify-center rounded-full"
                style={{ backgroundColor: `${primaryColor}12` }}
              >
                <biller.icon
                  className="size-5"
                  style={{ color: primaryColor }}
                />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900 truncate">
                  {biller.name}
                </p>
                <p className="text-[10px] text-gray-400">{biller.account}</p>
              </div>
              <div className="text-right">
                <p className="text-sm font-semibold text-gray-900">
                  {biller.due}
                </p>
                <div className="flex items-center gap-0.5">
                  <Clock className="size-2.5 text-orange-400" />
                  <span className="text-[9px] text-orange-500">
                    Due {biller.dueDate}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Selected Biller Detail */}
      <div className="mt-5 rounded-xl border-2 p-4" style={{ borderColor: `${primaryColor}30` }}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Zap className="size-4" style={{ color: primaryColor }} />
            <span className="text-sm font-semibold text-gray-900">
              BESCOM - Electricity
            </span>
          </div>
          <ChevronRight className="size-4 text-gray-300" />
        </div>

        {/* Amount */}
        <div className="mt-3">
          <span className="text-xs text-gray-500">Amount</span>
          <div className="mt-1 flex items-baseline gap-1 rounded-xl border border-gray-200 px-4 py-2.5">
            <span className="text-lg font-bold text-gray-400">₹</span>
            <span className="text-xl font-bold text-gray-900">1,850</span>
          </div>
        </div>

        {/* Due date + Auto-pay */}
        <div className="mt-3 flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <Clock className="size-3 text-orange-400" />
            <span className="text-xs text-gray-500">Due: 05 Mar 2026</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-gray-500">Auto-pay</span>
            {/* Toggle ON */}
            <div
              className="h-5 w-9 rounded-full p-0.5"
              style={{ backgroundColor: primaryColor }}
            >
              <div className="ml-auto size-4 rounded-full bg-white shadow-sm" />
            </div>
          </div>
        </div>
      </div>

      {/* CTA */}
      <button
        className="mt-auto w-full rounded-xl py-3.5 text-sm font-semibold text-white shadow-md"
        style={{ backgroundColor: primaryColor }}
      >
        Pay Now
      </button>
    </div>
  );
}
