"use client";

import { Search, Star, Clock, MapPin, Filter } from "lucide-react";

interface RestaurantListScreenProps {
  title?: string;
  primaryColor?: string;
  items?: unknown[];
  variant?: "mobile" | "desktop";
}

const FILTERS = ["Veg", "Rating 4+", "Under 30 min", "Offers"];

const RESTAURANTS = [
  {
    name: "The Spice Garden",
    rating: 4.3,
    cuisines: "North Indian, Chinese",
    time: "25-30 min",
    distance: "2.5 km",
    badge: "20% OFF",
  },
  {
    name: "Domino's Pizza",
    rating: 4.0,
    cuisines: "Pizza, Italian",
    time: "20-25 min",
    distance: "1.8 km",
    badge: null,
  },
  {
    name: "Cafe Coffee Day",
    rating: 3.9,
    cuisines: "Cafe, Beverages",
    time: "15-20 min",
    distance: "0.5 km",
    badge: null,
  },
  {
    name: "Meghana Foods",
    rating: 4.5,
    cuisines: "Biryani, Andhra",
    time: "30-35 min",
    distance: "3.2 km",
    badge: "Bestseller",
  },
];

export function RestaurantListScreen({
  title = "Restaurants",
  primaryColor = "#e23744",
  variant = "mobile",
}: RestaurantListScreenProps) {
  const desktop = variant === "desktop";
  return (
    <div className={`flex h-full flex-col overflow-y-auto ${desktop ? "px-8 pt-6 pb-4" : "px-5 pt-4 pb-2"}`}>
      <p className={`font-bold text-gray-900 ${desktop ? "text-xl" : "text-lg"}`}>{title}</p>

      {/* Search bar */}
      <div className="mt-3 flex items-center gap-2 rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5">
        <Search className="size-4 text-gray-400" />
        <span className="flex-1 text-sm text-gray-400">Search for restaurants or dishes...</span>
        <Filter className="size-4 text-gray-400" />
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

      {/* Restaurant cards */}
      <div className="mt-3 space-y-3">
        {RESTAURANTS.map((r, i) => (
          <div
            key={i}
            className="rounded-xl border border-gray-100 bg-white overflow-hidden"
          >
            {/* Image area */}
            <div className="relative h-28 bg-gray-100 flex items-center justify-center">
              <span className="text-3xl font-bold text-gray-200">
                {r.name.charAt(0)}
              </span>
              {r.badge && (
                <span
                  className="absolute top-2 left-2 rounded px-2 py-0.5 text-[10px] font-bold text-white"
                  style={{ backgroundColor: primaryColor }}
                >
                  {r.badge}
                </span>
              )}
            </div>
            {/* Info */}
            <div className="p-3">
              <div className="flex items-start justify-between">
                <p className="text-sm font-semibold text-gray-900">{r.name}</p>
                <span className="flex items-center gap-0.5 rounded bg-green-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                  {r.rating} <Star className="size-2.5 fill-white text-white" />
                </span>
              </div>
              <p className="mt-0.5 text-[11px] text-gray-500">{r.cuisines}</p>
              <div className="mt-2 flex items-center gap-3 text-[11px] text-gray-400">
                <span className="flex items-center gap-0.5">
                  <Clock className="size-3" /> {r.time}
                </span>
                <span className="flex items-center gap-0.5">
                  <MapPin className="size-3" /> {r.distance}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
