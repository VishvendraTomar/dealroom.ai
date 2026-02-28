"use client";

import { Calendar, Clock, Star, ChevronRight } from "lucide-react";

interface HomeDashboardProps {
  title?: string;
  primaryColor?: string;
  items?: { name: string; time: string; provider: string }[];
  variant?: "mobile" | "desktop";
}

const DEFAULT_ITEMS = [
  { name: "Yoga Session", time: "Today, 10:00 AM", provider: "Maya R." },
  { name: "Nutrition Consult", time: "Tomorrow, 2:30 PM", provider: "Dr. James K." },
  { name: "Deep Tissue Massage", time: "Fri, 11:00 AM", provider: "Lena T." },
];

export function HomeDashboard({
  title = "WellnessHub",
  primaryColor = "#3b82f6",
  items = DEFAULT_ITEMS,
  variant = "mobile",
}: HomeDashboardProps) {
  const desktop = variant === "desktop";
  return (
    <div className={`flex h-full flex-col overflow-y-auto ${desktop ? "px-8 pt-6 pb-3" : "px-5 pt-4 pb-2"}`}>
      {/* Greeting */}
      <p className="text-lg font-bold text-gray-900">Hi Sarah 👋</p>
      <p className="text-xs text-gray-500">Ready for a great day?</p>

      {/* Stat cards */}
      <div className={`mt-4 grid gap-2 ${desktop ? "grid-cols-4" : "grid-cols-3"}`}>
        {[
          { label: "Bookings", value: "12", icon: Calendar, color: primaryColor },
          { label: "Hours", value: "24", icon: Clock, color: "#f59e0b" },
          { label: "Rating", value: "4.9", icon: Star, color: "#10b981" },
        ].map((s) => (
          <div
            key={s.label}
            className="flex flex-col items-center rounded-xl border border-gray-100 bg-gray-50 py-3"
          >
            <s.icon className="size-4 mb-1" style={{ color: s.color }} />
            <span className="text-base font-bold text-gray-900">{s.value}</span>
            <span className="text-[10px] text-gray-500">{s.label}</span>
          </div>
        ))}
      </div>

      {/* Upcoming */}
      <div className="mt-5">
        <div className="flex items-center justify-between mb-2">
          <p className="text-sm font-semibold text-gray-900">Upcoming</p>
          <button className="text-xs font-medium" style={{ color: primaryColor }}>
            See all
          </button>
        </div>
        <div className="space-y-2">
          {items.map((item, i) => (
            <div
              key={i}
              className="flex items-center gap-3 rounded-xl border border-gray-100 bg-white p-3"
            >
              <div
                className="flex size-10 shrink-0 items-center justify-center rounded-lg text-white text-xs font-bold"
                style={{ backgroundColor: primaryColor }}
              >
                {item.name.charAt(0)}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900 truncate">
                  {item.name}
                </p>
                <p className="text-[11px] text-gray-500">
                  {item.time} · {item.provider}
                </p>
              </div>
              <ChevronRight className="size-4 text-gray-400 shrink-0" />
            </div>
          ))}
        </div>
      </div>

      {/* Quick actions */}
      <div className="mt-5 mb-2">
        <p className="text-sm font-semibold text-gray-900 mb-2">Quick Actions</p>
        <div className="flex gap-2">
          {["Book Now", "My Plan", "Messages"].map((label) => (
            <button
              key={label}
              className="flex-1 rounded-lg py-2 text-xs font-medium text-white"
              style={{ backgroundColor: primaryColor }}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
