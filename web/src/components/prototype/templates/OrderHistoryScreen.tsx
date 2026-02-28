"use client";

import { Package, Truck, Check, RotateCcw, ChevronRight, Eye } from "lucide-react";

interface OrderHistoryScreenProps {
  title?: string;
  primaryColor?: string;
  items?: unknown[];
  variant?: "mobile" | "desktop";
}

const TABS = ["All", "Delivered", "In Transit", "Returned"];

const ORDERS = [
  {
    id: "#ORD-4521",
    status: "Shipped",
    statusColor: "#3b82f6",
    statusBg: "#dbeafe",
    icon: Truck,
    items: "Nike Air Max + 1 more",
    itemCount: 2,
    amount: "9,498",
    date: "Arriving Feb 28",
    actions: ["Track"],
  },
  {
    id: "#ORD-4489",
    status: "Delivered",
    statusColor: "#16a34a",
    statusBg: "#dcfce7",
    icon: Check,
    items: "Sony WH-1000XM5",
    itemCount: 1,
    amount: "24,990",
    date: "Delivered Feb 20",
    actions: ["Reorder", "Return"],
  },
  {
    id: "#ORD-4350",
    status: "Returned",
    statusColor: "#6b7280",
    statusBg: "#f3f4f6",
    icon: RotateCcw,
    items: "iPhone 15 Case",
    itemCount: 1,
    amount: "499",
    date: "Refund Processed",
    actions: [],
  },
];

export function OrderHistoryScreen({
  title = "My Orders",
  primaryColor = "#3b82f6",
  variant = "mobile",
}: OrderHistoryScreenProps) {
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

      {/* Filter Tabs */}
      <div className="mt-3 flex gap-1 rounded-xl bg-gray-100 p-1">
        {TABS.map((tab, i) => (
          <button
            key={tab}
            className={`flex-1 rounded-lg px-2 py-1.5 text-[11px] font-medium ${
              i === 0
                ? "bg-white text-gray-900 shadow-sm"
                : "text-gray-500"
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Order Cards */}
      <div className="mt-4 space-y-3">
        {ORDERS.map((order) => {
          const StatusIcon = order.icon;
          return (
            <div
              key={order.id}
              className="rounded-xl border border-gray-100 bg-white p-4 shadow-sm"
            >
              {/* Order Header */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-gray-900">
                    Order {order.id}
                  </span>
                </div>
                <span
                  className="flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold"
                  style={{
                    backgroundColor: order.statusBg,
                    color: order.statusColor,
                  }}
                >
                  <StatusIcon className="size-3" />
                  {order.status}
                </span>
              </div>

              {/* Item Preview */}
              <div className="mt-3 flex items-center gap-3">
                <div className="flex gap-1.5">
                  {Array.from({ length: Math.min(order.itemCount, 2) }).map(
                    (_, i) => (
                      <div
                        key={i}
                        className="flex size-10 items-center justify-center rounded-lg bg-gray-100"
                      >
                        <Package className="size-4 text-gray-400" />
                      </div>
                    )
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 truncate">
                    {order.items}
                  </p>
                  <p className="text-xs text-gray-500">
                    ₹{order.amount}
                  </p>
                </div>
              </div>

              {/* Date & Actions */}
              <div className="mt-3 flex items-center justify-between border-t border-gray-50 pt-3">
                <span className="text-[11px] text-gray-400">
                  {order.date}
                </span>
                <div className="flex gap-2">
                  {order.actions.map((action) => (
                    <button
                      key={action}
                      className={`flex items-center gap-1 rounded-lg px-3 py-1.5 text-[11px] font-semibold ${
                        action === "Track"
                          ? "text-white"
                          : action === "Return"
                            ? "border border-gray-200 text-gray-600"
                            : "text-white"
                      }`}
                      style={
                        action === "Track" || action === "Reorder"
                          ? { backgroundColor: primaryColor }
                          : undefined
                      }
                    >
                      {action === "Track" && <Eye className="size-3" />}
                      {action === "Reorder" && (
                        <ChevronRight className="size-3" />
                      )}
                      {action === "Return" && (
                        <RotateCcw className="size-3" />
                      )}
                      {action}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
