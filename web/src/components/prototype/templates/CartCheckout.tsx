"use client";

import { Minus, Plus, X, Tag, ShieldCheck } from "lucide-react";

interface CartCheckoutProps {
  title?: string;
  primaryColor?: string;
  items?: unknown[];
  variant?: "mobile" | "desktop";
}

const CART_ITEMS = [
  { name: "Premium Yoga Mat", variant: "Blue • Standard", price: 49.99, qty: 1 },
  { name: "Resistance Bands Set", variant: "Multi-color • 5 Pack", price: 24.99, qty: 2 },
  { name: "Water Bottle", variant: "Black • 750ml", price: 19.99, qty: 1 },
];

export function CartCheckout({
  title = "Your Cart",
  primaryColor = "#3b82f6",
  variant = "mobile",
}: CartCheckoutProps) {
  const desktop = variant === "desktop";
  const subtotal = CART_ITEMS.reduce((sum, item) => sum + item.price * item.qty, 0);
  const shipping = 5.99;
  const total = subtotal + shipping;

  return (
    <div className={`flex h-full flex-col overflow-y-auto ${desktop ? "px-8 pt-6 pb-4" : "px-5 pt-4 pb-4"}`}>
      <div className="flex items-center justify-between mb-4">
        <p className={`font-bold text-gray-900 ${desktop ? "text-xl" : "text-lg"}`}>{title}</p>
        <span className="text-sm text-gray-500">{CART_ITEMS.length} items</span>
      </div>

      {/* Cart items */}
      <div className="space-y-3">
        {CART_ITEMS.map((item, i) => (
          <div key={i} className="flex gap-3 rounded-xl border border-gray-100 bg-white p-3">
            {/* Thumbnail */}
            <div
              className="size-14 shrink-0 rounded-lg flex items-center justify-center"
              style={{ backgroundColor: `${primaryColor}10` }}
            >
              <span className="text-lg font-bold" style={{ color: primaryColor }}>
                {item.name.charAt(0)}
              </span>
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-gray-900 truncate">{item.name}</p>
                  <p className="text-[11px] text-gray-500">{item.variant}</p>
                </div>
                <button className="shrink-0 p-0.5">
                  <X className="size-3.5 text-gray-400" />
                </button>
              </div>
              <div className="flex items-center justify-between mt-2">
                <div className="flex items-center border border-gray-200 rounded-md">
                  <button className="px-2 py-1">
                    <Minus className="size-3 text-gray-500" />
                  </button>
                  <span className="px-2 text-xs font-medium text-gray-900 border-x border-gray-200">{item.qty}</span>
                  <button className="px-2 py-1">
                    <Plus className="size-3 text-gray-500" />
                  </button>
                </div>
                <span className="text-sm font-semibold text-gray-900">
                  ${(item.price * item.qty).toFixed(2)}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Promo code */}
      <div className="mt-4 flex items-center gap-2 rounded-xl border border-gray-200 px-3 py-2.5">
        <Tag className="size-4 text-gray-400" />
        <span className="flex-1 text-sm text-gray-400">Promo code</span>
        <button className="text-xs font-semibold" style={{ color: primaryColor }}>Apply</button>
      </div>

      {/* Order summary */}
      <div className="mt-4 rounded-xl border border-gray-100 bg-gray-50 p-4">
        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">
          Order Summary
        </p>
        <div className="space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-gray-600">Subtotal</span>
            <span className="font-medium text-gray-900">${subtotal.toFixed(2)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-600">Shipping</span>
            <span className="font-medium text-gray-900">${shipping.toFixed(2)}</span>
          </div>
          <div className="h-px bg-gray-200 my-1" />
          <div className="flex justify-between">
            <span className="font-semibold text-gray-900">Total</span>
            <span className="text-lg font-bold" style={{ color: primaryColor }}>
              ${total.toFixed(2)}
            </span>
          </div>
        </div>
      </div>

      {/* CTA */}
      <button
        className="mt-auto w-full rounded-xl py-3.5 text-sm font-semibold text-white shadow-md"
        style={{ backgroundColor: primaryColor }}
      >
        Proceed to Checkout
      </button>
      <div className="mt-2 flex items-center justify-center gap-1 text-[10px] text-gray-400">
        <ShieldCheck className="size-3" />
        Secure checkout
      </div>
    </div>
  );
}
