"use client";

import { Search, Mail, Phone, Filter, Users } from "lucide-react";

interface EmployeeDirectoryScreenProps {
  title?: string;
  primaryColor?: string;
  items?: unknown[];
  variant?: "mobile" | "desktop";
}

const DEPARTMENTS = ["All", "Engineering", "Design", "Product", "HR"];

const EMPLOYEES = [
  { name: "Neha Gupta", initials: "NG", role: "SSE", department: "Engineering", color: "#3b82f6" },
  { name: "Rahul Mehta", initials: "RM", role: "Tech Lead", department: "Engineering", color: "#8b5cf6" },
  { name: "Priya Sharma", initials: "PS", role: "Sr. Designer", department: "Design", color: "#ec4899" },
  { name: "Amit Singh", initials: "AS", role: "PM", department: "Product", color: "#f59e0b" },
  { name: "Deepa Nair", initials: "DN", role: "HR Manager", department: "HR", color: "#10b981" },
];

const DEPT_BADGE_COLORS: Record<string, { bg: string; text: string }> = {
  Engineering: { bg: "bg-blue-50", text: "text-blue-700" },
  Design: { bg: "bg-pink-50", text: "text-pink-700" },
  Product: { bg: "bg-amber-50", text: "text-amber-700" },
  HR: { bg: "bg-green-50", text: "text-green-700" },
};

export function EmployeeDirectoryScreen({
  title = "Employee Directory",
  primaryColor = "#3b82f6",
  variant = "mobile",
}: EmployeeDirectoryScreenProps) {
  const desktop = variant === "desktop";

  return (
    <div className={`flex h-full flex-col overflow-y-auto ${desktop ? "px-8 pt-6 pb-4" : "px-5 pt-4 pb-2"}`}>
      <p className={`font-bold text-gray-900 ${desktop ? "text-xl" : "text-lg"}`}>{title}</p>

      {/* Search bar + filter */}
      <div className="mt-3 flex gap-2">
        <div className="flex flex-1 items-center gap-2 rounded-xl border border-gray-200 bg-gray-50 px-3 py-2">
          <Search className="size-4 text-gray-400" />
          <span className="text-xs text-gray-400">Search by name or role...</span>
        </div>
        <button className="flex items-center justify-center size-9 rounded-xl border border-gray-200 bg-gray-50">
          <Filter className="size-4 text-gray-500" />
        </button>
      </div>

      {/* Department pills */}
      <div className="mt-3 flex gap-1.5 overflow-x-auto pb-1">
        {DEPARTMENTS.map((dept) => {
          const isActive = dept === "Engineering";
          return (
            <button
              key={dept}
              className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] font-medium ${
                isActive ? "text-white" : "bg-gray-100 text-gray-600"
              }`}
              style={isActive ? { backgroundColor: primaryColor } : undefined}
            >
              {dept}
            </button>
          );
        })}
      </div>

      {/* Employee count */}
      <div className="mt-3 flex items-center gap-1.5">
        <Users className="size-3.5 text-gray-400" />
        <span className="text-[11px] text-gray-500">24 employees in Engineering</span>
      </div>

      {/* Employee cards */}
      <div className="mt-3 space-y-2">
        {EMPLOYEES.map((emp) => {
          const badge = DEPT_BADGE_COLORS[emp.department] || { bg: "bg-gray-50", text: "text-gray-700" };
          return (
            <div
              key={emp.name}
              className="flex items-center gap-3 rounded-xl border border-gray-100 bg-white p-3"
            >
              {/* Avatar */}
              <div
                className="flex size-10 shrink-0 items-center justify-center rounded-full text-white text-xs font-bold"
                style={{ backgroundColor: emp.color }}
              >
                {emp.initials}
              </div>
              {/* Info */}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-gray-900">{emp.name}</p>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="text-[11px] text-gray-500">{emp.role}</span>
                  <span className={`text-[9px] font-medium px-1.5 py-0.5 rounded-full ${badge.bg} ${badge.text}`}>
                    {emp.department}
                  </span>
                </div>
              </div>
              {/* Actions */}
              <div className="flex items-center gap-1.5">
                <button className="flex size-8 items-center justify-center rounded-lg bg-gray-50 border border-gray-100">
                  <Mail className="size-3.5 text-gray-500" />
                </button>
                <button className="flex size-8 items-center justify-center rounded-lg bg-gray-50 border border-gray-100">
                  <Phone className="size-3.5 text-gray-500" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
