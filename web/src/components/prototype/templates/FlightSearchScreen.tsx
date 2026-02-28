"use client";

import { Plane, ArrowLeftRight, CalendarDays, Users, Clock, ChevronRight, Armchair } from "lucide-react";

interface FlightSearchScreenProps {
  title?: string;
  primaryColor?: string;
  items?: unknown[];
  variant?: "mobile" | "desktop";
}

const TRIP_TYPES = ["One Way", "Round Trip", "Multi-City"];

const FLIGHTS = [
  {
    airline: "IndiGo",
    code: "6E-234",
    depart: "06:30",
    arrive: "08:20",
    duration: "1h 50m",
    price: 4250,
    stops: "Non-stop",
  },
  {
    airline: "Air India",
    code: "AI-802",
    depart: "09:15",
    arrive: "11:10",
    duration: "1h 55m",
    price: 5100,
    stops: "Non-stop",
  },
  {
    airline: "Vistara",
    code: "UK-845",
    depart: "14:30",
    arrive: "18:00",
    duration: "3h 30m",
    price: 3800,
    stops: "1 Stop (HYD)",
  },
];

export function FlightSearchScreen({
  title = "Search Flights",
  primaryColor = "#0770e3",
  variant = "mobile",
}: FlightSearchScreenProps) {
  const desktop = variant === "desktop";
  return (
    <div className={`flex h-full flex-col overflow-y-auto ${desktop ? "px-8 pt-6 pb-4" : "px-5 pt-4 pb-2"}`}>
      <p className={`font-bold text-gray-900 ${desktop ? "text-xl" : "text-lg"}`}>{title}</p>

      {/* Trip type pills */}
      <div className="mt-3 flex gap-2">
        {TRIP_TYPES.map((t, i) => (
          <button
            key={t}
            className={`rounded-full px-3 py-1.5 text-xs font-medium ${
              i === 1
                ? "text-white"
                : "border border-gray-200 bg-white text-gray-600"
            }`}
            style={i === 1 ? { backgroundColor: primaryColor } : undefined}
          >
            {t}
          </button>
        ))}
      </div>

      {/* From / To */}
      <div className="mt-4 rounded-xl border border-gray-200 bg-white p-3">
        <div className="flex items-center gap-3">
          <div className="flex-1">
            <p className="text-[10px] font-medium text-gray-400 uppercase tracking-wide">From</p>
            <p className="text-sm font-bold text-gray-900 mt-0.5">Bangalore (BLR)</p>
          </div>
          <div
            className="flex size-8 items-center justify-center rounded-full"
            style={{ backgroundColor: `${primaryColor}15` }}
          >
            <ArrowLeftRight className="size-4" style={{ color: primaryColor }} />
          </div>
          <div className="flex-1 text-right">
            <p className="text-[10px] font-medium text-gray-400 uppercase tracking-wide">To</p>
            <p className="text-sm font-bold text-gray-900 mt-0.5">Mumbai (BOM)</p>
          </div>
        </div>
      </div>

      {/* Date pickers */}
      <div className="mt-3 flex gap-2">
        <div className="flex-1 rounded-xl border border-gray-200 bg-white p-3">
          <div className="flex items-center gap-1.5">
            <CalendarDays className="size-3.5 text-gray-400" />
            <p className="text-[10px] font-medium text-gray-400 uppercase tracking-wide">Depart</p>
          </div>
          <p className="text-sm font-bold text-gray-900 mt-1">Mar 5</p>
        </div>
        <div className="flex-1 rounded-xl border border-gray-200 bg-white p-3">
          <div className="flex items-center gap-1.5">
            <CalendarDays className="size-3.5 text-gray-400" />
            <p className="text-[10px] font-medium text-gray-400 uppercase tracking-wide">Return</p>
          </div>
          <p className="text-sm font-bold text-gray-900 mt-1">Mar 8</p>
        </div>
      </div>

      {/* Travelers + Class */}
      <div className="mt-3 flex gap-2">
        <div className="flex-1 rounded-xl border border-gray-200 bg-white p-3">
          <div className="flex items-center gap-1.5">
            <Users className="size-3.5 text-gray-400" />
            <p className="text-[10px] font-medium text-gray-400 uppercase">Travelers</p>
          </div>
          <p className="text-xs font-semibold text-gray-900 mt-1">2 Adults, 1 Child</p>
        </div>
        <div className="flex-1 rounded-xl border border-gray-200 bg-white p-3">
          <div className="flex items-center gap-1.5">
            <Armchair className="size-3.5 text-gray-400" />
            <p className="text-[10px] font-medium text-gray-400 uppercase">Class</p>
          </div>
          <p className="text-xs font-semibold text-gray-900 mt-1">Economy</p>
        </div>
      </div>

      {/* Search button */}
      <button
        className="mt-4 w-full rounded-xl py-3 text-sm font-semibold text-white shadow-md"
        style={{ backgroundColor: primaryColor }}
      >
        Search Flights
      </button>

      {/* Results */}
      <p className="mt-4 text-xs font-semibold text-gray-500 uppercase tracking-wide">Results</p>
      <div className="mt-2 space-y-2">
        {FLIGHTS.map((f, i) => (
          <div
            key={i}
            className="rounded-xl border border-gray-100 bg-white p-3"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-gray-900">{f.airline}</p>
                <p className="text-[10px] text-gray-400">{f.code}</p>
              </div>
              <div className="text-right">
                <p className="text-sm font-bold" style={{ color: primaryColor }}>
                  ₹{f.price.toLocaleString("en-IN")}
                </p>
                <p className="text-[10px] text-gray-400">per person</p>
              </div>
            </div>
            <div className="mt-2 flex items-center gap-2">
              <span className="text-sm font-semibold text-gray-900">{f.depart}</span>
              <div className="flex flex-1 flex-col items-center">
                <span className="flex items-center gap-0.5 text-[10px] text-gray-400">
                  <Clock className="size-2.5" /> {f.duration}
                </span>
                <div className="mt-0.5 h-px w-full bg-gray-200 relative">
                  <Plane className="size-3 absolute -top-1.5 left-1/2 -translate-x-1/2 text-gray-400" />
                </div>
                <span className="mt-0.5 text-[10px] text-gray-400">{f.stops}</span>
              </div>
              <span className="text-sm font-semibold text-gray-900">{f.arrive}</span>
            </div>
            <div className="mt-2 flex justify-end">
              <button
                className="flex items-center gap-0.5 text-xs font-semibold"
                style={{ color: primaryColor }}
              >
                Select <ChevronRight className="size-3" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
