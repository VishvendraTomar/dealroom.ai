"use client";

import { Check, Clock, Phone, Star, Truck, UtensilsCrossed } from "lucide-react";

interface OrderStatusScreenProps {
  title?: string;
  primaryColor?: string;
  items?: unknown[];
  variant?: "mobile" | "desktop";
}

const STEPS = [
  { label: "Order Received", time: "10:32 AM", done: true, active: false, icon: Check },
  { label: "Preparing", time: "10:35 AM", done: true, active: true, icon: UtensilsCrossed },
  { label: "Out for Delivery", time: null, done: false, active: false, icon: Truck },
  { label: "Delivered", time: null, done: false, active: false, icon: Check },
];

const ORDER_ITEMS = [
  { name: "Paneer Butter Masala", qty: 1, price: 280 },
  { name: "Chicken Biryani", qty: 1, price: 350 },
];

export function OrderStatusScreen({
  title = "Order Status",
  primaryColor = "#e23744",
  variant = "mobile",
}: OrderStatusScreenProps) {
  const desktop = variant === "desktop";
  return (
    <div className={`flex h-full flex-col overflow-y-auto ${desktop ? "px-8 pt-6 pb-4" : "px-5 pt-4 pb-2"}`}>
      <p className={`font-bold text-gray-900 ${desktop ? "text-xl" : "text-lg"}`}>{title}</p>

      {/* Restaurant info */}
      <div className="mt-3 flex items-center gap-2">
        <div
          className="size-10 rounded-lg flex items-center justify-center"
          style={{ backgroundColor: `${primaryColor}15` }}
        >
          <UtensilsCrossed className="size-5" style={{ color: primaryColor }} />
        </div>
        <div className="flex-1">
          <p className="text-sm font-semibold text-gray-900">The Spice Garden</p>
          <span className="flex items-center gap-0.5 text-xs text-gray-500">
            <Star className="size-3 fill-amber-500 text-amber-500" /> 4.3
          </span>
        </div>
      </div>

      {/* Estimated time */}
      <div className="mt-4 rounded-xl border border-gray-100 bg-gray-50 p-4 text-center">
        <p className="text-xs font-medium text-gray-400 uppercase tracking-wide">Estimated Delivery</p>
        <p className="mt-1 text-2xl font-bold text-gray-900">25-30 min</p>
        <div className="mt-2 flex items-center justify-center gap-1 text-xs text-gray-400">
          <Clock className="size-3" /> Arriving by 11:02 AM
        </div>
      </div>

      {/* Preparation stepper */}
      <div className="mt-5 ml-1">
        {STEPS.map((step, i) => {
          const Icon = step.icon;
          const isLast = i === STEPS.length - 1;
          return (
            <div key={step.label} className="flex gap-3.5">
              <div className="flex flex-col items-center">
                <div
                  className={`flex size-8 items-center justify-center rounded-full ${
                    step.done
                      ? "text-white"
                      : "border-2 border-dashed border-gray-300 text-gray-400"
                  } ${step.active ? "ring-4 ring-opacity-30" : ""}`}
                  style={
                    step.done
                      ? {
                          backgroundColor: primaryColor,
                          ...(step.active
                            ? { boxShadow: `0 0 0 4px ${primaryColor}30` }
                            : {}),
                        }
                      : undefined
                  }
                >
                  <Icon className="size-4" />
                </div>
                {!isLast && (
                  <div
                    className={`w-0.5 flex-1 my-1 min-h-[20px] rounded ${
                      step.done && STEPS[i + 1].done
                        ? ""
                        : "border-l-2 border-dashed border-gray-200 w-0"
                    }`}
                    style={
                      step.done && STEPS[i + 1].done
                        ? { backgroundColor: primaryColor }
                        : undefined
                    }
                  />
                )}
              </div>
              <div className={isLast ? "pb-0" : "pb-4"}>
                <p
                  className={`text-sm font-semibold ${
                    step.done ? "text-gray-900" : "text-gray-400"
                  }`}
                >
                  {step.label}
                </p>
                {step.time && (
                  <p className="text-xs text-gray-400 mt-0.5">{step.time}</p>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Order items */}
      <div className="mt-5 rounded-xl border border-gray-100 bg-white p-3">
        <p className="text-xs font-medium text-gray-400 mb-2">Order Items</p>
        <div className="space-y-2">
          {ORDER_ITEMS.map((item, i) => (
            <div key={i} className="flex items-center justify-between text-sm">
              <span className="text-gray-700">
                {item.name} x{item.qty}
              </span>
              <span className="font-medium text-gray-900">₹{item.price}</span>
            </div>
          ))}
          <div className="h-px bg-gray-100 my-1" />
          <div className="flex items-center justify-between text-sm">
            <span className="text-gray-500">Delivery Fee</span>
            <span className="font-medium text-gray-900">₹40</span>
          </div>
          <div className="flex items-center justify-between text-sm font-bold">
            <span className="text-gray-900">Total</span>
            <span style={{ color: primaryColor }}>₹670</span>
          </div>
        </div>
      </div>

      {/* Contact buttons */}
      <div className="mt-auto flex gap-2 pt-3">
        <button className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-gray-200 py-2.5 text-xs font-medium text-gray-700">
          <Phone className="size-3.5" /> Restaurant
        </button>
        <button
          className="flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-medium text-white"
          style={{ backgroundColor: primaryColor }}
        >
          <Phone className="size-3.5" /> Delivery Partner
        </button>
      </div>
    </div>
  );
}
