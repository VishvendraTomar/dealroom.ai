"use client";

import { TrendingUp, TrendingDown, Users, DollarSign, ShoppingBag, BarChart3, MoreHorizontal } from "lucide-react";

interface AdminDashboardProps {
  title?: string;
  primaryColor?: string;
  items?: unknown[];
  variant?: "mobile" | "desktop";
}

const METRICS = [
  { label: "Revenue", value: "$48.2K", change: "+12.5%", up: true, icon: DollarSign },
  { label: "Users", value: "2,847", change: "+8.2%", up: true, icon: Users },
  { label: "Orders", value: "384", change: "-3.1%", up: false, icon: ShoppingBag },
  { label: "Conversion", value: "3.2%", change: "+0.4%", up: true, icon: BarChart3 },
];

const TABLE_DATA = [
  { name: "Enterprise Plan", status: "Active", amount: "$12,400", statusColor: "#10b981" },
  { name: "Pro Subscription", status: "Active", amount: "$8,200", statusColor: "#10b981" },
  { name: "Team License", status: "Pending", amount: "$5,600", statusColor: "#f59e0b" },
  { name: "Starter Plan", status: "Active", amount: "$3,100", statusColor: "#10b981" },
  { name: "Trial Account", status: "Expired", amount: "$0", statusColor: "#ef4444" },
];

export function AdminDashboard({
  title = "Dashboard",
  primaryColor = "#3b82f6",
  variant = "mobile",
}: AdminDashboardProps) {
  const desktop = variant === "desktop";

  return (
    <div className={`flex h-full flex-col overflow-y-auto ${desktop ? "px-8 pt-6 pb-4" : "px-5 pt-4 pb-2"}`}>
      <div className="flex items-center justify-between mb-4">
        <p className={`font-bold text-gray-900 ${desktop ? "text-xl" : "text-lg"}`}>{title}</p>
        <button className="text-xs font-medium" style={{ color: primaryColor }}>
          View Reports
        </button>
      </div>

      {/* Metric cards */}
      <div className={`grid gap-2 ${desktop ? "grid-cols-4" : "grid-cols-2"}`}>
        {METRICS.map((metric) => {
          const Icon = metric.icon;
          return (
            <div key={metric.label} className="rounded-xl border border-gray-100 bg-white p-3">
              <div className="flex items-center justify-between mb-2">
                <div
                  className="flex size-7 items-center justify-center rounded-lg"
                  style={{ backgroundColor: `${primaryColor}12` }}
                >
                  <Icon className="size-3.5" style={{ color: primaryColor }} />
                </div>
                <div className={`flex items-center gap-0.5 text-[10px] font-medium ${
                  metric.up ? "text-emerald-600" : "text-red-500"
                }`}>
                  {metric.up ? <TrendingUp className="size-3" /> : <TrendingDown className="size-3" />}
                  {metric.change}
                </div>
              </div>
              <p className="text-base font-bold text-gray-900">{metric.value}</p>
              <p className="text-[10px] text-gray-500">{metric.label}</p>
            </div>
          );
        })}
      </div>

      {/* Data table */}
      <div className="mt-4">
        <div className="flex items-center justify-between mb-2">
          <p className="text-sm font-semibold text-gray-900">Recent Transactions</p>
          <MoreHorizontal className="size-4 text-gray-400" />
        </div>
        <div className="rounded-xl border border-gray-100 overflow-hidden">
          {/* Table header */}
          <div className={`grid bg-gray-50 px-3 py-2 text-[10px] font-medium text-gray-500 uppercase tracking-wide ${
            desktop ? "grid-cols-4" : "grid-cols-3"
          }`}>
            <span>Name</span>
            <span>Status</span>
            {desktop && <span>Date</span>}
            <span className="text-right">Amount</span>
          </div>
          {/* Table rows */}
          {TABLE_DATA.map((row, i) => (
            <div
              key={i}
              className={`grid items-center px-3 py-2.5 border-t border-gray-50 ${
                desktop ? "grid-cols-4" : "grid-cols-3"
              }`}
            >
              <span className="text-sm text-gray-900 font-medium truncate pr-2">{row.name}</span>
              <span className="flex items-center gap-1">
                <span className="size-1.5 rounded-full" style={{ backgroundColor: row.statusColor }} />
                <span className="text-xs text-gray-600">{row.status}</span>
              </span>
              {desktop && (
                <span className="text-xs text-gray-500">
                  {["Jan 15", "Jan 14", "Jan 13", "Jan 12", "Jan 10"][i]}
                </span>
              )}
              <span className="text-sm font-medium text-gray-900 text-right">{row.amount}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Quick actions */}
      <div className="mt-4 flex gap-2">
        {["Add User", "Export", "Settings"].map((action) => (
          <button
            key={action}
            className="flex-1 rounded-lg border border-gray-200 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50"
          >
            {action}
          </button>
        ))}
      </div>
    </div>
  );
}
