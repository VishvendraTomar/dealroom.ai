"use client";

import { Search, ScanLine, Package, AlertTriangle, ArrowLeftRight } from "lucide-react";

interface WarehouseScreenProps {
  title?: string;
  primaryColor?: string;
  items?: unknown[];
  variant?: "mobile" | "desktop";
}

const STOCK_ITEMS = [
  { name: "iPhone 15 128GB", sku: "SKU-4521", qty: 342, status: "green" as const },
  { name: "Nike Air Max 270", sku: "SKU-2198", qty: 8, status: "red" as const, tag: "Low Stock" },
  { name: "Samsung Galaxy S24", sku: "SKU-3102", qty: 156, status: "green" as const },
  { name: "Sony WH-1000XM5", sku: "SKU-1456", qty: 12, status: "yellow" as const },
  { name: "Levi's 511 Slim", sku: "SKU-5601", qty: 0, status: "red" as const, tag: "Out of Stock" },
];

const STATUS_COLORS = {
  green: { bg: "bg-green-50", text: "text-green-700", dot: "bg-green-500" },
  yellow: { bg: "bg-yellow-50", text: "text-yellow-700", dot: "bg-yellow-500" },
  red: { bg: "bg-red-50", text: "text-red-700", dot: "bg-red-500" },
};

export function WarehouseScreen({
  title = "Warehouse - BLR-01",
  primaryColor = "#3b82f6",
  variant = "mobile",
}: WarehouseScreenProps) {
  const desktop = variant === "desktop";

  return (
    <div className={`flex h-full flex-col overflow-y-auto ${desktop ? "px-8 pt-6 pb-4" : "px-5 pt-4 pb-2"}`}>
      <p className={`font-bold text-gray-900 ${desktop ? "text-xl" : "text-lg"}`}>{title}</p>

      {/* Search bar + scan button */}
      <div className="mt-3 flex gap-2">
        <div className="flex flex-1 items-center gap-2 rounded-xl border border-gray-200 bg-gray-50 px-3 py-2">
          <Search className="size-4 text-gray-400" />
          <span className="text-xs text-gray-400">Search SKU or product...</span>
        </div>
        <button
          className="flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium text-white"
          style={{ backgroundColor: primaryColor }}
        >
          <ScanLine className="size-3.5" />
          Scan
        </button>
      </div>

      {/* Inventory stats */}
      <div className={`mt-4 grid gap-2 ${desktop ? "grid-cols-3" : "grid-cols-3"}`}>
        {[
          { label: "Total SKUs", value: "2,450", icon: Package, color: primaryColor },
          { label: "Low Stock", value: "23", icon: AlertTriangle, color: "#ef4444" },
          { label: "In Transit", value: "45", icon: ArrowLeftRight, color: "#f59e0b" },
        ].map((stat) => (
          <div
            key={stat.label}
            className="flex flex-col items-center rounded-xl border border-gray-100 bg-gray-50 py-2.5"
          >
            <stat.icon className="size-3.5 mb-1" style={{ color: stat.color }} />
            <span className="text-sm font-bold text-gray-900">{stat.value}</span>
            <span className="text-[9px] text-gray-500">{stat.label}</span>
          </div>
        ))}
      </div>

      {/* Stock level list */}
      <div className="mt-4">
        <p className="text-sm font-semibold text-gray-900 mb-2">Stock Levels</p>
        <div className="space-y-2">
          {STOCK_ITEMS.map((item) => {
            const colors = STATUS_COLORS[item.status];
            return (
              <div
                key={item.sku}
                className="flex items-center gap-3 rounded-xl border border-gray-100 bg-white p-3"
              >
                <div className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${colors.bg}`}>
                  <Package className={`size-4 ${colors.text}`} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 truncate">{item.name}</p>
                  <p className="text-[10px] text-gray-400">{item.sku}</p>
                </div>
                <div className="flex flex-col items-end gap-0.5">
                  <div className="flex items-center gap-1.5">
                    <div className={`size-1.5 rounded-full ${colors.dot}`} />
                    <span className={`text-xs font-semibold ${colors.text}`}>
                      {item.qty}
                    </span>
                  </div>
                  {item.tag && (
                    <span className={`text-[9px] font-medium px-1.5 py-0.5 rounded ${colors.bg} ${colors.text}`}>
                      {item.tag}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Transfer stock button */}
      <div className="mt-auto pt-3">
        <button
          className="w-full flex items-center justify-center gap-2 rounded-xl py-3 text-sm font-semibold text-white"
          style={{ backgroundColor: primaryColor }}
        >
          <ArrowLeftRight className="size-4" />
          Transfer Stock
        </button>
      </div>
    </div>
  );
}
