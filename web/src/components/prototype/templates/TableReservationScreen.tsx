"use client";

import { CalendarDays, Users, Minus, Plus, Armchair } from "lucide-react";

interface TableReservationScreenProps {
  title?: string;
  primaryColor?: string;
  items?: unknown[];
  variant?: "mobile" | "desktop";
}

const DATES = [
  { label: "Today", date: "28", active: true },
  { label: "Sat", date: "1", active: false },
  { label: "Sun", date: "2", active: false },
  { label: "Mon", date: "3", active: false },
  { label: "Tue", date: "4", active: false },
];

const TIME_SLOTS = ["7:00 PM", "7:30 PM", "8:00 PM", "8:30 PM", "9:00 PM"];

const SEATING = ["Indoor", "Outdoor", "Private Dining"];

export function TableReservationScreen({
  title = "Reserve a Table",
  primaryColor = "#e23744",
  variant = "mobile",
}: TableReservationScreenProps) {
  const desktop = variant === "desktop";
  return (
    <div className={`flex h-full flex-col overflow-y-auto ${desktop ? "px-8 pt-6 pb-4" : "px-5 pt-4 pb-2"}`}>
      {/* Restaurant name */}
      <p className={`font-bold text-gray-900 ${desktop ? "text-xl" : "text-lg"}`}>The Spice Garden</p>
      <p className="mt-0.5 text-xs text-gray-400">{title}</p>

      {/* Date picker */}
      <div className="mt-4">
        <div className="flex items-center gap-1.5 mb-2">
          <CalendarDays className="size-4 text-gray-500" />
          <p className="text-sm font-semibold text-gray-900">Select Date</p>
        </div>
        <div className="flex gap-2">
          {DATES.map((d) => (
            <button
              key={d.date}
              className={`flex flex-1 flex-col items-center rounded-xl py-2.5 ${
                d.active
                  ? "text-white shadow-sm"
                  : "border border-gray-200 text-gray-600"
              }`}
              style={d.active ? { backgroundColor: primaryColor } : undefined}
            >
              <span className="text-[10px]">{d.label}</span>
              <span className="text-sm font-bold">{d.date}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Time slots */}
      <div className="mt-5">
        <p className="text-sm font-semibold text-gray-900 mb-2">Select Time</p>
        <div className={`grid gap-2 ${desktop ? "grid-cols-5" : "grid-cols-3"}`}>
          {TIME_SLOTS.map((t, i) => (
            <button
              key={t}
              className={`rounded-lg py-2 text-xs font-medium ${
                i === 1
                  ? "text-white"
                  : "border border-gray-200 text-gray-600"
              }`}
              style={i === 1 ? { backgroundColor: primaryColor } : undefined}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* Party size */}
      <div className="mt-5">
        <div className="flex items-center gap-1.5 mb-2">
          <Users className="size-4 text-gray-500" />
          <p className="text-sm font-semibold text-gray-900">Party Size</p>
        </div>
        <div className="flex items-center justify-center gap-5 rounded-xl border border-gray-200 py-3">
          <button className="flex size-8 items-center justify-center rounded-full border border-gray-300">
            <Minus className="size-4 text-gray-500" />
          </button>
          <span className="text-lg font-bold text-gray-900">4 Guests</span>
          <button
            className="flex size-8 items-center justify-center rounded-full text-white"
            style={{ backgroundColor: primaryColor }}
          >
            <Plus className="size-4" />
          </button>
        </div>
      </div>

      {/* Seating preference */}
      <div className="mt-5">
        <div className="flex items-center gap-1.5 mb-2">
          <Armchair className="size-4 text-gray-500" />
          <p className="text-sm font-semibold text-gray-900">Seating Preference</p>
        </div>
        <div className="flex gap-2">
          {SEATING.map((s, i) => (
            <button
              key={s}
              className={`flex-1 rounded-lg py-2 text-xs font-medium ${
                i === 0
                  ? "text-white"
                  : "border border-gray-200 text-gray-600"
              }`}
              style={i === 0 ? { backgroundColor: primaryColor } : undefined}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {/* Special requests */}
      <div className="mt-5">
        <p className="text-sm font-semibold text-gray-900 mb-2">Special Requests</p>
        <div className="rounded-xl border border-gray-200 bg-gray-50 px-3 py-3">
          <span className="text-sm text-gray-400">Any dietary requirements...</span>
        </div>
      </div>

      {/* CTA */}
      <button
        className="mt-auto w-full rounded-xl py-3.5 text-sm font-semibold text-white shadow-md"
        style={{ backgroundColor: primaryColor }}
      >
        Confirm Reservation
      </button>
    </div>
  );
}
