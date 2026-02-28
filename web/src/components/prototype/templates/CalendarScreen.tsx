"use client";

import { ChevronLeft, ChevronRight, Clock } from "lucide-react";

interface CalendarScreenProps {
  title?: string;
  primaryColor?: string;
  items?: unknown[];
  variant?: "mobile" | "desktop";
}

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const EVENTS: { day: number; dots: number }[] = [
  { day: 5, dots: 1 },
  { day: 8, dots: 2 },
  { day: 12, dots: 1 },
  { day: 15, dots: 3 },
  { day: 18, dots: 1 },
  { day: 22, dots: 2 },
  { day: 25, dots: 1 },
];

const TIME_SLOTS = [
  { time: "9:00 AM", label: "Team Standup", duration: "30 min" },
  { time: "10:30 AM", label: "Client Review", duration: "1 hr" },
  { time: "2:00 PM", label: "Design Sprint", duration: "2 hr" },
];

export function CalendarScreen({
  title = "Calendar",
  primaryColor = "#3b82f6",
  variant = "mobile",
}: CalendarScreenProps) {
  const desktop = variant === "desktop";
  const today = 15;
  const eventDays = new Set(EVENTS.map((e) => e.day));
  const eventMap = Object.fromEntries(EVENTS.map((e) => [e.day, e.dots]));

  // Generate a simple month grid (starting on Wednesday)
  const startOffset = 3; // Wednesday
  const totalDays = 30;
  const cells: (number | null)[] = [];
  for (let i = 0; i < startOffset; i++) cells.push(null);
  for (let i = 1; i <= totalDays; i++) cells.push(i);
  while (cells.length % 7 !== 0) cells.push(null);

  return (
    <div className={`flex h-full flex-col overflow-y-auto ${desktop ? "px-8 pt-6 pb-4" : "px-5 pt-4 pb-2"}`}>
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <p className={`font-bold text-gray-900 ${desktop ? "text-xl" : "text-lg"}`}>{title}</p>
      </div>

      {/* Month nav */}
      <div className="flex items-center justify-between mb-3">
        <button className="p-1 rounded hover:bg-gray-100">
          <ChevronLeft className="size-4 text-gray-500" />
        </button>
        <span className="text-sm font-semibold text-gray-900">February 2026</span>
        <button className="p-1 rounded hover:bg-gray-100">
          <ChevronRight className="size-4 text-gray-500" />
        </button>
      </div>

      {/* Day headers */}
      <div className="grid grid-cols-7 gap-0.5 mb-1">
        {DAYS.map((d) => (
          <div key={d} className="text-center text-[10px] font-medium text-gray-400 py-1">
            {d}
          </div>
        ))}
      </div>

      {/* Calendar grid */}
      <div className="grid grid-cols-7 gap-0.5 mb-4">
        {cells.map((day, i) => (
          <button
            key={i}
            className={`relative flex flex-col items-center justify-center rounded-lg py-1.5 text-xs ${
              day === today
                ? "text-white font-bold"
                : day
                ? "text-gray-700 hover:bg-gray-50"
                : ""
            }`}
            style={day === today ? { backgroundColor: primaryColor } : undefined}
          >
            {day && (
              <>
                <span>{day}</span>
                {eventDays.has(day) && day !== today && (
                  <div className="flex gap-0.5 mt-0.5">
                    {Array.from({ length: Math.min(eventMap[day] || 0, 3) }).map((_, j) => (
                      <span
                        key={j}
                        className="size-1 rounded-full"
                        style={{ backgroundColor: primaryColor }}
                      />
                    ))}
                  </div>
                )}
              </>
            )}
          </button>
        ))}
      </div>

      {/* Time slots for selected day */}
      <p className="text-sm font-semibold text-gray-900 mb-2">Today&apos;s Schedule</p>
      <div className="space-y-2">
        {TIME_SLOTS.map((slot) => (
          <div
            key={slot.time}
            className="flex items-center gap-3 rounded-xl border border-gray-100 bg-gray-50 p-3"
          >
            <div
              className="w-1 self-stretch rounded-full"
              style={{ backgroundColor: primaryColor }}
            />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-900">{slot.label}</p>
              <div className="flex items-center gap-1 mt-0.5">
                <Clock className="size-3 text-gray-400" />
                <span className="text-xs text-gray-500">
                  {slot.time} · {slot.duration}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
