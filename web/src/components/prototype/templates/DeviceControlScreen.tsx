"use client";

import { ArrowLeft, Minus, Plus } from "lucide-react";

interface DeviceControlScreenProps {
  title?: string;
  primaryColor?: string;
  items?: unknown[];
  variant?: "mobile" | "desktop";
}

const MODES = [
  { label: "Cool", active: true },
  { label: "Heat", active: false },
  { label: "Auto", active: false },
  { label: "Fan", active: false },
];

const SCHEDULE = [
  { days: "Mon-Fri", ranges: "22\u00B0C 10PM-6AM, 24\u00B0C 6AM-10PM" },
];

const HISTORY_POINTS = [18, 20, 22, 23, 24, 24, 23, 22, 21, 22, 23, 24];

export function DeviceControlScreen({
  title = "Smart Thermostat",
  primaryColor = "#3b82f6",
  variant = "mobile",
}: DeviceControlScreenProps) {
  const desktop = variant === "desktop";

  const maxVal = Math.max(...HISTORY_POINTS);
  const minVal = Math.min(...HISTORY_POINTS);
  const range = maxVal - minVal || 1;

  return (
    <div className={`flex h-full flex-col overflow-y-auto ${desktop ? "px-8 pt-6 pb-4" : "px-5 pt-4 pb-2"}`}>
      {/* Header */}
      <div className="flex items-center gap-2 mb-5">
        <button className="text-gray-500">
          <ArrowLeft className="size-5" />
        </button>
        <p className={`font-bold text-gray-900 ${desktop ? "text-xl" : "text-lg"}`}>{title}</p>
      </div>

      {/* Temperature ring */}
      <div className="flex items-center justify-center mb-5">
        <div className="relative flex items-center justify-center">
          {/* Ring */}
          <div
            className="rounded-full flex items-center justify-center"
            style={{
              width: desktop ? 180 : 150,
              height: desktop ? 180 : 150,
              border: `6px solid ${primaryColor}20`,
              background: `conic-gradient(${primaryColor} 0deg, ${primaryColor} 270deg, ${primaryColor}20 270deg, ${primaryColor}20 360deg)`,
              WebkitMask: `radial-gradient(circle, transparent ${desktop ? "58%" : "56%"}, black ${desktop ? "59%" : "57%"})`,
              mask: `radial-gradient(circle, transparent ${desktop ? "58%" : "56%"}, black ${desktop ? "59%" : "57%"})`,
            }}
          />
          {/* Center content */}
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className={`font-bold text-gray-900 ${desktop ? "text-3xl" : "text-2xl"}`}>23&deg;C</span>
            <span className="text-[10px] text-gray-400 mt-0.5">Target: 24&deg;C</span>
          </div>
          {/* +/- buttons */}
          <button
            className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-3 flex items-center justify-center rounded-full bg-gray-100 text-gray-600"
            style={{ width: 32, height: 32 }}
          >
            <Minus className="size-4" />
          </button>
          <button
            className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-3 flex items-center justify-center rounded-full text-white"
            style={{ width: 32, height: 32, backgroundColor: primaryColor }}
          >
            <Plus className="size-4" />
          </button>
        </div>
      </div>

      {/* Current vs Target */}
      <div className="flex justify-center gap-6 mb-5">
        <div className="text-center">
          <p className="text-[10px] text-gray-400">Current</p>
          <p className="text-sm font-semibold text-gray-900">23&deg;C</p>
        </div>
        <div className="w-px bg-gray-200" />
        <div className="text-center">
          <p className="text-[10px] text-gray-400">Target</p>
          <p className="text-sm font-semibold" style={{ color: primaryColor }}>24&deg;C</p>
        </div>
      </div>

      {/* Mode selector */}
      <div className="mb-5">
        <p className="text-xs font-semibold text-gray-900 mb-2">Mode</p>
        <div className="flex gap-2">
          {MODES.map((mode) => (
            <button
              key={mode.label}
              className={`flex-1 rounded-lg py-2 text-xs font-medium ${
                mode.active ? "text-white" : "text-gray-600 border border-gray-200"
              }`}
              style={mode.active ? { backgroundColor: primaryColor } : undefined}
            >
              {mode.label}
            </button>
          ))}
        </div>
      </div>

      {/* Schedule */}
      <div className="mb-5">
        <p className="text-xs font-semibold text-gray-900 mb-2">Schedule</p>
        {SCHEDULE.map((s, i) => (
          <div key={i} className="rounded-lg border border-gray-100 bg-gray-50 px-3 py-2">
            <p className="text-xs font-medium text-gray-700">{s.days}</p>
            <p className="text-[10px] text-gray-500">{s.ranges}</p>
          </div>
        ))}
      </div>

      {/* Automation toggle */}
      <div className="flex items-center justify-between rounded-lg border border-gray-100 bg-white px-3 py-2.5 mb-5">
        <div>
          <p className="text-xs font-medium text-gray-900">Turn off when nobody home</p>
          <p className="text-[10px] text-gray-400">Automation</p>
        </div>
        <div
          className="rounded-full flex items-center px-0.5"
          style={{ width: 36, height: 20, backgroundColor: primaryColor }}
        >
          <div className="ml-auto rounded-full bg-white" style={{ width: 16, height: 16 }} />
        </div>
      </div>

      {/* History sparkline */}
      <div>
        <p className="text-xs font-semibold text-gray-900 mb-2">Last 24h</p>
        <div className="rounded-lg border border-gray-100 bg-gray-50 p-3">
          <svg viewBox="0 0 200 60" className="w-full h-12">
            {/* Area */}
            <path
              d={
                `M0,${60 - ((HISTORY_POINTS[0] - minVal) / range) * 50} ` +
                HISTORY_POINTS.map(
                  (v, i) =>
                    `L${(i / (HISTORY_POINTS.length - 1)) * 200},${60 - ((v - minVal) / range) * 50}`
                ).join(" ") +
                ` L200,60 L0,60 Z`
              }
              fill={`${primaryColor}20`}
            />
            {/* Line */}
            <polyline
              points={HISTORY_POINTS.map(
                (v, i) =>
                  `${(i / (HISTORY_POINTS.length - 1)) * 200},${60 - ((v - minVal) / range) * 50}`
              ).join(" ")}
              fill="none"
              stroke={primaryColor}
              strokeWidth="2"
            />
          </svg>
        </div>
      </div>
    </div>
  );
}
