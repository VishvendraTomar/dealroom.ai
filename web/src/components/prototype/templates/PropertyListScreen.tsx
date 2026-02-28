"use client";

import { Search, MapPin, Heart, Bed, Bath, Maximize } from "lucide-react";

interface PropertyListScreenProps {
  title?: string;
  primaryColor?: string;
  items?: unknown[];
  variant?: "mobile" | "desktop";
}

const FILTERS = ["Any BHK", "Budget", "Ready to Move"];

const PROPERTIES = [
  {
    name: "3 BHK Prestige Lakeside",
    price: "\u20B995L",
    location: "Whitefield",
    sqft: "1,450 sqft",
    beds: 3,
    baths: 2,
    saved: true,
  },
  {
    name: "2 BHK HSR Layout",
    price: "\u20B962L",
    location: "HSR Layout",
    sqft: "1,100 sqft",
    beds: 2,
    baths: 2,
    saved: false,
  },
  {
    name: "4 BHK Villa Sarjapur",
    price: "\u20B91.8Cr",
    location: "Sarjapur Road",
    sqft: "2,800 sqft",
    beds: 4,
    baths: 3,
    saved: false,
  },
];

export function PropertyListScreen({
  title = "Properties",
  primaryColor = "#3b82f6",
  variant = "mobile",
}: PropertyListScreenProps) {
  const desktop = variant === "desktop";

  return (
    <div className={`flex h-full flex-col overflow-y-auto ${desktop ? "px-8 pt-6 pb-4" : "px-5 pt-4 pb-2"}`}>
      <p className="text-lg font-bold text-gray-900">{title}</p>

      {/* Search bar */}
      <div className="mt-3 flex items-center gap-2 rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5">
        <Search className="size-4 text-gray-400" />
        <span className="text-sm text-gray-400">Search Whitefield, Bangalore...</span>
        <MapPin className="size-4 text-gray-400 ml-auto shrink-0" />
      </div>

      {/* Filter pills */}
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

      {/* Property cards */}
      <div className={`mt-3 space-y-3 ${desktop ? "grid grid-cols-2 gap-3 space-y-0" : ""}`}>
        {PROPERTIES.map((prop, i) => (
          <div
            key={i}
            className="rounded-xl border border-gray-100 bg-white overflow-hidden"
          >
            {/* Image placeholder */}
            <div className="relative h-32 bg-gray-100 flex items-center justify-center">
              <span className="text-sm text-gray-300 font-medium">Property Photo</span>
              {/* Heart icon */}
              <button className="absolute top-2 right-2 flex size-7 items-center justify-center rounded-full bg-white/80 backdrop-blur-sm shadow-sm">
                <Heart
                  className={`size-3.5 ${
                    prop.saved ? "fill-red-500 text-red-500" : "text-gray-400"
                  }`}
                />
              </button>
            </div>

            {/* Details */}
            <div className="p-3">
              <div className="flex items-start justify-between">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-gray-900 truncate">{prop.name}</p>
                  <div className="mt-0.5 flex items-center gap-1">
                    <MapPin className="size-3 text-gray-400" />
                    <span className="text-[11px] text-gray-500">{prop.location}</span>
                  </div>
                </div>
                <span className="text-sm font-bold shrink-0 ml-2" style={{ color: primaryColor }}>
                  {prop.price}
                </span>
              </div>

              {/* Bed / Bath / Sqft row */}
              <div className="mt-2.5 flex items-center gap-3 border-t border-gray-50 pt-2.5">
                <span className="flex items-center gap-1 text-[11px] text-gray-500">
                  <Bed className="size-3.5" />
                  {prop.beds} Bed
                </span>
                <span className="flex items-center gap-1 text-[11px] text-gray-500">
                  <Bath className="size-3.5" />
                  {prop.baths} Bath
                </span>
                <span className="flex items-center gap-1 text-[11px] text-gray-500">
                  <Maximize className="size-3.5" />
                  {prop.sqft}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
