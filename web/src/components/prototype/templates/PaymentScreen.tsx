"use client";

import { CreditCard, Tag, ShieldCheck, Smartphone } from "lucide-react";

/* eslint-disable @typescript-eslint/no-explicit-any */
interface PaymentScreenProps {
  title?: string;
  primaryColor?: string;
  items?: unknown[];
  variant?: "mobile" | "desktop";
  projectName?: string;
  clientName?: string;
  industry?: string;
  appName?: string;
  appType?: string;
  customData?: Record<string, any>;
  onNavigate?: (target: string) => void;
  [key: string]: unknown;
}

function detectIndustry(industry?: string, projectName?: string): string {
  const check = [industry, projectName].filter(Boolean).join(" ").toLowerCase();
  if (check.match(/health|hospital|medical|clinic|doctor/)) return "healthcare";
  if (check.match(/ecommerce|shop|store|mart|retail/)) return "ecommerce";
  if (check.match(/food|restaurant/)) return "food";
  if (check.match(/travel|hotel|flight/)) return "travel";
  if (check.match(/edu|learn|school|course/)) return "education";
  return "";
}

const INDUSTRY_ORDERS: Record<string, { items: any[]; total: string; paymentLabel: string; securedBy: string }> = {
  healthcare: {
    items: [
      { label: "Consultation · Dr. Sharma", price: "₹800" },
      { label: "ECG Report", price: "₹500" },
    ],
    total: "₹1,300",
    paymentLabel: "Pay ₹1,300",
    securedBy: "Secured & HIPAA Compliant",
  },
  ecommerce: {
    items: [
      { label: "Nike Air Max 270 × 1", price: "₹8,999" },
      { label: "Delivery Charges", price: "FREE" },
    ],
    total: "₹8,999",
    paymentLabel: "Place Order · ₹8,999",
    securedBy: "Secured by Razorpay",
  },
  food: {
    items: [
      { label: "Paneer Butter Masala × 1", price: "₹280" },
      { label: "Butter Naan × 2", price: "₹60" },
      { label: "Delivery Fee", price: "₹30" },
    ],
    total: "₹370",
    paymentLabel: "Pay ₹370",
    securedBy: "Secure Payment",
  },
  travel: {
    items: [
      { label: "IndiGo 6E-234 BLR→BOM", price: "₹4,250" },
      { label: "Convenience Fee", price: "₹249" },
    ],
    total: "₹4,499",
    paymentLabel: "Pay ₹4,499",
    securedBy: "PCI DSS Compliant",
  },
  education: {
    items: [
      { label: "CS101 - Data Structures", price: "₹4,999" },
      { label: "Certificate (included)", price: "₹0" },
    ],
    total: "₹4,999",
    paymentLabel: "Pay ₹4,999",
    securedBy: "Secured by Stripe",
  },
};

const FALLBACK_ORDER = {
  items: [
    { label: "Service Booking × 1", price: "$85.00" },
    { label: "Tax", price: "$7.65" },
  ],
  total: "$92.65",
  paymentLabel: "Pay $92.65",
  securedBy: "Secured by Stripe",
};

export function PaymentScreen({
  title,
  primaryColor = "#3b82f6",
  variant = "mobile",
  projectName,
  industry,
  customData,
  onNavigate,
}: PaymentScreenProps) {
  const desktop = variant === "desktop";
  const detected = detectIndustry(industry, projectName);
  const defaults = INDUSTRY_ORDERS[detected] || FALLBACK_ORDER;

  const displayTitle = customData?.title || title || "Payment";
  const orderItems = customData?.orderItems || defaults.items;
  const total = customData?.total || defaults.total;
  const payLabel = customData?.paymentLabel || defaults.paymentLabel;
  const securedBy = customData?.securedBy || defaults.securedBy;
  const paymentMethods = customData?.paymentMethods || [
    { label: "•••• 4242", sub: "Visa", selected: true },
    { label: "•••• 8888", sub: "Mastercard", selected: false },
  ];
  const showUPI = detected === "healthcare" || detected === "ecommerce" || detected === "food";

  return (
    <div className={`flex h-full flex-col overflow-y-auto ${desktop ? "px-8 pt-6 pb-4" : "px-5 pt-4 pb-4"}`}>
      <p className="text-lg font-bold text-gray-900">{displayTitle}</p>

      {/* Order summary */}
      <div className="mt-4 rounded-xl border border-gray-100 bg-gray-50 p-4">
        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">Order Summary</p>
        <div className="space-y-2">
          {orderItems.map((item: any) => (
            <div key={item.label} className="flex items-center justify-between">
              <span className="text-sm text-gray-700">{item.label}</span>
              <span className={`text-sm font-medium ${item.price === "FREE" || item.price === "₹0" ? "text-green-600" : "text-gray-900"}`}>
                {item.price}
              </span>
            </div>
          ))}
          <div className="h-px bg-gray-200 my-1" />
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-gray-900">Total</span>
            <span className="text-base font-bold" style={{ color: primaryColor }}>{total}</span>
          </div>
        </div>
      </div>

      {/* Payment method */}
      <div className="mt-5">
        <p className="text-sm font-semibold text-gray-900 mb-2">Payment Method</p>
        <div className="space-y-2">
          {paymentMethods.map((card: any) => (
            <div
              key={card.label}
              className={`flex items-center gap-3 rounded-xl border p-3 ${card.selected ? "border-2" : "border-gray-200"}`}
              style={card.selected ? { borderColor: primaryColor } : undefined}
            >
              <CreditCard className="size-5" style={{ color: card.selected ? primaryColor : "#9ca3af" }} />
              <div className="flex-1">
                <p className="text-sm font-medium text-gray-900">{card.label}</p>
                <p className="text-[11px] text-gray-500">{card.sub}</p>
              </div>
              {card.selected && (
                <div className="size-5 rounded-full flex items-center justify-center" style={{ backgroundColor: primaryColor }}>
                  <div className="size-2 rounded-full bg-white" />
                </div>
              )}
            </div>
          ))}

          {/* UPI for Indian industries */}
          {showUPI && (
            <div className="flex items-center gap-3 rounded-xl border border-gray-200 p-3">
              <Smartphone className="size-5 text-gray-400" />
              <div className="flex-1">
                <p className="text-sm font-medium text-gray-900">UPI</p>
                <p className="text-[11px] text-gray-500">Google Pay, PhonePe, Paytm</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Promo code */}
      <div className="mt-4 flex items-center gap-2 rounded-xl border border-gray-200 px-3 py-2.5">
        <Tag className="size-4 text-gray-400" />
        <span className="flex-1 text-sm text-gray-400">{customData?.promoPlaceholder || "Promo code"}</span>
        <button className="text-xs font-semibold" style={{ color: primaryColor }}>Apply</button>
      </div>

      {/* CTA */}
      <button
        className="mt-auto w-full rounded-xl py-3.5 text-sm font-semibold text-white shadow-md cursor-pointer transition-transform active:scale-[0.98]"
        style={{ backgroundColor: primaryColor }}
        onClick={() => onNavigate?.("home_dashboard")}
      >
        {payLabel}
      </button>

      <div className="mt-2 flex items-center justify-center gap-1 text-[10px] text-gray-400">
        <ShieldCheck className="size-3" />
        {securedBy}
      </div>
    </div>
  );
}
