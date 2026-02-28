"use client";

import { MapPin, Truck, Phone, Clock, Check, Navigation } from "lucide-react";

interface DeliveryTrackingScreenProps {
  title?: string;
  primaryColor?: string;
  items?: unknown[];
  variant?: "mobile" | "desktop";
}

const TIMELINE_STEPS = [
  { label: "Picked Up", time: "2:30 PM", done: true },
  { label: "In Transit", time: "2:55 PM", done: true, active: true },
  { label: "Near You", time: "~3:15 PM", done: false },
  { label: "Delivered", time: "--", done: false },
];

export function DeliveryTrackingScreen({
  title = "Track Delivery",
  primaryColor = "#3b82f6",
  variant = "mobile",
}: DeliveryTrackingScreenProps) {
  const desktop = variant === "desktop";

  return (
    <div className={`flex h-full flex-col overflow-y-auto ${desktop ? "px-8 pt-6 pb-4" : "px-5 pt-4 pb-2"}`}>
      <p className={`font-bold text-gray-900 ${desktop ? "text-xl" : "text-lg"}`}>{title}</p>

      {/* Map area */}
      <div className="mt-3 relative rounded-xl bg-gray-100 border border-gray-200 overflow-hidden" style={{ minHeight: desktop ? 200 : 150 }}>
        {/* Dashed path */}
        <svg className="absolute inset-0 w-full h-full" viewBox="0 0 300 150" preserveAspectRatio="none">
          <path
            d="M 40 120 Q 100 30 160 80 T 260 40"
            fill="none"
            stroke="#9ca3af"
            strokeWidth="2"
            strokeDasharray="6 4"
          />
          <circle cx="40" cy="120" r="5" fill="#10b981" />
          <circle cx="260" cy="40" r="5" fill="#ef4444" />
        </svg>
        {/* Truck marker */}
        <div
          className="absolute flex items-center justify-center size-9 rounded-full text-white shadow-lg"
          style={{ backgroundColor: primaryColor, top: "40%", left: "50%", transform: "translate(-50%, -50%)" }}
        >
          <Truck className="size-4" />
        </div>
        {/* Labels */}
        <span className="absolute bottom-2 left-3 text-[9px] font-medium text-gray-500 bg-white/80 px-1.5 py-0.5 rounded">Whitefield</span>
        <span className="absolute top-2 right-3 text-[9px] font-medium text-gray-500 bg-white/80 px-1.5 py-0.5 rounded">Koramangala</span>
      </div>

      {/* ETA card overlay */}
      <div className="mt-3 rounded-xl border border-gray-100 bg-white p-3.5 shadow-sm">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs text-gray-400 font-medium">Estimated Arrival</p>
            <p className="text-lg font-bold text-gray-900 mt-0.5">15 min</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <div
                className="flex size-8 items-center justify-center rounded-full text-white text-xs font-bold"
                style={{ backgroundColor: primaryColor }}
              >
                SK
              </div>
              <div>
                <p className="text-sm font-semibold text-gray-900">Suresh K.</p>
                <p className="text-[10px] text-gray-400">Delivery Partner</p>
              </div>
            </div>
            <button
              className="flex size-8 items-center justify-center rounded-full text-white"
              style={{ backgroundColor: "#10b981" }}
            >
              <Phone className="size-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Order info */}
      <div className="mt-3 rounded-xl border border-gray-100 bg-gray-50 p-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Clock className="size-3.5 text-gray-400" />
            <span className="text-xs font-medium text-gray-500">#DEL-2026-8832</span>
          </div>
          <div className="flex items-center gap-1.5">
            <MapPin className="size-3 text-gray-400" />
            <span className="text-[11px] text-gray-500">Whitefield → Koramangala</span>
          </div>
        </div>
      </div>

      {/* Delivery timeline */}
      <div className="mt-4">
        <p className="text-sm font-semibold text-gray-900 mb-3">Delivery Status</p>
        <div className="flex items-start justify-between">
          {TIMELINE_STEPS.map((step, i) => {
            const isLast = i === TIMELINE_STEPS.length - 1;
            return (
              <div key={step.label} className="flex flex-1 flex-col items-center text-center relative">
                {/* Connector line */}
                {!isLast && (
                  <div
                    className={`absolute top-3 left-1/2 w-full h-0.5 ${
                      step.done && TIMELINE_STEPS[i + 1].done ? "" : "bg-gray-200"
                    }`}
                    style={
                      step.done && TIMELINE_STEPS[i + 1].done
                        ? { backgroundColor: primaryColor }
                        : step.done
                        ? { background: `linear-gradient(to right, ${primaryColor}, #d1d5db)` }
                        : undefined
                    }
                  />
                )}
                {/* Dot / check */}
                <div
                  className={`relative z-10 flex size-6 items-center justify-center rounded-full ${
                    step.done
                      ? "text-white"
                      : "border-2 border-gray-200 bg-white"
                  } ${step.active ? "ring-2 ring-offset-1" : ""}`}
                  style={
                    step.done
                      ? { backgroundColor: primaryColor }
                      : undefined
                  }
                >
                  {step.done ? (
                    step.active ? <Navigation className="size-3" /> : <Check className="size-3" />
                  ) : (
                    <div className="size-2 rounded-full bg-gray-300" />
                  )}
                </div>
                <p className={`mt-1.5 text-[10px] font-medium ${step.done ? "text-gray-900" : "text-gray-400"}`}>
                  {step.label}
                </p>
                <p className="text-[9px] text-gray-400">{step.time}</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Contact driver button */}
      <div className="mt-auto pt-3">
        <button
          className="w-full flex items-center justify-center gap-2 rounded-xl py-3 text-sm font-semibold text-white"
          style={{ backgroundColor: primaryColor }}
        >
          <Phone className="size-4" />
          Contact Driver
        </button>
      </div>
    </div>
  );
}
