"use client";

import { Check } from "lucide-react";

interface BookingFlowProps {
  title?: string;
  primaryColor?: string;
  items?: unknown[];
  variant?: "mobile" | "desktop";
}

const TIME_SLOTS = [
  "9:00 AM", "9:30 AM", "10:00 AM", "10:30 AM",
  "11:00 AM", "11:30 AM", "2:00 PM", "2:30 PM",
  "3:00 PM", "3:30 PM", "4:00 PM", "4:30 PM",
];

const DATES = [
  { day: "Mon", date: "24", active: false },
  { day: "Tue", date: "25", active: true },
  { day: "Wed", date: "26", active: false },
  { day: "Thu", date: "27", active: false },
  { day: "Fri", date: "28", active: false },
];

export function BookingFlow({
  title = "Book Session",
  primaryColor = "#3b82f6",
  variant = "mobile",
}: BookingFlowProps) {
  const desktop = variant === "desktop";
  return (
    <div className={`flex h-full flex-col overflow-y-auto ${desktop ? "px-8 pt-6 pb-4" : "px-5 pt-4 pb-4"}`}>
      <p className="text-lg font-bold text-gray-900">{title}</p>

      {/* Step indicator */}
      <div className="mt-3 flex items-center gap-2">
        {["Date", "Time", "Confirm"].map((step, i) => (
          <div key={step} className="flex items-center gap-2">
            <div
              className={`flex size-6 items-center justify-center rounded-full text-[10px] font-bold ${
                i === 0
                  ? "text-white"
                  : "border border-gray-300 text-gray-400"
              }`}
              style={i === 0 ? { backgroundColor: primaryColor } : undefined}
            >
              {i === 0 ? <Check className="size-3" /> : i + 1}
            </div>
            <span className={`text-xs ${i === 0 ? "font-semibold text-gray-900" : "text-gray-400"}`}>
              {step}
            </span>
            {i < 2 && <div className="w-4 h-px bg-gray-200" />}
          </div>
        ))}
      </div>

      {/* Date picker */}
      <div className="mt-5">
        <p className="text-sm font-semibold text-gray-900 mb-2">Select Date</p>
        <div className="flex gap-2">
          {DATES.map((d) => (
            <button
              key={d.date}
              className={`flex flex-1 flex-col items-center rounded-xl py-2.5 ${
                d.active ? "text-white shadow-sm" : "border border-gray-200 text-gray-600"
              }`}
              style={d.active ? { backgroundColor: primaryColor } : undefined}
            >
              <span className="text-[10px]">{d.day}</span>
              <span className="text-sm font-bold">{d.date}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Time slots */}
      <div className="mt-5">
        <p className="text-sm font-semibold text-gray-900 mb-2">
          Available Slots
        </p>
        <div className={`grid gap-2 ${desktop ? "grid-cols-4" : "grid-cols-3"}`}>
          {TIME_SLOTS.map((t, i) => (
            <button
              key={t}
              className={`rounded-lg py-2 text-xs font-medium ${
                i === 2
                  ? "text-white"
                  : "border border-gray-200 text-gray-600"
              }`}
              style={i === 2 ? { backgroundColor: primaryColor } : undefined}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* CTA */}
      <button
        className="mt-auto w-full rounded-xl py-3.5 text-sm font-semibold text-white shadow-md"
        style={{ backgroundColor: primaryColor }}
      >
        Confirm Booking
      </button>
    </div>
  );
}
