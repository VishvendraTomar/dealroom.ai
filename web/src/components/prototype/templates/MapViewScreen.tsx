"use client";

import { Search, MapPin, Star, ChevronUp, Navigation } from "lucide-react";

interface MapViewScreenProps {
  title?: string;
  primaryColor?: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  items?: any[];
}

const DEFAULT_ITEMS = [
  { name: "Wellness Center", distance: "0.3 mi", rating: 4.8, type: "Spa & Wellness" },
  { name: "FitZone Gym", distance: "0.5 mi", rating: 4.6, type: "Fitness" },
  { name: "Mindful Studio", distance: "0.8 mi", rating: 4.9, type: "Yoga & Meditation" },
];

export function MapViewScreen({
  title = "Nearby",
  primaryColor = "#3b82f6",
  items = DEFAULT_ITEMS,
}: MapViewScreenProps) {
  return (
    <div className="flex h-full flex-col">
      {/* Search bar overlay */}
      <div className="px-4 pt-4 pb-2">
        <div className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 py-2.5 shadow-sm">
          <Search className="size-4 text-gray-400" />
          <span className="text-sm text-gray-400 flex-1">Search this area...</span>
          <Navigation className="size-4" style={{ color: primaryColor }} />
        </div>
      </div>

      {/* Map placeholder */}
      <div className="relative flex-1 bg-gray-100 overflow-hidden">
        {/* Grid to simulate map */}
        <div
          className="absolute inset-0 opacity-[0.08]"
          style={{
            backgroundImage:
              "linear-gradient(#94a3b8 1px, transparent 1px), linear-gradient(90deg, #94a3b8 1px, transparent 1px)",
            backgroundSize: "40px 40px",
          }}
        />

        {/* Map pins */}
        {[
          { top: "25%", left: "35%" },
          { top: "40%", left: "55%" },
          { top: "55%", left: "40%" },
        ].map((pos, i) => (
          <div
            key={i}
            className="absolute flex flex-col items-center"
            style={{ top: pos.top, left: pos.left }}
          >
            <div
              className="flex size-8 items-center justify-center rounded-full text-white shadow-md"
              style={{ backgroundColor: i === 0 ? primaryColor : "#6b7280" }}
            >
              <MapPin className="size-4" />
            </div>
            {i === 0 && (
              <div className="mt-1 rounded-md bg-white px-2 py-0.5 shadow-sm">
                <span className="text-[10px] font-medium text-gray-700">
                  {items[0]?.name || "Location"}
                </span>
              </div>
            )}
          </div>
        ))}

        {/* Center crosshair */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
          <div className="size-3 rounded-full border-2 border-blue-500 bg-blue-500/20" />
        </div>
      </div>

      {/* Bottom sheet */}
      <div className="rounded-t-2xl border-t border-gray-200 bg-white px-4 pt-3 pb-2">
        <div className="mx-auto mb-2 h-1 w-10 rounded-full bg-gray-300" />
        <div className="flex items-center justify-between mb-3">
          <p className="text-sm font-semibold text-gray-900">{title}</p>
          <ChevronUp className="size-4 text-gray-400" />
        </div>
        <div className="space-y-2">
          {items.slice(0, 3).map((item, i) => (
            <div
              key={i}
              className="flex items-center gap-3 rounded-xl border border-gray-100 p-2.5"
            >
              <div
                className="flex size-9 shrink-0 items-center justify-center rounded-lg text-white text-xs font-bold"
                style={{ backgroundColor: primaryColor }}
              >
                <MapPin className="size-4" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900 truncate">{item.name}</p>
                <p className="text-[11px] text-gray-500">
                  {item.distance} · {item.type}
                </p>
              </div>
              <div className="flex items-center gap-0.5 shrink-0">
                <Star className="size-3 fill-amber-400 text-amber-400" />
                <span className="text-xs font-medium text-gray-700">{item.rating}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
