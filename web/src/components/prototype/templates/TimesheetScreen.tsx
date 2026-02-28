"use client";

import { ChevronLeft, ChevronRight, Clock, Check, Briefcase, Timer } from "lucide-react";

interface TimesheetScreenProps {
  title?: string;
  primaryColor?: string;
  items?: unknown[];
  variant?: "mobile" | "desktop";
}

const WEEK_DAYS = [
  { day: "Mon", hours: 8, date: "24" },
  { day: "Tue", hours: 7.5, date: "25" },
  { day: "Wed", hours: 8, date: "26" },
  { day: "Thu", hours: 8, date: "27" },
  { day: "Fri", hours: 6, date: "28" },
  { day: "Sat", hours: 0, date: "1" },
  { day: "Sun", hours: 0, date: "2" },
];

function getHourColor(hours: number): string {
  if (hours >= 8) return "bg-green-500";
  if (hours >= 4) return "bg-yellow-400";
  return "bg-gray-200";
}

function getHourTextColor(hours: number): string {
  if (hours >= 8) return "text-green-700";
  if (hours >= 4) return "text-yellow-700";
  return "text-gray-400";
}

export function TimesheetScreen({
  title = "Timesheet",
  primaryColor = "#3b82f6",
  variant = "mobile",
}: TimesheetScreenProps) {
  const desktop = variant === "desktop";
  const totalHours = WEEK_DAYS.reduce((sum, d) => sum + d.hours, 0);

  return (
    <div className={`flex h-full flex-col overflow-y-auto ${desktop ? "px-8 pt-6 pb-4" : "px-5 pt-4 pb-2"}`}>
      <p className={`font-bold text-gray-900 ${desktop ? "text-xl" : "text-lg"}`}>{title}</p>

      {/* Week selector */}
      <div className="mt-3 flex items-center justify-between rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5">
        <button className="flex items-center justify-center size-7 rounded-lg bg-white border border-gray-100">
          <ChevronLeft className="size-4 text-gray-500" />
        </button>
        <span className="text-sm font-semibold text-gray-900">Feb 24 - Mar 1</span>
        <button className="flex items-center justify-center size-7 rounded-lg bg-white border border-gray-100">
          <ChevronRight className="size-4 text-gray-500" />
        </button>
      </div>

      {/* Week grid */}
      <div className="mt-4">
        <div className="grid grid-cols-7 gap-1.5">
          {WEEK_DAYS.map((d) => (
            <div key={d.day} className="flex flex-col items-center">
              <span className="text-[9px] font-medium text-gray-400 mb-1">{d.day}</span>
              <div
                className={`flex size-10 items-center justify-center rounded-xl ${
                  d.hours > 0 ? getHourColor(d.hours) : "bg-gray-100"
                } ${d.hours >= 8 ? "text-white" : d.hours >= 4 ? "text-yellow-900" : "text-gray-400"}`}
              >
                <span className="text-xs font-bold">{d.hours > 0 ? d.hours : "-"}</span>
              </div>
              <span className="text-[9px] text-gray-400 mt-1">{d.date}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Total hours */}
      <div className="mt-4 rounded-xl border border-gray-100 bg-gray-50 p-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Timer className="size-4" style={{ color: primaryColor }} />
            <span className="text-sm font-semibold text-gray-900">Total Hours</span>
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-lg font-bold text-gray-900">{totalHours}</span>
            <span className="text-xs text-gray-400">/ 40 hours</span>
          </div>
        </div>
        {/* Progress bar */}
        <div className="mt-2 h-2 w-full rounded-full bg-gray-200">
          <div
            className="h-full rounded-full transition-all"
            style={{ width: `${(totalHours / 40) * 100}%`, backgroundColor: primaryColor }}
          />
        </div>
      </div>

      {/* Project selector */}
      <div className="mt-4">
        <p className="text-sm font-semibold text-gray-900 mb-2">Project</p>
        <div className="space-y-2">
          <div
            className="flex items-center gap-3 rounded-xl border-2 p-3"
            style={{ borderColor: primaryColor, backgroundColor: `${primaryColor}08` }}
          >
            <Briefcase className="size-4" style={{ color: primaryColor }} />
            <div className="flex-1">
              <p className="text-sm font-medium text-gray-900">DealRoom AI</p>
              <p className="text-[10px] text-gray-400">Active project</p>
            </div>
            <Check className="size-4" style={{ color: primaryColor }} />
          </div>
          <div className="flex items-center gap-3 rounded-xl border border-gray-100 bg-white p-3">
            <Briefcase className="size-4 text-gray-400" />
            <div className="flex-1">
              <p className="text-sm font-medium text-gray-600">Client Portal</p>
              <p className="text-[10px] text-gray-400">Secondary</p>
            </div>
          </div>
        </div>
      </div>

      {/* Status + Submit */}
      <div className="mt-auto pt-3 space-y-2">
        <div className="flex items-center justify-center gap-1.5">
          <Check className="size-3 text-green-500" />
          <span className="text-[11px] text-gray-500">Last week: <span className="font-medium text-green-600">Approved</span></span>
        </div>
        <button
          className="w-full flex items-center justify-center gap-2 rounded-xl py-3 text-sm font-semibold text-white"
          style={{ backgroundColor: primaryColor }}
        >
          <Clock className="size-4" />
          Submit for Approval
        </button>
      </div>
    </div>
  );
}
