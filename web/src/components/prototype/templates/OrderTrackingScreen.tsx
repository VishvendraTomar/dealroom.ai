"use client";

import { Package, Check, Truck, MapPin, Clock } from "lucide-react";

interface OrderTrackingScreenProps {
  title?: string;
  primaryColor?: string;
  items?: unknown[];
  variant?: "mobile" | "desktop";
}

const STEPS = [
  { label: "Order Placed", time: "Feb 26, 10:32 AM", done: true, icon: Package },
  { label: "Confirmed", time: "Feb 26, 10:35 AM", done: true, icon: Check },
  { label: "Shipped", time: "Feb 27, 2:15 PM", done: true, icon: Truck },
  { label: "Delivered", time: "Expected Mar 1", done: false, icon: MapPin },
];

export function OrderTrackingScreen({
  title = "Track Order",
  primaryColor = "#3b82f6",
  variant = "mobile",
}: OrderTrackingScreenProps) {
  const desktop = variant === "desktop";

  return (
    <div className={`flex h-full flex-col overflow-y-auto ${desktop ? "px-8 pt-6 pb-4" : "px-5 pt-4 pb-4"}`}>
      <p className={`font-bold text-gray-900 ${desktop ? "text-xl" : "text-lg"}`}>{title}</p>

      {/* Order ID card */}
      <div className="mt-4 rounded-xl border border-gray-100 bg-gray-50 p-3.5">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[10px] font-medium text-gray-400 uppercase tracking-wide">Order ID</p>
            <p className="text-sm font-bold text-gray-900 mt-0.5">#ORD-2026-4851</p>
          </div>
          <div className="flex items-center gap-1.5">
            <Clock className="size-3.5 text-gray-400" />
            <span className="text-xs text-gray-500">ETA: Mar 1</span>
          </div>
        </div>
      </div>

      {/* Status stepper */}
      <div className="mt-6 ml-1">
        {STEPS.map((step, i) => {
          const Icon = step.icon;
          const isLast = i === STEPS.length - 1;
          return (
            <div key={step.label} className="flex gap-3.5">
              {/* Line + dot */}
              <div className="flex flex-col items-center">
                <div
                  className={`flex size-8 items-center justify-center rounded-full ${
                    step.done ? "text-white" : "border-2 border-dashed border-gray-300 text-gray-400"
                  }`}
                  style={step.done ? { backgroundColor: primaryColor } : undefined}
                >
                  <Icon className="size-4" />
                </div>
                {!isLast && (
                  <div
                    className={`w-0.5 flex-1 my-1 min-h-[28px] rounded ${
                      step.done && STEPS[i + 1].done ? "" : "border-l-2 border-dashed border-gray-200 w-0"
                    }`}
                    style={
                      step.done && STEPS[i + 1].done
                        ? { backgroundColor: primaryColor }
                        : undefined
                    }
                  />
                )}
              </div>
              {/* Content */}
              <div className={`pb-5 ${isLast ? "pb-0" : ""}`}>
                <p className={`text-sm font-semibold ${step.done ? "text-gray-900" : "text-gray-400"}`}>
                  {step.label}
                </p>
                <p className="text-xs text-gray-400 mt-0.5">{step.time}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Item preview */}
      <div className="mt-auto rounded-xl border border-gray-100 bg-white p-3 shadow-sm">
        <p className="text-xs font-medium text-gray-400 mb-2">Order Items</p>
        <div className="flex items-center gap-3">
          <div className="size-12 rounded-lg bg-gray-100 flex items-center justify-center">
            <Package className="size-5 text-gray-400" />
          </div>
          <div className="flex-1">
            <p className="text-sm font-medium text-gray-900">Wireless Headphones Pro</p>
            <p className="text-xs text-gray-500">Qty: 1 · $129.99</p>
          </div>
        </div>
      </div>
    </div>
  );
}
