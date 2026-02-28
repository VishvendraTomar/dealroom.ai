"use client";

import { Search, MapPin, Star, Navigation, ChevronUp } from "lucide-react";

interface MapViewProps {
  title?: string;
  primaryColor?: string;
  items?: { name: string; distance: string; rating: number; type: string }[];
  variant?: "mobile" | "desktop";
  onNavigate?: (target: string) => void;
  [key: string]: unknown;
}

const DEFAULT_ITEMS = [
  { name: "Sunrise Yoga Studio", distance: "0.3 mi", rating: 4.9, type: "Yoga" },
  { name: "Peak Performance Gym", distance: "0.8 mi", rating: 4.7, type: "Fitness" },
  { name: "Zen Wellness Center", distance: "1.2 mi", rating: 4.8, type: "Wellness" },
];

export function MapView({
  title = "Explore Nearby",
  primaryColor = "#3b82f6",
  items = DEFAULT_ITEMS,
  variant = "mobile",
  onNavigate,
}: MapViewProps) {
  const desktop = variant === "desktop";

  return (
    <div className="flex h-full flex-col">
      {/* Search bar overlaying map */}
      <div className={`relative z-10 ${desktop ? "px-6 pt-4" : "px-4 pt-3"}`}>
        <div className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 py-2.5 shadow-sm">
          <Search className="size-4 text-gray-400" />
          <span className="flex-1 text-sm text-gray-400">{title}</span>
          <button
            className="rounded-lg p-1.5"
            style={{ backgroundColor: `${primaryColor}15` }}
          >
            <Navigation className="size-3.5" style={{ color: primaryColor }} />
          </button>
        </div>
      </div>

      {/* Map area with pins */}
      <div className="relative flex-1 bg-gradient-to-b from-blue-50 to-emerald-50 overflow-hidden">
        {/* Styled map placeholder with streets */}
        <div className="absolute inset-0">
          {/* Horizontal streets */}
          <div className="absolute top-[30%] left-0 right-0 h-px bg-gray-200" />
          <div className="absolute top-[55%] left-0 right-0 h-px bg-gray-200" />
          <div className="absolute top-[80%] left-0 right-0 h-px bg-gray-200" />
          {/* Vertical streets */}
          <div className="absolute left-[25%] top-0 bottom-0 w-px bg-gray-200" />
          <div className="absolute left-[55%] top-0 bottom-0 w-px bg-gray-200" />
          <div className="absolute left-[80%] top-0 bottom-0 w-px bg-gray-200" />

          {/* Park area */}
          <div className="absolute top-[15%] left-[10%] w-[30%] h-[25%] rounded-xl bg-emerald-100/60" />

          {/* Map pins */}
          {[
            { top: "25%", left: "45%", active: true },
            { top: "45%", left: "20%", active: false },
            { top: "60%", left: "65%", active: false },
            { top: "35%", left: "75%", active: false },
          ].map((pin, i) => (
            <div
              key={i}
              className="absolute -translate-x-1/2 -translate-y-full"
              style={{ top: pin.top, left: pin.left }}
            >
              <div
                className={`flex items-center justify-center rounded-full shadow-md ${
                  pin.active ? "size-8" : "size-6"
                }`}
                style={{
                  backgroundColor: pin.active ? primaryColor : "white",
                  border: pin.active ? "none" : "2px solid #e5e7eb",
                }}
              >
                <MapPin
                  className={pin.active ? "size-4 text-white" : "size-3 text-gray-400"}
                />
              </div>
              {pin.active && (
                <div
                  className="mx-auto mt-0.5 size-2 rounded-full opacity-30"
                  style={{ backgroundColor: primaryColor }}
                />
              )}
            </div>
          ))}

          {/* Current location */}
          <div className="absolute top-[50%] left-[50%] -translate-x-1/2 -translate-y-1/2">
            <div className="size-3 rounded-full border-2 border-white shadow-md" style={{ backgroundColor: primaryColor }} />
            <div
              className="absolute -inset-2 rounded-full animate-ping opacity-20"
              style={{ backgroundColor: primaryColor }}
            />
          </div>
        </div>
      </div>

      {/* Bottom sheet */}
      <div className={`shrink-0 rounded-t-2xl border-t border-gray-100 bg-white shadow-[0_-4px_20px_rgba(0,0,0,0.06)] ${desktop ? "px-6 pt-4 pb-3" : "px-4 pt-3 pb-2"}`}>
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-gray-200" />
        <div className="flex items-center justify-between mb-3">
          <p className="text-sm font-semibold text-gray-900">Nearby</p>
          <ChevronUp className="size-4 text-gray-400" />
        </div>
        <div className="space-y-2">
          {items.slice(0, desktop ? 4 : 2).map((item, i) => (
            <div key={i} className="flex items-center gap-3 rounded-xl border border-gray-100 bg-white p-2.5 cursor-pointer transition-all hover:ring-2 hover:ring-blue-400/30" onClick={() => onNavigate?.("detail_profile")}>
              <div
                className="flex size-9 shrink-0 items-center justify-center rounded-lg text-white text-xs font-bold"
                style={{ backgroundColor: primaryColor }}
              >
                <MapPin className="size-4" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900 truncate">{item.name}</p>
                <div className="flex items-center gap-2 text-[11px] text-gray-500">
                  <span>{item.distance}</span>
                  <span className="flex items-center gap-0.5 text-amber-600">
                    <Star className="size-2.5 fill-amber-500 text-amber-500" />
                    {item.rating}
                  </span>
                </div>
              </div>
              <span className="text-[10px] font-medium px-2 py-1 rounded-full bg-gray-100 text-gray-600">
                {item.type}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
