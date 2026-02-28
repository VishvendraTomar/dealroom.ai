"use client";

import { TrendingUp, ArrowUpRight, ArrowDownLeft, BarChart3 } from "lucide-react";

interface InvestmentDashboardScreenProps {
  title?: string;
  primaryColor?: string;
  items?: unknown[];
  variant?: "mobile" | "desktop";
}

const ALLOCATION = [
  { label: "Equity", pct: 60, color: "#3b82f6" },
  { label: "Debt", pct: 25, color: "#10b981" },
  { label: "Gold", pct: 10, color: "#f59e0b" },
  { label: "Cash", pct: 5, color: "#6b7280" },
];

const HOLDINGS = [
  { name: "HDFC Bank", type: "Stock", value: "₹2,340", change: "+3.2%", up: true },
  { name: "Nifty 50 Index", type: "Index Fund", value: "₹1,890", change: "+1.8%", up: true },
  { name: "SBI Blue Chip", type: "Mutual Fund", value: "₹3,200", change: "-0.5%", up: false },
  { name: "Gold ETF", type: "ETF", value: "₹850", change: "+8.1%", up: true },
];

export function InvestmentDashboardScreen({
  title = "Investments",
  primaryColor = "#3b82f6",
  variant = "mobile",
}: InvestmentDashboardScreenProps) {
  const desktop = variant === "desktop";
  return (
    <div
      className={`flex h-full flex-col overflow-y-auto ${desktop ? "px-8 pt-6 pb-4" : "px-5 pt-4 pb-2"}`}
    >
      <p className="text-lg font-bold text-gray-900">{title}</p>

      {/* Portfolio Value Card */}
      <div
        className="mt-3 rounded-2xl p-4 text-white shadow-md"
        style={{ backgroundColor: primaryColor }}
      >
        <div className="flex items-center gap-2">
          <BarChart3 className="size-4 opacity-80" />
          <span className="text-xs opacity-80">Portfolio Value</span>
        </div>
        <p className="mt-2 text-2xl font-bold">₹8,45,230</p>
        <div className="mt-1 flex items-center gap-1.5">
          <TrendingUp className="size-3 opacity-90" />
          <span className="text-xs font-medium opacity-90">
            +12.4% (₹93,200)
          </span>
        </div>
      </div>

      {/* Allocation Bars */}
      <div className="mt-5">
        <p className="text-sm font-semibold text-gray-900 mb-2">
          Asset Allocation
        </p>
        {/* Combined bar */}
        <div className="flex h-3 w-full overflow-hidden rounded-full">
          {ALLOCATION.map((a) => (
            <div
              key={a.label}
              style={{ width: `${a.pct}%`, backgroundColor: a.color }}
            />
          ))}
        </div>
        {/* Legend */}
        <div
          className={`mt-2 grid gap-2 ${desktop ? "grid-cols-4" : "grid-cols-2"}`}
        >
          {ALLOCATION.map((a) => (
            <div key={a.label} className="flex items-center gap-1.5">
              <div
                className="size-2.5 rounded-full"
                style={{ backgroundColor: a.color }}
              />
              <span className="text-[10px] text-gray-600">
                {a.label} {a.pct}%
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Holdings */}
      <div className="mt-5">
        <div className="flex items-center justify-between">
          <p className="text-sm font-semibold text-gray-900">Holdings</p>
          <button
            className="text-xs font-medium"
            style={{ color: primaryColor }}
          >
            View All
          </button>
        </div>
        <div className="mt-2 space-y-1">
          {HOLDINGS.map((h) => (
            <div
              key={h.name}
              className="flex items-center gap-3 rounded-xl px-3 py-2.5 hover:bg-gray-50"
            >
              <div
                className="flex size-9 items-center justify-center rounded-full"
                style={{ backgroundColor: `${primaryColor}12` }}
              >
                <TrendingUp
                  className="size-4"
                  style={{ color: primaryColor }}
                />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900 truncate">
                  {h.name}
                </p>
                <p className="text-[10px] text-gray-400">{h.type}</p>
              </div>
              <div className="text-right">
                <p className="text-sm font-semibold text-gray-900">{h.value}</p>
                <div className="flex items-center justify-end gap-0.5">
                  {h.up ? (
                    <ArrowUpRight className="size-2.5 text-green-500" />
                  ) : (
                    <ArrowDownLeft className="size-2.5 text-red-500" />
                  )}
                  <span
                    className={`text-[10px] font-medium ${h.up ? "text-green-600" : "text-red-500"}`}
                  >
                    {h.change}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* CTA */}
      <button
        className="mt-auto w-full rounded-xl py-3.5 text-sm font-semibold text-white shadow-md"
        style={{ backgroundColor: primaryColor }}
      >
        Start SIP
      </button>
    </div>
  );
}
