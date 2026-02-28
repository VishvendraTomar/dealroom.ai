"use client";

import { Clock, Video, MapPin } from "lucide-react";

interface AppointmentListScreenProps {
  title?: string;
  primaryColor?: string;
  items?: unknown[];
  variant?: "mobile" | "desktop";
  onNavigate?: (target: string) => void;
  [key: string]: unknown;
}

const UPCOMING = [
  {
    doctor: "Dr. Sarah Chen",
    specialty: "Cardiologist",
    date: "Today, 2:30 PM",
    type: "video",
    avatar: "SC",
    status: "Confirmed",
    statusColor: "#10b981",
  },
  {
    doctor: "Dr. James Wilson",
    specialty: "General Physician",
    date: "Mar 3, 10:00 AM",
    type: "in-person",
    avatar: "JW",
    status: "Upcoming",
    statusColor: "#3b82f6",
  },
  {
    doctor: "Dr. Emily Park",
    specialty: "Dermatologist",
    date: "Mar 7, 11:30 AM",
    type: "video",
    avatar: "EP",
    status: "Upcoming",
    statusColor: "#3b82f6",
  },
];

const PAST = [
  {
    doctor: "Dr. Michael Lee",
    specialty: "Orthopedic",
    date: "Feb 20, 9:00 AM",
    type: "in-person",
    avatar: "ML",
    status: "Completed",
    statusColor: "#6b7280",
  },
  {
    doctor: "Dr. Sarah Chen",
    specialty: "Cardiologist",
    date: "Feb 12, 3:00 PM",
    type: "video",
    avatar: "SC",
    status: "Completed",
    statusColor: "#6b7280",
  },
];

export function AppointmentListScreen({
  title = "Appointments",
  primaryColor = "#3b82f6",
  variant = "mobile",
  onNavigate,
}: AppointmentListScreenProps) {
  const desktop = variant === "desktop";

  return (
    <div className={`flex h-full flex-col overflow-y-auto ${desktop ? "px-8 pt-6 pb-4" : "px-5 pt-4 pb-2"}`}>
      <p className={`font-bold text-gray-900 ${desktop ? "text-xl" : "text-lg"}`}>{title}</p>

      {/* Tabs */}
      <div className="flex gap-1 mt-3 mb-4 rounded-lg border border-gray-200 p-0.5">
        <button
          className="flex-1 rounded-md py-2 text-xs font-semibold text-white"
          style={{ backgroundColor: primaryColor }}
        >
          Upcoming
        </button>
        <button className="flex-1 rounded-md py-2 text-xs font-medium text-gray-500">
          Past
        </button>
      </div>

      {/* Upcoming list */}
      <div className="space-y-2.5">
        {UPCOMING.map((apt) => (
          <div
            key={`${apt.doctor}-${apt.date}`}
            className="rounded-xl border border-gray-100 bg-white p-3 shadow-sm cursor-pointer transition-all hover:ring-2 hover:ring-blue-400/30"
            onClick={() => onNavigate?.("detail_profile")}
          >
            <div className="flex items-start gap-3">
              <div
                className="flex size-10 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
                style={{ backgroundColor: primaryColor }}
              >
                {apt.avatar}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold text-gray-900">{apt.doctor}</p>
                  <span
                    className="text-[10px] font-medium px-2 py-0.5 rounded-full"
                    style={{
                      color: apt.statusColor,
                      backgroundColor: `${apt.statusColor}15`,
                    }}
                  >
                    {apt.status}
                  </span>
                </div>
                <p className="text-xs text-gray-500 mt-0.5">{apt.specialty}</p>
                <div className="flex items-center gap-3 mt-2">
                  <div className="flex items-center gap-1">
                    <Clock className="size-3 text-gray-400" />
                    <span className="text-[11px] text-gray-500">{apt.date}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    {apt.type === "video" ? (
                      <Video className="size-3 text-gray-400" />
                    ) : (
                      <MapPin className="size-3 text-gray-400" />
                    )}
                    <span className="text-[11px] text-gray-500 capitalize">{apt.type.replace("-", " ")}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Past preview */}
      <p className="text-xs font-medium text-gray-400 mt-4 mb-2">Past Appointments</p>
      {PAST.map((apt) => (
        <div
          key={`${apt.doctor}-${apt.date}`}
          className="flex items-center gap-3 rounded-lg border border-gray-50 bg-gray-50/50 p-2.5 mb-1.5 opacity-70"
        >
          <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-gray-200 text-[10px] font-bold text-gray-600">
            {apt.avatar}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-medium text-gray-700">{apt.doctor}</p>
            <p className="text-[10px] text-gray-400">{apt.date}</p>
          </div>
        </div>
      ))}
    </div>
  );
}
