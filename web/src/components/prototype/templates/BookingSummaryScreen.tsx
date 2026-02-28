"use client";

import { Plane, Building2, Users, Clock, ChevronRight } from "lucide-react";

interface BookingSummaryScreenProps {
  title?: string;
  primaryColor?: string;
  items?: unknown[];
  variant?: "mobile" | "desktop";
}

const PRICE_BREAKDOWN = [
  { label: "Flights (2 Adults, 1 Child)", amount: 8500 },
  { label: "Hotel (3 nights)", amount: 37500 },
  { label: "Taxes & Fees", amount: 4600 },
];

export function BookingSummaryScreen({
  title = "Booking Summary",
  primaryColor = "#0770e3",
  variant = "mobile",
}: BookingSummaryScreenProps) {
  const desktop = variant === "desktop";
  const total = PRICE_BREAKDOWN.reduce((sum, item) => sum + item.amount, 0);

  return (
    <div className={`flex h-full flex-col overflow-y-auto ${desktop ? "px-8 pt-6 pb-4" : "px-5 pt-4 pb-2"}`}>
      <p className={`font-bold text-gray-900 ${desktop ? "text-xl" : "text-lg"}`}>{title}</p>

      {/* Trip header */}
      <div
        className="mt-3 rounded-xl p-3 text-center text-white"
        style={{ backgroundColor: primaryColor }}
      >
        <p className="text-lg font-bold">BLR → BOM → BLR</p>
        <p className="text-xs text-white/80 mt-0.5">Mar 5 - Mar 8, 2026</p>
      </div>

      {/* Flight itinerary card */}
      <div className="mt-3 rounded-xl border border-gray-100 bg-white p-3">
        <div className="flex items-center gap-2 mb-2">
          <div
            className="flex size-8 items-center justify-center rounded-lg"
            style={{ backgroundColor: `${primaryColor}15` }}
          >
            <Plane className="size-4" style={{ color: primaryColor }} />
          </div>
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Flight</p>
        </div>
        <div className="space-y-2">
          <div className="flex items-center justify-between rounded-lg bg-gray-50 px-3 py-2">
            <div>
              <p className="text-xs font-semibold text-gray-900">Mar 5 - Outbound</p>
              <p className="text-[10px] text-gray-400">IndiGo 6E-234</p>
            </div>
            <div className="text-right">
              <p className="text-xs font-semibold text-gray-900">06:30 - 08:20</p>
              <div className="flex items-center gap-0.5 text-[10px] text-gray-400">
                <Clock className="size-2.5" /> 1h 50m
              </div>
            </div>
          </div>
          <div className="flex items-center justify-between rounded-lg bg-gray-50 px-3 py-2">
            <div>
              <p className="text-xs font-semibold text-gray-900">Mar 8 - Return</p>
              <p className="text-[10px] text-gray-400">IndiGo 6E-235</p>
            </div>
            <div className="text-right">
              <p className="text-xs font-semibold text-gray-900">19:00 - 20:50</p>
              <div className="flex items-center gap-0.5 text-[10px] text-gray-400">
                <Clock className="size-2.5" /> 1h 50m
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Hotel card */}
      <div className="mt-3 rounded-xl border border-gray-100 bg-white p-3">
        <div className="flex items-center gap-2 mb-2">
          <div
            className="flex size-8 items-center justify-center rounded-lg"
            style={{ backgroundColor: `${primaryColor}15` }}
          >
            <Building2 className="size-4" style={{ color: primaryColor }} />
          </div>
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Hotel</p>
        </div>
        <div className="flex items-center justify-between rounded-lg bg-gray-50 px-3 py-2">
          <div>
            <p className="text-xs font-semibold text-gray-900">Taj Mahal Palace</p>
            <p className="text-[10px] text-gray-400">Mar 5 - 8 (3 nights)</p>
          </div>
          <ChevronRight className="size-4 text-gray-400" />
        </div>
      </div>

      {/* Guest details */}
      <div className="mt-3 rounded-xl border border-gray-100 bg-white p-3">
        <div className="flex items-center gap-2 mb-2">
          <Users className="size-4 text-gray-500" />
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Guest Details</p>
        </div>
        <div className="rounded-lg bg-gray-50 px-3 py-2">
          <p className="text-xs font-semibold text-gray-900">Rahul Mehta</p>
          <p className="text-[10px] text-gray-400">+91 98765-43210</p>
        </div>
      </div>

      {/* Price breakdown */}
      <div className="mt-3 rounded-xl border border-gray-100 bg-gray-50 p-4">
        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">
          Price Breakdown
        </p>
        <div className="space-y-2 text-sm">
          {PRICE_BREAKDOWN.map((item, i) => (
            <div key={i} className="flex justify-between">
              <span className="text-gray-600">{item.label}</span>
              <span className="font-medium text-gray-900">
                ₹{item.amount.toLocaleString("en-IN")}
              </span>
            </div>
          ))}
          <div className="h-px bg-gray-200 my-1" />
          <div className="flex justify-between">
            <span className="font-semibold text-gray-900">Total</span>
            <span className="text-lg font-bold" style={{ color: primaryColor }}>
              ₹{total.toLocaleString("en-IN")}
            </span>
          </div>
        </div>
      </div>

      {/* Cancellation policy */}
      <div className="mt-3 rounded-lg bg-green-50 px-3 py-2">
        <p className="text-xs font-medium text-green-700">
          Free cancellation until Mar 3, 2026
        </p>
      </div>

      {/* CTA */}
      <button
        className="mt-auto w-full rounded-xl py-3.5 text-sm font-semibold text-white shadow-md"
        style={{ backgroundColor: primaryColor }}
      >
        Confirm & Pay
      </button>
    </div>
  );
}
