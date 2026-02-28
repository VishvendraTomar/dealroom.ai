"use client";

import { Search, Users } from "lucide-react";

interface GroupListScreenProps {
  title?: string;
  primaryColor?: string;
  items?: unknown[];
  variant?: "mobile" | "desktop";
}

const MY_GROUPS = [
  { name: "React Developers", members: "12.5K", lastActive: "2 min ago", color: "#3b82f6" },
  { name: "Bangalore Runners", members: "3.2K", lastActive: "1 hr ago", color: "#10b981" },
  { name: "Photography Club", members: "8.7K", lastActive: "30 min ago", color: "#f59e0b" },
];

const DISCOVER_GROUPS = [
  { name: "AI/ML Enthusiasts", members: "45K", color: "#8b5cf6" },
  { name: "Travel India", members: "28K", color: "#ef4444" },
];

export function GroupListScreen({
  title = "Communities",
  primaryColor = "#3b82f6",
  variant = "mobile",
}: GroupListScreenProps) {
  const desktop = variant === "desktop";

  return (
    <div className={`flex h-full flex-col overflow-y-auto ${desktop ? "px-8 pt-6 pb-4" : "px-5 pt-4 pb-2"}`}>
      {/* Header */}
      <p className={`font-bold text-gray-900 mb-3 ${desktop ? "text-xl" : "text-lg"}`}>{title}</p>

      {/* Search bar */}
      <div className="flex items-center gap-2 rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 mb-4">
        <Search className="size-4 text-gray-400 shrink-0" />
        <span className="text-sm text-gray-400">Search communities...</span>
      </div>

      {/* My Groups */}
      <div className="mb-5">
        <p className="text-sm font-semibold text-gray-900 mb-2">My Groups</p>
        <div className="space-y-2.5">
          {MY_GROUPS.map((group) => (
            <div key={group.name} className="rounded-xl border border-gray-100 bg-white overflow-hidden">
              {/* Cover strip */}
              <div className="h-10 bg-gray-100" style={{ opacity: 0.7 }} />
              <div className="px-3.5 py-2.5 flex items-center gap-3">
                <div
                  className="flex items-center justify-center rounded-lg text-white text-xs font-bold shrink-0"
                  style={{ width: 36, height: 36, backgroundColor: group.color }}
                >
                  {group.name.charAt(0)}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 truncate">{group.name}</p>
                  <div className="flex items-center gap-1.5">
                    <Users className="size-3 text-gray-400" />
                    <span className="text-[11px] text-gray-500">{group.members} members</span>
                    <span className="text-[11px] text-gray-400">· {group.lastActive}</span>
                  </div>
                </div>
                <button className="text-xs font-medium text-red-500 border border-red-200 rounded-lg px-2.5 py-1 shrink-0">
                  Leave
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Discover */}
      <div>
        <p className="text-sm font-semibold text-gray-900 mb-2">Discover</p>
        <div className="space-y-2.5">
          {DISCOVER_GROUPS.map((group) => (
            <div key={group.name} className="flex items-center gap-3 rounded-xl border border-gray-100 bg-white p-3">
              <div
                className="flex items-center justify-center rounded-lg text-white text-xs font-bold shrink-0"
                style={{ width: 36, height: 36, backgroundColor: group.color }}
              >
                {group.name.charAt(0)}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900 truncate">{group.name}</p>
                <div className="flex items-center gap-1.5">
                  <Users className="size-3 text-gray-400" />
                  <span className="text-[11px] text-gray-500">{group.members} members</span>
                </div>
              </div>
              <button
                className="text-xs font-medium text-white rounded-lg px-3 py-1.5 shrink-0"
                style={{ backgroundColor: primaryColor }}
              >
                Join
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
