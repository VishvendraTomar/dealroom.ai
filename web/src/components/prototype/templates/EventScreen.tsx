"use client";

import { MapPin, Calendar, Clock, Users, MessageCircle } from "lucide-react";

interface EventScreenProps {
  title?: string;
  primaryColor?: string;
  items?: unknown[];
  variant?: "mobile" | "desktop";
}

const ATTENDEE_COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#8b5cf6", "#ef4444"];

const DISCUSSION = [
  { name: "Rahul V.", initials: "RV", text: "Looking forward to this!", time: "3h ago" },
  { name: "Neha K.", initials: "NK", text: "Will there be parking?", time: "1h ago" },
];

export function EventScreen({
  title = "Tech Meetup: AI in Production",
  primaryColor = "#3b82f6",
  variant = "mobile",
}: EventScreenProps) {
  const desktop = variant === "desktop";

  return (
    <div className={`flex h-full flex-col overflow-y-auto ${desktop ? "px-8 pt-6 pb-4" : "px-5 pt-4 pb-2"}`}>
      {/* Event banner */}
      <div className="rounded-xl bg-gray-100 mb-4 flex items-center justify-center text-gray-300 text-xs" style={{ height: desktop ? 160 : 120 }}>
        Event Banner
      </div>

      {/* Event title */}
      <p className={`font-bold text-gray-900 mb-2 ${desktop ? "text-xl" : "text-lg"}`}>{title}</p>

      {/* Date/Time */}
      <div className="flex items-center gap-2 mb-1.5">
        <Calendar className="size-4 shrink-0" style={{ color: primaryColor }} />
        <span className="text-sm text-gray-700">Mar 15, 2026</span>
      </div>
      <div className="flex items-center gap-2 mb-2">
        <Clock className="size-4 shrink-0" style={{ color: primaryColor }} />
        <span className="text-sm text-gray-700">6:00 PM - 9:00 PM</span>
      </div>

      {/* Location */}
      <div className="flex items-start gap-2 mb-4">
        <MapPin className="size-4 shrink-0 mt-0.5" style={{ color: primaryColor }} />
        <span className="text-sm text-gray-700">WeWork Galaxy, Residency Road, Bangalore</span>
      </div>

      {/* Attending */}
      <div className="flex items-center gap-3 mb-4">
        <div className="flex -space-x-2">
          {ATTENDEE_COLORS.map((color, i) => (
            <div
              key={i}
              className="flex items-center justify-center rounded-full border-2 border-white text-white text-[9px] font-bold"
              style={{ width: 28, height: 28, backgroundColor: color }}
            >
              {String.fromCharCode(65 + i)}
            </div>
          ))}
        </div>
        <div className="flex items-center gap-1">
          <Users className="size-3.5 text-gray-400" />
          <span className="text-xs text-gray-500">142 going · 38 interested</span>
        </div>
      </div>

      {/* RSVP buttons */}
      <div className="flex gap-2 mb-5">
        <button
          className="flex-1 rounded-lg py-2 text-xs font-semibold text-white"
          style={{ backgroundColor: primaryColor }}
        >
          Going
        </button>
        <button className="flex-1 rounded-lg py-2 text-xs font-semibold text-gray-700 border border-gray-200">
          Interested
        </button>
        <button className="flex-1 rounded-lg py-2 text-xs font-semibold text-gray-500 border border-gray-200">
          Can&apos;t Go
        </button>
      </div>

      {/* About */}
      <div className="mb-5">
        <p className="text-sm font-semibold text-gray-900 mb-1.5">About</p>
        <p className="text-xs text-gray-600 leading-relaxed">
          Join us for an evening of talks and networking focused on deploying AI models in production environments.
          Hear from industry experts about real-world challenges, scaling strategies, and best practices for
          MLOps pipelines. Light refreshments will be served.
        </p>
      </div>

      {/* Discussion */}
      <div>
        <div className="flex items-center gap-1.5 mb-2">
          <MessageCircle className="size-4 text-gray-500" />
          <p className="text-sm font-semibold text-gray-900">Discussion</p>
        </div>
        <div className="space-y-2.5">
          {DISCUSSION.map((msg, i) => (
            <div key={i} className="flex gap-2.5">
              <div
                className="flex items-center justify-center rounded-full text-white text-[10px] font-bold shrink-0"
                style={{ width: 28, height: 28, backgroundColor: primaryColor }}
              >
                {msg.initials}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-gray-900">{msg.name}</span>
                  <span className="text-[10px] text-gray-400">{msg.time}</span>
                </div>
                <p className="text-xs text-gray-600">{msg.text}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
