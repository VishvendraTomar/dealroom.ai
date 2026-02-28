"use client";

import { Check, Clock, AlertCircle, FileText, Pill, Stethoscope } from "lucide-react";

interface TimelineFeedProps {
  title?: string;
  primaryColor?: string;
  items?: unknown[];
  variant?: "mobile" | "desktop";
}

const TIMELINE_ENTRIES = [
  {
    date: "Feb 28, 2026",
    title: "Lab Results Available",
    description: "Blood panel and metabolic results uploaded",
    status: "completed" as const,
    icon: FileText,
    badge: "Results",
    badgeColor: "#10b981",
  },
  {
    date: "Feb 25, 2026",
    title: "Follow-Up Visit",
    description: "Reviewed medication adjustment with Dr. Mitchell",
    status: "completed" as const,
    icon: Stethoscope,
    badge: "Visit",
    badgeColor: "#3b82f6",
  },
  {
    date: "Feb 20, 2026",
    title: "Prescription Renewed",
    description: "Lisinopril 10mg — 90 day supply",
    status: "completed" as const,
    icon: Pill,
    badge: "Rx",
    badgeColor: "#8b5cf6",
  },
  {
    date: "Mar 5, 2026",
    title: "Annual Physical",
    description: "Scheduled with Dr. Mitchell at 9:30 AM",
    status: "upcoming" as const,
    icon: Clock,
    badge: "Upcoming",
    badgeColor: "#f59e0b",
  },
  {
    date: "Mar 15, 2026",
    title: "Insurance Review",
    description: "Annual coverage review and renewal",
    status: "pending" as const,
    icon: AlertCircle,
    badge: "Pending",
    badgeColor: "#94a3b8",
  },
];

export function TimelineFeed({
  title = "Activity Timeline",
  primaryColor = "#3b82f6",
  variant = "mobile",
}: TimelineFeedProps) {
  const desktop = variant === "desktop";

  return (
    <div className={`flex h-full flex-col overflow-y-auto ${desktop ? "px-8 pt-6 pb-4" : "px-5 pt-4 pb-2"}`}>
      <p className={`font-bold text-gray-900 mb-1 ${desktop ? "text-xl" : "text-lg"}`}>{title}</p>
      <p className="text-xs text-gray-500 mb-5">Recent activity and upcoming events</p>

      {/* Timeline */}
      <div className="relative">
        {/* Vertical connector line */}
        <div
          className="absolute left-4 top-2 bottom-2 w-0.5 rounded-full bg-gray-100"
        />

        <div className="space-y-1">
          {TIMELINE_ENTRIES.map((entry, i) => {
            const Icon = entry.icon;
            const isCompleted = entry.status === "completed";

            return (
              <div key={i} className="relative flex gap-4 pb-4">
                {/* Node */}
                <div className="relative z-10 shrink-0">
                  <div
                    className={`flex size-8 items-center justify-center rounded-full ${
                      isCompleted ? "text-white" : "border-2 bg-white"
                    }`}
                    style={
                      isCompleted
                        ? { backgroundColor: primaryColor }
                        : { borderColor: entry.badgeColor }
                    }
                  >
                    {isCompleted ? (
                      <Check className="size-3.5" />
                    ) : (
                      <Icon className="size-3.5" style={{ color: entry.badgeColor }} />
                    )}
                  </div>
                </div>

                {/* Content */}
                <div className={`flex-1 rounded-xl border border-gray-100 bg-white p-3 ${desktop ? "p-4" : "p-3"}`}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-gray-900">{entry.title}</p>
                      <p className="text-xs text-gray-500 mt-0.5">{entry.description}</p>
                    </div>
                    <span
                      className="shrink-0 text-[10px] font-medium px-2 py-0.5 rounded-full text-white"
                      style={{ backgroundColor: entry.badgeColor }}
                    >
                      {entry.badge}
                    </span>
                  </div>
                  <p className="text-[10px] text-gray-400 mt-2">{entry.date}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
