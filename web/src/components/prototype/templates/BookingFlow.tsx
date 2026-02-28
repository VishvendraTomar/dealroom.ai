"use client";

import { Check } from "lucide-react";

/* eslint-disable @typescript-eslint/no-explicit-any */
interface BookingFlowProps {
  title?: string;
  primaryColor?: string;
  items?: unknown[];
  variant?: "mobile" | "desktop";
  projectName?: string;
  clientName?: string;
  industry?: string;
  appName?: string;
  appType?: string;
  customData?: Record<string, any>;
  onNavigate?: (target: string) => void;
  [key: string]: unknown;
}

function detectIndustry(industry?: string, projectName?: string): string {
  const check = [industry, projectName].filter(Boolean).join(" ").toLowerCase();
  if (check.match(/health|hospital|medical|clinic|doctor|patient/)) return "healthcare";
  if (check.match(/food|restaurant/)) return "food";
  if (check.match(/travel|hotel|flight/)) return "travel";
  if (check.match(/real.?estate|property/)) return "realestate";
  if (check.match(/edu|learn|school/)) return "education";
  return "";
}

const INDUSTRY_CONFIG: Record<string, { title: string; steps: string[]; dateLabel: string; timeLabel: string; cta: string; provider?: string }> = {
  healthcare: {
    title: "Book Appointment",
    steps: ["Doctor", "Date", "Confirm"],
    dateLabel: "Select Date",
    timeLabel: "Available Slots",
    cta: "Confirm Appointment",
    provider: "Dr. Anita Sharma · Cardiologist",
  },
  food: {
    title: "Reserve Table",
    steps: ["Date", "Time", "Guests"],
    dateLabel: "When?",
    timeLabel: "Available Times",
    cta: "Confirm Reservation",
  },
  travel: {
    title: "Book Stay",
    steps: ["Dates", "Room", "Confirm"],
    dateLabel: "Check-in Date",
    timeLabel: "Room Types",
    cta: "Book Now",
  },
  realestate: {
    title: "Schedule Visit",
    steps: ["Date", "Time", "Confirm"],
    dateLabel: "Preferred Date",
    timeLabel: "Available Slots",
    cta: "Schedule Visit",
  },
  education: {
    title: "Enroll in Course",
    steps: ["Plan", "Payment", "Confirm"],
    dateLabel: "Start Date",
    timeLabel: "Batch Timings",
    cta: "Enroll Now",
  },
};

const FALLBACK_CONFIG = {
  title: "Book Session",
  steps: ["Date", "Time", "Confirm"],
  dateLabel: "Select Date",
  timeLabel: "Available Slots",
  cta: "Confirm Booking",
};

const TIME_SLOTS = [
  "9:00 AM", "9:30 AM", "10:00 AM", "10:30 AM",
  "11:00 AM", "11:30 AM", "2:00 PM", "2:30 PM",
  "3:00 PM", "3:30 PM", "4:00 PM", "4:30 PM",
];

const DATES = [
  { day: "Mon", date: "24", active: false },
  { day: "Tue", date: "25", active: true },
  { day: "Wed", date: "26", active: false },
  { day: "Thu", date: "27", active: false },
  { day: "Fri", date: "28", active: false },
];

export function BookingFlow({
  title,
  primaryColor = "#3b82f6",
  variant = "mobile",
  projectName,
  industry,
  customData,
  onNavigate,
}: BookingFlowProps) {
  const desktop = variant === "desktop";
  const detected = detectIndustry(industry, projectName);
  const config = INDUSTRY_CONFIG[detected] || FALLBACK_CONFIG;

  const displayTitle = customData?.title || title || config.title;
  const steps = customData?.steps || config.steps;
  const dateLabel = customData?.dateLabel || config.dateLabel;
  const timeLabel = customData?.timeLabel || config.timeLabel;
  const cta = customData?.ctaText || config.cta;
  const provider = customData?.provider || ("provider" in config ? config.provider : undefined);
  const slots = customData?.timeSlots || TIME_SLOTS;
  const dates = customData?.dates || DATES;

  return (
    <div className={`flex h-full flex-col overflow-y-auto ${desktop ? "px-8 pt-6 pb-4" : "px-5 pt-4 pb-4"}`}>
      <p className="text-lg font-bold text-gray-900">{displayTitle}</p>

      {/* Provider info (healthcare) */}
      {provider && (
        <div className="mt-2 flex items-center gap-2 rounded-lg bg-gray-50 border border-gray-100 px-3 py-2">
          <div className="flex size-8 items-center justify-center rounded-full text-white text-xs font-bold" style={{ backgroundColor: primaryColor }}>
            {provider.charAt(0)}
          </div>
          <span className="text-sm text-gray-700">{provider}</span>
        </div>
      )}

      {/* Step indicator */}
      <div className={`${provider ? "mt-3" : "mt-3"} flex items-center gap-2`}>
        {steps.map((step: string, i: number) => (
          <div key={step} className="flex items-center gap-2">
            <div
              className={`flex size-6 items-center justify-center rounded-full text-[10px] font-bold ${
                i === 0 ? "text-white" : "border border-gray-300 text-gray-400"
              }`}
              style={i === 0 ? { backgroundColor: primaryColor } : undefined}
            >
              {i === 0 ? <Check className="size-3" /> : i + 1}
            </div>
            <span className={`text-xs ${i === 0 ? "font-semibold text-gray-900" : "text-gray-400"}`}>
              {step}
            </span>
            {i < steps.length - 1 && <div className="w-4 h-px bg-gray-200" />}
          </div>
        ))}
      </div>

      {/* Date picker */}
      <div className="mt-5">
        <p className="text-sm font-semibold text-gray-900 mb-2">{dateLabel}</p>
        <div className="flex gap-2">
          {dates.map((d: any) => (
            <button
              key={d.date}
              className={`flex flex-1 flex-col items-center rounded-xl py-2.5 ${
                d.active ? "text-white shadow-sm" : "border border-gray-200 text-gray-600"
              }`}
              style={d.active ? { backgroundColor: primaryColor } : undefined}
            >
              <span className="text-[10px]">{d.day}</span>
              <span className="text-sm font-bold">{d.date}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Time slots */}
      <div className="mt-5">
        <p className="text-sm font-semibold text-gray-900 mb-2">{timeLabel}</p>
        <div className={`grid gap-2 ${desktop ? "grid-cols-4" : "grid-cols-3"}`}>
          {slots.slice(0, desktop ? 12 : 9).map((t: string, i: number) => (
            <button
              key={t}
              className={`rounded-lg py-2 text-xs font-medium ${
                i === 2 ? "text-white" : "border border-gray-200 text-gray-600"
              }`}
              style={i === 2 ? { backgroundColor: primaryColor } : undefined}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* CTA */}
      <button
        className="mt-auto w-full rounded-xl py-3.5 text-sm font-semibold text-white shadow-md cursor-pointer transition-transform active:scale-[0.98]"
        style={{ backgroundColor: primaryColor }}
        onClick={() => onNavigate?.("payment_screen")}
      >
        {cta}
      </button>
    </div>
  );
}
