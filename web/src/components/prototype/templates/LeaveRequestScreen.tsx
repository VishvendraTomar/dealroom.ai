"use client";

import { Calendar, Check, ChevronRight, CalendarDays } from "lucide-react";

interface LeaveRequestScreenProps {
  title?: string;
  primaryColor?: string;
  items?: unknown[];
  variant?: "mobile" | "desktop";
}

const LEAVE_BALANCES = [
  { type: "Casual", used: 4, total: 12, color: "#3b82f6" },
  { type: "Sick", used: 2, total: 7, color: "#f59e0b" },
  { type: "Earned", used: 6, total: 21, color: "#10b981" },
];

const RECENT_REQUESTS = [
  { dates: "Feb 15-16", type: "Casual", status: "Approved" },
  { dates: "Jan 28", type: "Sick", status: "Approved" },
];

export function LeaveRequestScreen({
  title = "Leave Request",
  primaryColor = "#3b82f6",
  variant = "mobile",
}: LeaveRequestScreenProps) {
  const desktop = variant === "desktop";

  return (
    <div className={`flex h-full flex-col overflow-y-auto ${desktop ? "px-8 pt-6 pb-4" : "px-5 pt-4 pb-2"}`}>
      <p className={`font-bold text-gray-900 ${desktop ? "text-xl" : "text-lg"}`}>{title}</p>

      {/* Leave balance cards */}
      <div className={`mt-4 grid gap-2 ${desktop ? "grid-cols-3" : "grid-cols-3"}`}>
        {LEAVE_BALANCES.map((leave) => {
          const remaining = leave.total - leave.used;
          const pct = ((remaining / leave.total) * 100).toFixed(0);
          return (
            <div key={leave.type} className="rounded-xl border border-gray-100 bg-gray-50 p-2.5">
              <p className="text-[10px] font-medium text-gray-500">{leave.type}</p>
              <p className="text-base font-bold text-gray-900 mt-0.5">
                {remaining}<span className="text-xs text-gray-400 font-normal">/{leave.total}</span>
              </p>
              {/* Progress bar */}
              <div className="mt-1.5 h-1.5 w-full rounded-full bg-gray-200">
                <div
                  className="h-full rounded-full transition-all"
                  style={{ width: `${pct}%`, backgroundColor: leave.color }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* New request section */}
      <div className="mt-4">
        <p className="text-sm font-semibold text-gray-900 mb-3">New Request</p>

        {/* Leave type */}
        <div className="rounded-xl border border-gray-200 bg-white p-3 mb-2">
          <p className="text-[10px] font-medium text-gray-400 uppercase tracking-wide">Leave Type</p>
          <div className="flex items-center justify-between mt-1">
            <span className="text-sm font-medium text-gray-900">Casual Leave</span>
            <ChevronRight className="size-4 text-gray-400" />
          </div>
        </div>

        {/* Date range */}
        <div className="rounded-xl border border-gray-200 bg-white p-3 mb-2">
          <p className="text-[10px] font-medium text-gray-400 uppercase tracking-wide">Date Range</p>
          <div className="flex items-center gap-2 mt-1">
            <CalendarDays className="size-4" style={{ color: primaryColor }} />
            <span className="text-sm font-medium text-gray-900">Mar 10 - Mar 12</span>
            <span className="text-xs text-gray-400 ml-auto">3 days</span>
          </div>
        </div>

        {/* Reason */}
        <div className="rounded-xl border border-gray-200 bg-white p-3 mb-2">
          <p className="text-[10px] font-medium text-gray-400 uppercase tracking-wide">Reason</p>
          <p className="text-sm text-gray-700 mt-1">Family function</p>
        </div>

        {/* Approval chain */}
        <div className="rounded-xl border border-gray-100 bg-gray-50 p-3 mb-3">
          <p className="text-[10px] font-medium text-gray-400 uppercase tracking-wide">Approval Chain</p>
          <div className="flex items-center gap-2 mt-1.5">
            <div
              className="flex size-7 items-center justify-center rounded-full text-white text-[10px] font-bold"
              style={{ backgroundColor: "#8b5cf6" }}
            >
              RM
            </div>
            <div>
              <p className="text-xs font-medium text-gray-900">Rahul Mehta</p>
              <p className="text-[10px] text-gray-400">Tech Lead</p>
            </div>
          </div>
        </div>

        {/* Submit button */}
        <button
          className="w-full flex items-center justify-center gap-2 rounded-xl py-3 text-sm font-semibold text-white"
          style={{ backgroundColor: primaryColor }}
        >
          <Calendar className="size-4" />
          Submit Request
        </button>
      </div>

      {/* Recent requests */}
      <div className="mt-4">
        <p className="text-sm font-semibold text-gray-900 mb-2">Recent Requests</p>
        <div className="space-y-2">
          {RECENT_REQUESTS.map((req, i) => (
            <div
              key={i}
              className="flex items-center justify-between rounded-xl border border-gray-100 bg-white p-3"
            >
              <div className="flex items-center gap-2.5">
                <CalendarDays className="size-4 text-gray-400" />
                <div>
                  <p className="text-xs font-medium text-gray-900">{req.dates}</p>
                  <p className="text-[10px] text-gray-400">{req.type}</p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <Check className="size-3 text-green-500" />
                <span className="text-[11px] font-medium text-green-600">{req.status}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
