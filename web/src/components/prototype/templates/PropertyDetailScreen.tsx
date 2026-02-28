"use client";

import { Bed, Bath, Maximize, Building2, Dumbbell, Waves, ParkingCircle, Trees, Shield, Users, Heart, MapPin, ChevronLeft } from "lucide-react";

interface PropertyDetailScreenProps {
  title?: string;
  primaryColor?: string;
  items?: unknown[];
  variant?: "mobile" | "desktop";
}

const AMENITIES = [
  { label: "Gym", icon: Dumbbell },
  { label: "Pool", icon: Waves },
  { label: "Parking", icon: ParkingCircle },
  { label: "Garden", icon: Trees },
  { label: "Security", icon: Shield },
  { label: "Clubhouse", icon: Users },
];

export function PropertyDetailScreen({
  title = "3 BHK Apartment - Prestige Lakeside",
  primaryColor = "#3b82f6",
  variant = "mobile",
}: PropertyDetailScreenProps) {
  const desktop = variant === "desktop";

  return (
    <div className="flex h-full flex-col overflow-y-auto">
      {/* Image gallery */}
      <div className="relative shrink-0 h-48 bg-gray-100 flex items-center justify-center">
        <span className="text-sm text-gray-300 font-medium">Property Gallery</span>
        {/* Back button */}
        <button className="absolute top-3 left-3 flex size-8 items-center justify-center rounded-full bg-white/80 backdrop-blur-sm shadow-sm">
          <ChevronLeft className="size-4 text-gray-700" />
        </button>
        {/* Heart */}
        <button className="absolute top-3 right-3 flex size-8 items-center justify-center rounded-full bg-white/80 backdrop-blur-sm shadow-sm">
          <Heart className="size-4 text-gray-400" />
        </button>
        {/* Counter */}
        <div className="absolute bottom-2 right-2 rounded-full bg-black/50 px-2 py-0.5">
          <span className="text-[10px] font-medium text-white">1/8</span>
        </div>
      </div>

      {/* Content */}
      <div className={`flex-1 ${desktop ? "px-8 pt-5" : "px-5 pt-4"}`}>
        {/* Price */}
        <div className="flex items-baseline gap-2">
          <span className="text-xl font-bold" style={{ color: primaryColor }}>{"\u20B9"}95,00,000</span>
          <span className="text-[11px] text-gray-400">EMI from {"\u20B9"}42,500/mo</span>
        </div>

        {/* Title */}
        <p className="mt-1.5 text-sm font-semibold text-gray-900">{title}</p>
        <div className="mt-0.5 flex items-center gap-1">
          <MapPin className="size-3 text-gray-400" />
          <span className="text-[11px] text-gray-500">Whitefield, Bangalore</span>
        </div>

        {/* Details row */}
        <div className={`mt-4 grid gap-2 ${desktop ? "grid-cols-4" : "grid-cols-4"}`}>
          {[
            { icon: Bed, value: "3", label: "Beds" },
            { icon: Bath, value: "2", label: "Baths" },
            { icon: Maximize, value: "1,450", label: "sqft" },
            { icon: Building2, value: "12th", label: "Floor" },
          ].map((detail) => (
            <div
              key={detail.label}
              className="flex flex-col items-center rounded-xl border border-gray-100 bg-gray-50 py-2.5"
            >
              <detail.icon className="size-4 mb-1" style={{ color: primaryColor }} />
              <span className="text-xs font-bold text-gray-900">{detail.value}</span>
              <span className="text-[9px] text-gray-500">{detail.label}</span>
            </div>
          ))}
        </div>

        {/* Amenities */}
        <div className="mt-5">
          <p className="text-sm font-semibold text-gray-900 mb-2">Amenities</p>
          <div className={`grid gap-2 ${desktop ? "grid-cols-4" : "grid-cols-3"}`}>
            {AMENITIES.map((amenity) => (
              <div
                key={amenity.label}
                className="flex flex-col items-center gap-1 rounded-xl border border-gray-100 bg-white py-2.5"
              >
                <amenity.icon className="size-4 text-gray-500" />
                <span className="text-[10px] text-gray-600">{amenity.label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Floor Plan */}
        <div className="mt-5">
          <p className="text-sm font-semibold text-gray-900 mb-2">Floor Plan</p>
          <div className="h-28 rounded-xl border border-gray-100 bg-gray-50 flex items-center justify-center">
            <span className="text-xs text-gray-300">Floor Plan Preview</span>
          </div>
        </div>
      </div>

      {/* CTA */}
      <div className={`shrink-0 border-t border-gray-100 bg-white ${desktop ? "px-8 py-4" : "px-5 py-3"}`}>
        <div className="flex gap-2">
          <button
            className="flex-1 rounded-xl py-3 text-sm font-semibold text-white shadow-md"
            style={{ backgroundColor: primaryColor }}
          >
            Contact Agent
          </button>
          <button
            className="flex-1 rounded-xl border-2 py-3 text-sm font-semibold"
            style={{ borderColor: primaryColor, color: primaryColor }}
          >
            Schedule Visit
          </button>
        </div>
      </div>
    </div>
  );
}
