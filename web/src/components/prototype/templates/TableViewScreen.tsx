"use client";

import { Search, ChevronLeft, ChevronRight, MoreHorizontal } from "lucide-react";

interface TableViewScreenProps {
  title?: string;
  primaryColor?: string;
  items?: unknown[];
  variant?: "mobile" | "desktop";
}

const TABLE_DATA = [
  { name: "Alex Johnson", email: "alex@company.com", role: "Admin", status: "Active", statusColor: "#10b981" },
  { name: "Maria Garcia", email: "maria@company.com", role: "Editor", status: "Active", statusColor: "#10b981" },
  { name: "David Kim", email: "david@company.com", role: "Viewer", status: "Invited", statusColor: "#f59e0b" },
  { name: "Sarah Wilson", email: "sarah@company.com", role: "Editor", status: "Active", statusColor: "#10b981" },
  { name: "James Chen", email: "james@company.com", role: "Viewer", status: "Inactive", statusColor: "#ef4444" },
  { name: "Emma Brown", email: "emma@company.com", role: "Admin", status: "Active", statusColor: "#10b981" },
];

export function TableViewScreen({
  title = "User Management",
  primaryColor = "#3b82f6",
  variant = "mobile",
}: TableViewScreenProps) {
  const desktop = variant === "desktop";

  return (
    <div className={`flex h-full flex-col overflow-y-auto ${desktop ? "px-8 pt-6 pb-4" : "px-4 pt-4 pb-2"}`}>
      <div className="flex items-center justify-between mb-3">
        <p className={`font-bold text-gray-900 ${desktop ? "text-xl" : "text-lg"}`}>{title}</p>
        <button
          className="rounded-lg px-3 py-1.5 text-xs font-semibold text-white"
          style={{ backgroundColor: primaryColor }}
        >
          + Add User
        </button>
      </div>

      {/* Search bar */}
      <div className="flex items-center gap-2 rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 mb-3">
        <Search className="size-3.5 text-gray-400" />
        <span className="text-xs text-gray-400">Search users...</span>
      </div>

      {/* Table */}
      <div className="rounded-xl border border-gray-100 overflow-hidden flex-1">
        {/* Header */}
        <div
          className={`grid items-center bg-gray-50 px-3 py-2 text-[10px] font-medium text-gray-500 uppercase tracking-wide ${
            desktop ? "grid-cols-5" : "grid-cols-3"
          }`}
        >
          <span>Name</span>
          {desktop && <span>Email</span>}
          <span>Role</span>
          <span>Status</span>
          {desktop && <span className="text-right">Actions</span>}
        </div>

        {/* Rows */}
        {TABLE_DATA.map((row, i) => (
          <div
            key={i}
            className={`grid items-center px-3 py-2.5 border-t border-gray-50 ${
              desktop ? "grid-cols-5" : "grid-cols-3"
            }`}
          >
            <div className="flex items-center gap-2">
              <div
                className="flex size-6 shrink-0 items-center justify-center rounded-full text-[9px] font-bold text-white"
                style={{ backgroundColor: primaryColor }}
              >
                {row.name.split(" ").map((n) => n[0]).join("")}
              </div>
              <span className="text-xs font-medium text-gray-900 truncate">{row.name}</span>
            </div>
            {desktop && (
              <span className="text-xs text-gray-500 truncate">{row.email}</span>
            )}
            <span className="text-xs text-gray-600">{row.role}</span>
            <span className="flex items-center gap-1">
              <span className="size-1.5 rounded-full" style={{ backgroundColor: row.statusColor }} />
              <span className="text-[11px] text-gray-600">{row.status}</span>
            </span>
            {desktop && (
              <div className="flex justify-end">
                <MoreHorizontal className="size-4 text-gray-400" />
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between mt-3 px-1">
        <span className="text-[10px] text-gray-400">Showing 1-6 of 24</span>
        <div className="flex items-center gap-1">
          <button className="p-1 rounded border border-gray-200 text-gray-400">
            <ChevronLeft className="size-3" />
          </button>
          <button
            className="size-6 rounded text-[10px] font-bold text-white"
            style={{ backgroundColor: primaryColor }}
          >
            1
          </button>
          <button className="size-6 rounded border border-gray-200 text-[10px] text-gray-600">2</button>
          <button className="size-6 rounded border border-gray-200 text-[10px] text-gray-600">3</button>
          <button className="p-1 rounded border border-gray-200 text-gray-400">
            <ChevronRight className="size-3" />
          </button>
        </div>
      </div>
    </div>
  );
}
