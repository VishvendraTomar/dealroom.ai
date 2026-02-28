"use client";

import { Thermometer, Lightbulb, Lock, Wind, Snowflake, Camera, Plus } from "lucide-react";

interface DeviceGridScreenProps {
  title?: string;
  primaryColor?: string;
  items?: unknown[];
  variant?: "mobile" | "desktop";
}

const ROOMS = ["All", "Living Room", "Bedroom", "Kitchen"];

const DEVICES = [
  { name: "Smart Thermostat", icon: Thermometer, value: "23\u00B0C", on: true, room: "Living Room" },
  { name: "Living Room Light", icon: Lightbulb, value: "80%", on: true, room: "Living Room" },
  { name: "Smart Lock", icon: Lock, value: "Locked", on: true, room: "Front Door" },
  { name: "Air Purifier", icon: Wind, value: "AQI 45 Good", on: true, room: "Bedroom" },
  { name: "Bedroom AC", icon: Snowflake, value: "Off", on: false, room: "Bedroom" },
  { name: "Security Camera", icon: Camera, value: "Recording", on: true, room: "Living Room" },
];

export function DeviceGridScreen({
  title = "My Home",
  primaryColor = "#3b82f6",
  variant = "mobile",
}: DeviceGridScreenProps) {
  const desktop = variant === "desktop";

  return (
    <div className={`flex h-full flex-col overflow-y-auto ${desktop ? "px-8 pt-6 pb-4" : "px-5 pt-4 pb-2"}`}>
      {/* Header */}
      <p className={`font-bold text-gray-900 mb-3 ${desktop ? "text-xl" : "text-lg"}`}>{title}</p>

      {/* Room tabs */}
      <div className="flex gap-1.5 mb-4 overflow-x-auto pb-1">
        {ROOMS.map((room, i) => (
          <button
            key={room}
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium ${
              i === 0 ? "text-white" : "border border-gray-200 text-gray-600"
            }`}
            style={i === 0 ? { backgroundColor: primaryColor } : undefined}
          >
            {room}
          </button>
        ))}
      </div>

      {/* Device grid */}
      <div className={`grid gap-2.5 flex-1 ${desktop ? "grid-cols-3" : "grid-cols-2"}`}>
        {DEVICES.map((device) => {
          const Icon = device.icon;
          return (
            <div
              key={device.name}
              className={`rounded-xl border p-3 flex flex-col gap-2 ${
                device.on
                  ? "border-gray-100 bg-white"
                  : "border-gray-100 bg-gray-50"
              }`}
            >
              <div className="flex items-center justify-between">
                <div
                  className="flex items-center justify-center rounded-lg"
                  style={{
                    width: 32,
                    height: 32,
                    backgroundColor: device.on ? `${primaryColor}15` : "#f3f4f6",
                  }}
                >
                  <Icon
                    className="size-4"
                    style={{ color: device.on ? primaryColor : "#9ca3af" }}
                  />
                </div>
                <div
                  className="rounded-full"
                  style={{
                    width: 8,
                    height: 8,
                    backgroundColor: device.on ? "#10b981" : "#d1d5db",
                  }}
                />
              </div>
              <div>
                <p className={`text-xs font-medium truncate ${device.on ? "text-gray-900" : "text-gray-500"}`}>
                  {device.name}
                </p>
                <p className={`text-[10px] ${device.on ? "text-gray-500" : "text-gray-400"}`}>
                  {device.value}
                </p>
              </div>
              <p className="text-[9px] text-gray-400">{device.room}</p>
            </div>
          );
        })}
      </div>

      {/* Add Device button */}
      <button
        className="mt-3 flex items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-gray-200 py-2.5 text-xs font-medium text-gray-500"
      >
        <Plus className="size-3.5" />
        Add Device
      </button>
    </div>
  );
}
