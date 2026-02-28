"use client";

import { Plane, Building2, MapPin, UtensilsCrossed, Plus } from "lucide-react";

interface ItineraryScreenProps {
  title?: string;
  primaryColor?: string;
  items?: unknown[];
  variant?: "mobile" | "desktop";
}

const DAY_TABS = ["Day 1", "Day 2", "Day 3"];

const TIMELINE = [
  {
    time: "06:30",
    title: "Flight BLR \u2192 BOM",
    subtitle: "IndiGo 6E-234",
    icon: Plane,
  },
  {
    time: "09:00",
    title: "Check-in",
    subtitle: "Taj Mahal Palace, Colaba",
    icon: Building2,
  },
  {
    time: "11:00",
    title: "Gateway of India",
    subtitle: "Sightseeing",
    icon: MapPin,
  },
  {
    time: "13:00",
    title: "Lunch",
    subtitle: "Leopold Caf\u00e9",
    icon: UtensilsCrossed,
  },
  {
    time: "15:00",
    title: "Marine Drive Walk",
    subtitle: "Leisure",
    icon: MapPin,
  },
];

export function ItineraryScreen({
  title = "Mumbai Trip",
  primaryColor = "#0770e3",
  variant = "mobile",
}: ItineraryScreenProps) {
  const desktop = variant === "desktop";
  return (
    <div className={`flex h-full flex-col overflow-y-auto ${desktop ? "px-8 pt-6 pb-4" : "px-5 pt-4 pb-2"}`}>
      <p className={`font-bold text-gray-900 ${desktop ? "text-xl" : "text-lg"}`}>{title}</p>
      <p className="mt-0.5 text-xs text-gray-400">Mar 5 - Mar 8, 2026</p>

      {/* Day tabs */}
      <div className="mt-3 flex gap-2">
        {DAY_TABS.map((d, i) => (
          <button
            key={d}
            className={`flex-1 rounded-lg py-2 text-xs font-medium ${
              i === 0
                ? "text-white"
                : "border border-gray-200 text-gray-600"
            }`}
            style={i === 0 ? { backgroundColor: primaryColor } : undefined}
          >
            {d}
          </button>
        ))}
      </div>

      {/* Date label */}
      <p className="mt-4 text-xs font-semibold text-gray-500">
        Wednesday, March 5
      </p>

      {/* Timeline */}
      <div className="mt-3 ml-1">
        {TIMELINE.map((entry, i) => {
          const Icon = entry.icon;
          const isLast = i === TIMELINE.length - 1;
          return (
            <div key={i} className="flex gap-3">
              {/* Time column */}
              <div className="w-10 shrink-0 pt-1.5 text-right">
                <p className="text-[11px] font-semibold text-gray-500">{entry.time}</p>
              </div>
              {/* Line + dot */}
              <div className="flex flex-col items-center">
                <div
                  className="flex size-8 items-center justify-center rounded-full text-white"
                  style={{ backgroundColor: primaryColor }}
                >
                  <Icon className="size-4" />
                </div>
                {!isLast && (
                  <div
                    className="w-0.5 flex-1 my-1 min-h-[16px] rounded"
                    style={{ backgroundColor: `${primaryColor}30` }}
                  />
                )}
              </div>
              {/* Content */}
              <div className={`flex-1 ${isLast ? "pb-0" : "pb-4"}`}>
                <div className="rounded-xl border border-gray-100 bg-white p-3 shadow-sm">
                  <p className="text-sm font-semibold text-gray-900">{entry.title}</p>
                  <p className="text-xs text-gray-400 mt-0.5">{entry.subtitle}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Add Activity button */}
      <button
        className="mt-auto flex w-full items-center justify-center gap-1.5 rounded-xl border-2 border-dashed py-3 text-sm font-semibold"
        style={{ borderColor: primaryColor, color: primaryColor }}
      >
        <Plus className="size-4" /> Add Activity
      </button>
    </div>
  );
}
