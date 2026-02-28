"use client";

import { Search, Star, MapPin, Wifi, Waves, Dumbbell, CalendarDays, Users, Heart } from "lucide-react";

interface HotelListScreenProps {
  title?: string;
  primaryColor?: string;
  items?: unknown[];
  variant?: "mobile" | "desktop";
}

const FILTERS = ["\u2605 4+", "Pool", "Free Cancellation", "Breakfast"];

const HOTELS = [
  {
    name: "Taj Mahal Palace",
    stars: 5,
    price: 12500,
    location: "Colaba, Mumbai",
    amenities: [Wifi, Waves, Dumbbell],
    badge: "Free Cancellation",
    favorite: true,
  },
  {
    name: "ITC Grand Central",
    stars: 5,
    price: 9800,
    location: "Parel, Mumbai",
    amenities: [Wifi, Waves],
    badge: null,
    favorite: false,
  },
  {
    name: "Novotel Mumbai",
    stars: 4,
    price: 6200,
    location: "Juhu, Mumbai",
    amenities: [Wifi, Dumbbell],
    badge: "Breakfast Included",
    favorite: false,
  },
];

export function HotelListScreen({
  title = "Hotels",
  primaryColor = "#0770e3",
  variant = "mobile",
}: HotelListScreenProps) {
  const desktop = variant === "desktop";
  return (
    <div className={`flex h-full flex-col overflow-y-auto ${desktop ? "px-8 pt-6 pb-4" : "px-5 pt-4 pb-2"}`}>
      <p className={`font-bold text-gray-900 ${desktop ? "text-xl" : "text-lg"}`}>{title}</p>

      {/* Search summary */}
      <div className="mt-3 flex items-center gap-2 rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5">
        <Search className="size-4 text-gray-400" />
        <div className="flex-1">
          <p className="text-xs font-semibold text-gray-900">Mumbai</p>
          <div className="flex items-center gap-2 text-[10px] text-gray-400">
            <span className="flex items-center gap-0.5">
              <CalendarDays className="size-2.5" /> Mar 5-8
            </span>
            <span className="flex items-center gap-0.5">
              <Users className="size-2.5" /> 2 Guests
            </span>
          </div>
        </div>
      </div>

      {/* Filter pills */}
      <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
        {FILTERS.map((f) => (
          <button
            key={f}
            className="shrink-0 rounded-full border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-gray-600"
          >
            {f}
          </button>
        ))}
      </div>

      {/* Hotel cards */}
      <div className="mt-3 space-y-3">
        {HOTELS.map((h, i) => (
          <div
            key={i}
            className="rounded-xl border border-gray-100 bg-white overflow-hidden"
          >
            {/* Image area */}
            <div className="relative h-32 bg-gray-100 flex items-center justify-center">
              <span className="text-3xl font-bold text-gray-200">
                {h.name.charAt(0)}
              </span>
              {h.badge && (
                <span
                  className="absolute top-2 left-2 rounded px-2 py-0.5 text-[10px] font-bold text-white"
                  style={{ backgroundColor: primaryColor }}
                >
                  {h.badge}
                </span>
              )}
              <button
                className={`absolute top-2 right-2 flex size-7 items-center justify-center rounded-full bg-white/80 ${
                  h.favorite ? "" : "text-gray-400"
                }`}
              >
                <Heart
                  className={`size-4 ${h.favorite ? "fill-red-500 text-red-500" : ""}`}
                />
              </button>
            </div>
            {/* Info */}
            <div className="p-3">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-semibold text-gray-900">{h.name}</p>
                  <div className="mt-0.5 flex items-center gap-0.5">
                    {Array.from({ length: h.stars }).map((_, j) => (
                      <Star key={j} className="size-3 fill-amber-400 text-amber-400" />
                    ))}
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold" style={{ color: primaryColor }}>
                    ₹{h.price.toLocaleString("en-IN")}
                  </p>
                  <p className="text-[10px] text-gray-400">per night</p>
                </div>
              </div>
              <div className="mt-2 flex items-center justify-between">
                <span className="flex items-center gap-0.5 text-[11px] text-gray-500">
                  <MapPin className="size-3" /> {h.location}
                </span>
                <div className="flex items-center gap-1.5">
                  {h.amenities.map((Icon, j) => (
                    <Icon key={j} className="size-3.5 text-gray-400" />
                  ))}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
