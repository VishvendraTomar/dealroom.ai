"use client";

import {
  Package,
  TrendingUp,
  AlertTriangle,
  Truck,
  RotateCcw,
  Plus,
  Eye,
  MoreHorizontal,
} from "lucide-react";

interface SellerDashboardScreenProps {
  title?: string;
  primaryColor?: string;
  items?: unknown[];
  variant?: "mobile" | "desktop";
}

const METRICS = [
  { label: "Today's Orders", value: "24", icon: Package, trend: null, trendColor: "" },
  { label: "Revenue", value: "₹1,84,500", icon: TrendingUp, trend: "+12%", trendColor: "text-green-600" },
  { label: "Pending Shipments", value: "8", icon: Truck, trend: null, trendColor: "", highlight: "amber" },
  { label: "Returns", value: "2", icon: RotateCcw, trend: null, trendColor: "" },
];

const RECENT_ORDERS = [
  { id: "#ORD-5012", customer: "Rahul Sharma", amount: "₹8,999", status: "Processing", statusColor: "#f59e0b", statusBg: "#fef3c7" },
  { id: "#ORD-5011", customer: "Neha Gupta", amount: "₹24,990", status: "Shipped", statusColor: "#3b82f6", statusBg: "#dbeafe" },
  { id: "#ORD-5010", customer: "Amit Patel", amount: "₹2,499", status: "Delivered", statusColor: "#16a34a", statusBg: "#dcfce7" },
  { id: "#ORD-5009", customer: "Priya Singh", amount: "₹4,800", status: "Processing", statusColor: "#f59e0b", statusBg: "#fef3c7" },
];

export function SellerDashboardScreen({
  title = "Seller Dashboard",
  primaryColor = "#3b82f6",
  variant = "mobile",
}: SellerDashboardScreenProps) {
  const desktop = variant === "desktop";

  return (
    <div
      className={`flex h-full flex-col overflow-y-auto ${desktop ? "px-8 pt-6 pb-4" : "px-5 pt-4 pb-2"}`}
    >
      {/* Greeting */}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs text-gray-500">Welcome back,</p>
          <p
            className={`font-bold text-gray-900 ${desktop ? "text-xl" : "text-lg"}`}
          >
            {title === "Seller Dashboard" ? "Hi, TechStore India" : title}
          </p>
        </div>
        <button className="flex size-8 items-center justify-center rounded-full bg-gray-100">
          <MoreHorizontal className="size-4 text-gray-500" />
        </button>
      </div>

      {/* Metric Cards */}
      <div
        className={`mt-4 grid gap-2.5 ${desktop ? "grid-cols-4" : "grid-cols-2"}`}
      >
        {METRICS.map((metric) => {
          const Icon = metric.icon;
          return (
            <div
              key={metric.label}
              className={`rounded-xl border p-3 ${
                metric.highlight === "amber"
                  ? "border-amber-200 bg-amber-50"
                  : "border-gray-100 bg-white"
              }`}
            >
              <div className="flex items-center justify-between">
                <Icon
                  className="size-4"
                  style={{
                    color:
                      metric.highlight === "amber"
                        ? "#f59e0b"
                        : primaryColor,
                  }}
                />
                {metric.trend && (
                  <span
                    className={`text-[10px] font-semibold ${metric.trendColor}`}
                  >
                    {metric.trend}
                  </span>
                )}
              </div>
              <p className="mt-2 text-lg font-bold text-gray-900">
                {metric.value}
              </p>
              <p className="text-[10px] text-gray-500">{metric.label}</p>
            </div>
          );
        })}
      </div>

      {/* Alert Banner */}
      <div className="mt-4 flex items-center gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5">
        <AlertTriangle className="size-4 shrink-0 text-amber-500" />
        <p className="text-xs font-medium text-amber-700">
          3 products low on stock
        </p>
        <button
          className="ml-auto text-[10px] font-semibold"
          style={{ color: primaryColor }}
        >
          View
        </button>
      </div>

      {/* Recent Orders Table */}
      <div className="mt-4">
        <div className="flex items-center justify-between">
          <p className="text-sm font-semibold text-gray-900">Recent Orders</p>
          <button
            className="text-xs font-medium"
            style={{ color: primaryColor }}
          >
            View All
          </button>
        </div>
        <div className="mt-2 rounded-xl border border-gray-100 overflow-hidden">
          {/* Table Header */}
          <div className="grid grid-cols-4 gap-2 bg-gray-50 px-3 py-2">
            <span className="text-[10px] font-semibold text-gray-500 uppercase">
              Order
            </span>
            <span className="text-[10px] font-semibold text-gray-500 uppercase">
              Customer
            </span>
            <span className="text-[10px] font-semibold text-gray-500 uppercase text-right">
              Amount
            </span>
            <span className="text-[10px] font-semibold text-gray-500 uppercase text-right">
              Status
            </span>
          </div>
          {/* Table Rows */}
          {RECENT_ORDERS.map((order) => (
            <div
              key={order.id}
              className="grid grid-cols-4 gap-2 border-t border-gray-50 px-3 py-2.5 items-center"
            >
              <span className="text-xs font-medium text-gray-900">
                {order.id}
              </span>
              <span className="text-xs text-gray-600 truncate">
                {order.customer}
              </span>
              <span className="text-xs font-semibold text-gray-900 text-right">
                {order.amount}
              </span>
              <div className="flex justify-end">
                <span
                  className="rounded-full px-2 py-0.5 text-[9px] font-semibold"
                  style={{
                    backgroundColor: order.statusBg,
                    color: order.statusColor,
                  }}
                >
                  {order.status}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Quick Actions */}
      <div className={`mt-4 flex gap-2.5 ${desktop ? "" : ""}`}>
        <button
          className="flex flex-1 items-center justify-center gap-1.5 rounded-xl py-3 text-xs font-semibold text-white"
          style={{ backgroundColor: primaryColor }}
        >
          <Plus className="size-3.5" />
          Add Product
        </button>
        <button className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-gray-200 py-3 text-xs font-semibold text-gray-700">
          <Eye className="size-3.5" />
          View Reports
        </button>
      </div>
    </div>
  );
}
