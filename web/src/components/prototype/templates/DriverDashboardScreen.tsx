"use client";

import { Navigation, Star, Clock, Truck, MapPin, CircleDot } from "lucide-react";

interface DriverDashboardScreenProps {
  title?: string;
  primaryColor?: string;
  items?: unknown[];
  variant?: "mobile" | "desktop";
}

const UPCOMING_DELIVERIES = [
  { id: "#DEL-8841", pickup: "HSR Layout", drop: "Indiranagar", distance: "4.1 km" },
  { id: "#DEL-8845", pickup: "Marathahalli", drop: "MG Road", distance: "7.2 km" },
  { id: "#DEL-8849", pickup: "JP Nagar", drop: "Electronic City", distance: "5.8 km" },
];

export function DriverDashboardScreen({
  title = "Driver Dashboard",
  primaryColor = "#3b82f6",
  variant = "mobile",
}: DriverDashboardScreenProps) {
  const desktop = variant === "desktop";

  return (
    <div className={`flex h-full flex-col overflow-y-auto ${desktop ? "px-8 pt-6 pb-4" : "px-5 pt-4 pb-2"}`}>
      {/* Greeting + online toggle */}
      <div className="flex items-center justify-between">
        <div>
          <p className={`font-bold text-gray-900 ${desktop ? "text-xl" : "text-lg"}`}>Hi, Suresh!</p>
          <p className="text-xs text-gray-500">{title}</p>
        </div>
        <div className="flex items-center gap-2 rounded-full border border-gray-200 bg-white px-3 py-1.5">
          <CircleDot className="size-3.5 text-green-500" />
          <span className="text-xs font-medium text-green-600">Online</span>
        </div>
      </div>

      {/* Active delivery card */}
      <div
        className="mt-4 rounded-xl p-3.5 text-white"
        style={{ backgroundColor: primaryColor }}
      >
        <div className="flex items-center justify-between mb-2">
          <span className="text-[10px] font-semibold uppercase tracking-wide opacity-80">Active Delivery</span>
          <span className="text-xs font-bold">#DEL-8832</span>
        </div>
        <div className="flex items-center gap-2 mb-2">
          <MapPin className="size-3.5 opacity-80" />
          <span className="text-sm font-medium">Koramangala → Whitefield</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-xs opacity-80">2.5 km away</span>
          <button className="flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold" style={{ color: primaryColor }}>
            <Navigation className="size-3" />
            Navigate
          </button>
        </div>
      </div>

      {/* Today's stats */}
      <div className="mt-4">
        <p className="text-sm font-semibold text-gray-900 mb-2">Today&apos;s Stats</p>
        <div className={`grid gap-2 ${desktop ? "grid-cols-4" : "grid-cols-4"}`}>
          {[
            { label: "Deliveries", value: "12", icon: Truck, color: primaryColor },
            { label: "Earnings", value: "₹1,840", icon: CircleDot, color: "#10b981" },
            { label: "Rating", value: "4.7", icon: Star, color: "#f59e0b" },
            { label: "Hours", value: "6.5", icon: Clock, color: "#8b5cf6" },
          ].map((stat) => (
            <div
              key={stat.label}
              className="flex flex-col items-center rounded-xl border border-gray-100 bg-gray-50 py-2.5"
            >
              <stat.icon className="size-3.5 mb-1" style={{ color: stat.color }} />
              <span className="text-xs font-bold text-gray-900">{stat.value}</span>
              <span className="text-[9px] text-gray-500">{stat.label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Delivery queue */}
      <div className="mt-4">
        <div className="flex items-center justify-between mb-2">
          <p className="text-sm font-semibold text-gray-900">Delivery Queue</p>
          <span className="text-[10px] font-medium text-gray-400">{UPCOMING_DELIVERIES.length} upcoming</span>
        </div>
        <div className="space-y-2">
          {UPCOMING_DELIVERIES.map((del) => (
            <div
              key={del.id}
              className="flex items-center gap-3 rounded-xl border border-gray-100 bg-white p-3"
            >
              <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-gray-100">
                <Truck className="size-4 text-gray-500" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold text-gray-900">{del.id}</p>
                  <span className="text-[10px] text-gray-400">{del.distance}</span>
                </div>
                <div className="flex items-center gap-1 mt-0.5">
                  <MapPin className="size-2.5 text-gray-400" />
                  <p className="text-[11px] text-gray-500 truncate">{del.pickup} → {del.drop}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Go offline button */}
      <div className="mt-auto pt-3">
        <button className="w-full rounded-xl border-2 border-gray-200 bg-white py-3 text-sm font-semibold text-gray-600">
          Go Offline
        </button>
      </div>
    </div>
  );
}
