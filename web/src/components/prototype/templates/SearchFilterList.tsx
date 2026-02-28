"use client";

import { Search, Star, MapPin } from "lucide-react";

interface SearchFilterListProps {
  title?: string;
  primaryColor?: string;
  items?: { name: string; category: string; rating: number; price: string; distance: string }[];
  variant?: "mobile" | "desktop";
}

const DEFAULT_ITEMS = [
  { name: "Sunrise Yoga Studio", category: "Yoga", rating: 4.9, price: "$30/session", distance: "0.8 mi" },
  { name: "Peak Performance Gym", category: "Fitness", rating: 4.7, price: "$45/month", distance: "1.2 mi" },
  { name: "Serenity Spa & Wellness", category: "Spa", rating: 4.8, price: "$85/visit", distance: "2.1 mi" },
  { name: "NutriLife Clinic", category: "Nutrition", rating: 4.6, price: "$120/consult", distance: "0.5 mi" },
];

const FILTERS = ["All", "Yoga", "Fitness", "Spa", "Nutrition"];

export function SearchFilterList({
  title = "Discover",
  primaryColor = "#3b82f6",
  items = DEFAULT_ITEMS,
  variant = "mobile",
}: SearchFilterListProps) {
  const desktop = variant === "desktop";
  return (
    <div className={`flex h-full flex-col overflow-y-auto ${desktop ? "px-8 pt-6 pb-3" : "px-5 pt-4 pb-2"}`}>
      <p className="text-lg font-bold text-gray-900">{title}</p>

      {/* Search bar */}
      <div className="mt-3 flex items-center gap-2 rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5">
        <Search className="size-4 text-gray-400" />
        <span className="text-sm text-gray-400">Search services...</span>
      </div>

      {/* Filter chips */}
      <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
        {FILTERS.map((f, i) => (
          <button
            key={f}
            className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-medium ${
              i === 0
                ? "text-white"
                : "border border-gray-200 bg-white text-gray-600"
            }`}
            style={i === 0 ? { backgroundColor: primaryColor } : undefined}
          >
            {f}
          </button>
        ))}
      </div>

      {/* List */}
      <div className="mt-3 space-y-2">
        {items.map((item, i) => (
          <div
            key={i}
            className="flex gap-3 rounded-xl border border-gray-100 bg-white p-3"
          >
            {/* Thumbnail placeholder */}
            <div className="size-14 shrink-0 rounded-lg bg-gray-100 flex items-center justify-center">
              <span className="text-lg font-bold text-gray-300">
                {item.name.charAt(0)}
              </span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-900 truncate">
                {item.name}
              </p>
              <p className="text-[11px] text-gray-500">{item.category}</p>
              <div className="mt-1 flex items-center gap-2">
                <span className="flex items-center gap-0.5 text-[11px] font-medium text-amber-600">
                  <Star className="size-3 fill-amber-500 text-amber-500" />
                  {item.rating}
                </span>
                <span className="flex items-center gap-0.5 text-[11px] text-gray-400">
                  <MapPin className="size-3" />
                  {item.distance}
                </span>
                <span className="ml-auto text-xs font-semibold" style={{ color: primaryColor }}>
                  {item.price}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
