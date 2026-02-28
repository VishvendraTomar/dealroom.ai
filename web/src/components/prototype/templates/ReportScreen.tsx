"use client";

import { FileDown, TrendingUp, ArrowUpRight, Calendar } from "lucide-react";

interface ReportScreenProps {
  title?: string;
  primaryColor?: string;
  items?: unknown[];
  variant?: "mobile" | "desktop";
}

const KPI_DATA = [
  { label: "Total Sales", value: "$284.5K", change: "+12.3%", up: true },
  { label: "New Customers", value: "1,842", change: "+8.7%", up: true },
  { label: "Churn Rate", value: "2.4%", change: "-0.8%", up: true },
];

const TABLE_DATA = [
  { category: "Enterprise", revenue: "$128,400", orders: 42, growth: "+18%" },
  { category: "Pro Plan", revenue: "$86,200", orders: 156, growth: "+12%" },
  { category: "Starter", revenue: "$45,800", orders: 312, growth: "+5%" },
  { category: "Free Trial", revenue: "$0", orders: 1204, growth: "+42%" },
];

export function ReportScreen({
  title = "Monthly Report",
  primaryColor = "#3b82f6",
  variant = "mobile",
}: ReportScreenProps) {
  const desktop = variant === "desktop";

  return (
    <div className={`flex h-full flex-col overflow-y-auto ${desktop ? "px-8 pt-6 pb-4" : "px-5 pt-4 pb-2"}`}>
      <div className="flex items-center justify-between mb-1">
        <p className={`font-bold text-gray-900 ${desktop ? "text-xl" : "text-lg"}`}>{title}</p>
        <TrendingUp className="size-5" style={{ color: primaryColor }} />
      </div>

      {/* Date range picker */}
      <div className="flex items-center gap-2 mt-2 mb-4">
        <div className="flex items-center gap-1.5 rounded-lg border border-gray-200 px-2.5 py-1.5">
          <Calendar className="size-3 text-gray-400" />
          <span className="text-xs text-gray-600">Feb 1 – Feb 28, 2026</span>
        </div>
        <button
          className="flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-white"
          style={{ backgroundColor: primaryColor }}
        >
          <FileDown className="size-3" />
          Export
        </button>
      </div>

      {/* KPI cards */}
      <div className={`grid gap-2 mb-4 ${desktop ? "grid-cols-3" : "grid-cols-3"}`}>
        {KPI_DATA.map((kpi) => (
          <div key={kpi.label} className="rounded-xl border border-gray-100 bg-gray-50 p-3">
            <p className="text-[10px] text-gray-500 mb-1">{kpi.label}</p>
            <p className="text-sm font-bold text-gray-900">{kpi.value}</p>
            <div className="flex items-center gap-0.5 mt-1 text-[10px] font-medium text-emerald-600">
              <ArrowUpRight className="size-3" />
              {kpi.change}
            </div>
          </div>
        ))}
      </div>

      {/* Data table */}
      <div className="rounded-xl border border-gray-100 overflow-hidden">
        <div className="flex items-center justify-between bg-gray-50 px-3 py-2">
          <p className="text-xs font-semibold text-gray-700">Revenue by Category</p>
        </div>
        {/* Header */}
        <div
          className={`grid px-3 py-1.5 text-[10px] font-medium text-gray-400 uppercase tracking-wide border-b border-gray-50 ${
            desktop ? "grid-cols-4" : "grid-cols-3"
          }`}
        >
          <span>Category</span>
          <span>Revenue</span>
          {desktop && <span>Orders</span>}
          <span className="text-right">Growth</span>
        </div>
        {/* Rows */}
        {TABLE_DATA.map((row) => (
          <div
            key={row.category}
            className={`grid items-center px-3 py-2.5 border-t border-gray-50 ${
              desktop ? "grid-cols-4" : "grid-cols-3"
            }`}
          >
            <span className="text-xs font-medium text-gray-900">{row.category}</span>
            <span className="text-xs text-gray-700">{row.revenue}</span>
            {desktop && <span className="text-xs text-gray-500">{row.orders}</span>}
            <span className="text-xs font-medium text-emerald-600 text-right">{row.growth}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
