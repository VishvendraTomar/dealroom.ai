"use client";

import { RotateCw, Plus, Eye, Home, ChevronLeft } from "lucide-react";

interface VirtualTourScreenProps {
  title?: string;
  primaryColor?: string;
  items?: unknown[];
  variant?: "mobile" | "desktop";
}

const ROOMS = ["Living Room", "Kitchen", "Master Bedroom", "Balcony"];

const HOTSPOTS = [
  { top: "30%", left: "25%" },
  { top: "50%", left: "65%" },
  { top: "70%", left: "40%" },
];

export function VirtualTourScreen({
  title = "Virtual Tour",
  primaryColor = "#3b82f6",
  variant = "mobile",
}: VirtualTourScreenProps) {
  const desktop = variant === "desktop";

  return (
    <div className={`flex h-full flex-col overflow-y-auto ${desktop ? "px-8 pt-6 pb-4" : "px-5 pt-4 pb-2"}`}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <ChevronLeft className="size-4 text-gray-600" />
          <p className="text-sm font-bold text-gray-900">{title}</p>
        </div>
        <div className="flex items-center gap-1.5 rounded-full bg-gray-100 px-2.5 py-1">
          <Eye className="size-3 text-gray-500" />
          <span className="text-[10px] text-gray-500">360</span>
        </div>
      </div>

      {/* 360 view area */}
      <div className="relative mt-3 w-full rounded-xl bg-gray-800 overflow-hidden" style={{ aspectRatio: desktop ? "16/9" : "4/3" }}>
        {/* 360 content placeholder */}
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <RotateCw className="size-10 text-gray-500 mb-2" />
          <span className="text-sm font-medium text-gray-400">360{"\u00B0"} View</span>
          <span className="text-[10px] text-gray-500 mt-0.5">Drag to rotate</span>
        </div>

        {/* Hotspot markers */}
        {HOTSPOTS.map((spot, i) => (
          <button
            key={i}
            className="absolute flex size-7 items-center justify-center rounded-full border-2 border-white/60 text-white shadow-lg"
            style={{
              top: spot.top,
              left: spot.left,
              backgroundColor: `${primaryColor}cc`,
            }}
          >
            <Plus className="size-3.5" />
          </button>
        ))}

        {/* Room label overlay */}
        <div className="absolute top-3 left-3 rounded-full bg-black/40 backdrop-blur-sm px-3 py-1">
          <div className="flex items-center gap-1.5">
            <Home className="size-3 text-white/80" />
            <span className="text-[11px] font-medium text-white">Living Room</span>
          </div>
        </div>
      </div>

      {/* Room selector tabs */}
      <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
        {ROOMS.map((room, i) => (
          <button
            key={room}
            className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-medium ${
              i === 0
                ? "text-white"
                : "border border-gray-200 bg-white text-gray-600"
            }`}
            style={i === 0 ? { backgroundColor: primaryColor } : undefined}
          >
            {room}
          </button>
        ))}
      </div>

      {/* Info card */}
      <div className="mt-4 rounded-xl border border-gray-100 bg-gray-50 p-4">
        <div className="flex items-center gap-2 mb-2">
          <div
            className="flex size-8 items-center justify-center rounded-lg"
            style={{ backgroundColor: `${primaryColor}15` }}
          >
            <Home className="size-4" style={{ color: primaryColor }} />
          </div>
          <div>
            <p className="text-sm font-semibold text-gray-900">Living Room</p>
            <p className="text-[11px] text-gray-500">18 x 14 ft</p>
          </div>
        </div>
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <div className="size-1.5 rounded-full bg-emerald-400" />
            <span className="text-xs text-gray-600">East-facing, Natural light</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="size-1.5 rounded-full bg-emerald-400" />
            <span className="text-xs text-gray-600">Italian marble flooring</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="size-1.5 rounded-full bg-emerald-400" />
            <span className="text-xs text-gray-600">Connected to dining & balcony</span>
          </div>
        </div>
      </div>

      {/* CTA */}
      <div className="mt-4 mb-2">
        <button
          className="w-full rounded-xl py-3 text-sm font-semibold text-white shadow-md"
          style={{ backgroundColor: primaryColor }}
        >
          Schedule Visit
        </button>
      </div>
    </div>
  );
}
