"use client";

import { CreditCard, Tag, ShieldCheck } from "lucide-react";

interface PaymentScreenProps {
  title?: string;
  primaryColor?: string;
  items?: unknown[];
  variant?: "mobile" | "desktop";
}

export function PaymentScreen({
  title = "Payment",
  primaryColor = "#3b82f6",
  variant = "mobile",
}: PaymentScreenProps) {
  const desktop = variant === "desktop";
  return (
    <div className={`flex h-full flex-col overflow-y-auto ${desktop ? "px-8 pt-6 pb-4" : "px-5 pt-4 pb-4"}`}>
      <p className="text-lg font-bold text-gray-900">{title}</p>

      {/* Order summary */}
      <div className="mt-4 rounded-xl border border-gray-100 bg-gray-50 p-4">
        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">
          Order Summary
        </p>
        <div className="space-y-2">
          {[
            { label: "Yoga Session × 1", price: "$30.00" },
            { label: "Deep Tissue Massage × 1", price: "$85.00" },
          ].map((item) => (
            <div key={item.label} className="flex items-center justify-between">
              <span className="text-sm text-gray-700">{item.label}</span>
              <span className="text-sm font-medium text-gray-900">{item.price}</span>
            </div>
          ))}
          <div className="h-px bg-gray-200 my-1" />
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-gray-900">Total</span>
            <span className="text-base font-bold" style={{ color: primaryColor }}>
              $115.00
            </span>
          </div>
        </div>
      </div>

      {/* Payment method */}
      <div className="mt-5">
        <p className="text-sm font-semibold text-gray-900 mb-2">
          Payment Method
        </p>
        <div className="space-y-2">
          {[
            { label: "•••• 4242", sub: "Visa", selected: true },
            { label: "•••• 8888", sub: "Mastercard", selected: false },
          ].map((card) => (
            <div
              key={card.label}
              className={`flex items-center gap-3 rounded-xl border p-3 ${
                card.selected ? "border-2" : "border-gray-200"
              }`}
              style={card.selected ? { borderColor: primaryColor } : undefined}
            >
              <CreditCard
                className="size-5"
                style={{ color: card.selected ? primaryColor : "#9ca3af" }}
              />
              <div className="flex-1">
                <p className="text-sm font-medium text-gray-900">{card.label}</p>
                <p className="text-[11px] text-gray-500">{card.sub}</p>
              </div>
              {card.selected && (
                <div
                  className="size-5 rounded-full flex items-center justify-center"
                  style={{ backgroundColor: primaryColor }}
                >
                  <div className="size-2 rounded-full bg-white" />
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Promo code */}
      <div className="mt-4 flex items-center gap-2 rounded-xl border border-gray-200 px-3 py-2.5">
        <Tag className="size-4 text-gray-400" />
        <span className="flex-1 text-sm text-gray-400">Promo code</span>
        <button className="text-xs font-semibold" style={{ color: primaryColor }}>
          Apply
        </button>
      </div>

      {/* CTA */}
      <button
        className="mt-auto w-full rounded-xl py-3.5 text-sm font-semibold text-white shadow-md"
        style={{ backgroundColor: primaryColor }}
      >
        Pay $115.00
      </button>

      <div className="mt-2 flex items-center justify-center gap-1 text-[10px] text-gray-400">
        <ShieldCheck className="size-3" />
        Secured by Stripe
      </div>
    </div>
  );
}
