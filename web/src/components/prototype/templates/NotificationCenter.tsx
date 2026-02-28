"use client";

import { Bell, MessageCircle, CreditCard, Calendar, Star, Package } from "lucide-react";

interface NotificationCenterProps {
  title?: string;
  primaryColor?: string;
  items?: unknown[];
  variant?: "mobile" | "desktop";
}

const NOTIFICATIONS = [
  { icon: MessageCircle, title: "New message from Emma", body: "Hi! I wanted to follow up on...", time: "2 min ago", unread: true, color: "#3b82f6" },
  { icon: CreditCard, title: "Payment received", body: "You received $85.00 for your session", time: "1 hour ago", unread: true, color: "#10b981" },
  { icon: Calendar, title: "Upcoming appointment", body: "Yoga session tomorrow at 10:00 AM", time: "3 hours ago", unread: true, color: "#f59e0b" },
  { icon: Star, title: "New review", body: "Michael R. left a 5-star review", time: "Yesterday", unread: false, color: "#8b5cf6" },
  { icon: Package, title: "Order shipped", body: "Your order #4821 is on its way", time: "Yesterday", unread: false, color: "#6366f1" },
  { icon: Bell, title: "System update", body: "New features are available. Check them out!", time: "2 days ago", unread: false, color: "#94a3b8" },
];

export function NotificationCenter({
  title = "Notifications",
  primaryColor = "#3b82f6",
  variant = "mobile",
}: NotificationCenterProps) {
  const desktop = variant === "desktop";
  const unreadCount = NOTIFICATIONS.filter((n) => n.unread).length;

  return (
    <div className={`flex h-full flex-col ${desktop ? "px-8 pt-6 pb-4" : "px-5 pt-4 pb-2"}`}>
      <div className="flex items-center justify-between mb-4">
        <p className={`font-bold text-gray-900 ${desktop ? "text-xl" : "text-lg"}`}>{title}</p>
        {unreadCount > 0 && (
          <span
            className="text-xs font-medium text-white px-2 py-0.5 rounded-full"
            style={{ backgroundColor: primaryColor }}
          >
            {unreadCount} new
          </span>
        )}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-4">
        {["All", "Unread"].map((tab, i) => (
          <button
            key={tab}
            className={`rounded-full px-4 py-1.5 text-xs font-medium ${
              i === 0 ? "text-white" : "border border-gray-200 text-gray-600"
            }`}
            style={i === 0 ? { backgroundColor: primaryColor } : undefined}
          >
            {tab}
          </button>
        ))}
        <button className="ml-auto text-xs font-medium" style={{ color: primaryColor }}>
          Mark all read
        </button>
      </div>

      {/* Notification list */}
      <div className="flex-1 overflow-y-auto space-y-1">
        {NOTIFICATIONS.map((notif, i) => {
          const Icon = notif.icon;
          return (
            <div
              key={i}
              className={`flex gap-3 rounded-xl p-3 ${
                notif.unread ? "bg-blue-50/50" : "bg-white"
              }`}
            >
              <div
                className="flex size-9 shrink-0 items-center justify-center rounded-lg"
                style={{ backgroundColor: `${notif.color}15` }}
              >
                <Icon className="size-4" style={{ color: notif.color }} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <p className={`text-sm truncate ${notif.unread ? "font-semibold text-gray-900" : "font-medium text-gray-700"}`}>
                    {notif.title}
                  </p>
                  {notif.unread && (
                    <div className="mt-1.5 size-2 shrink-0 rounded-full" style={{ backgroundColor: primaryColor }} />
                  )}
                </div>
                <p className="text-xs text-gray-500 truncate">{notif.body}</p>
                <p className="text-[10px] text-gray-400 mt-1">{notif.time}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
