"use client";

import { BookOpen, CheckCircle, Award, Calendar, Play, Star } from "lucide-react";

interface StudentDashboardScreenProps {
  title?: string;
  primaryColor?: string;
  items?: unknown[];
  variant?: "mobile" | "desktop";
}

const STATS = [
  { label: "Enrolled", value: "4", suffix: "courses" },
  { label: "Completed", value: "12", suffix: "lessons" },
  { label: "Streak", value: "7", suffix: "days" },
];

const UPCOMING = [
  { label: "Assignment Due: Binary Trees", date: "Mar 2", type: "assignment" as const },
  { label: "Live Class: React Hooks", date: "Mar 3", type: "class" as const },
];

const GRADES = [
  { course: "CS101", grade: "A-", color: "#10b981" },
  { course: "React", grade: "B+", color: "#3b82f6" },
  { course: "ML", grade: "A", color: "#8b5cf6" },
];

export function StudentDashboardScreen({
  title = "Hi, Rahul!",
  primaryColor = "#3b82f6",
  variant = "mobile",
}: StudentDashboardScreenProps) {
  const desktop = variant === "desktop";

  return (
    <div className={`flex h-full flex-col overflow-y-auto ${desktop ? "px-8 pt-6 pb-4" : "px-5 pt-4 pb-2"}`}>
      {/* Greeting */}
      <p className="text-lg font-bold text-gray-900">{title}</p>
      <p className="text-xs text-gray-500">Keep up the great work!</p>

      {/* Stat cards */}
      <div className={`mt-4 grid gap-2 ${desktop ? "grid-cols-4" : "grid-cols-3"}`}>
        {STATS.map((stat, i) => (
          <div
            key={stat.label}
            className="flex flex-col items-center rounded-xl border border-gray-100 bg-gray-50 py-3"
          >
            {i === 0 && <BookOpen className="size-4 mb-1" style={{ color: primaryColor }} />}
            {i === 1 && <CheckCircle className="size-4 mb-1 text-emerald-500" />}
            {i === 2 && <Award className="size-4 mb-1 text-amber-500" />}
            <span className="text-base font-bold text-gray-900">
              {stat.value}
              {i === 2 && <span className="ml-0.5">&#x1f525;</span>}
            </span>
            <span className="text-[10px] text-gray-500">{stat.suffix}</span>
          </div>
        ))}
      </div>

      {/* Continue Learning */}
      <div className="mt-5">
        <p className="text-sm font-semibold text-gray-900 mb-2">Continue Learning</p>
        <div
          className="flex items-center gap-3 rounded-xl border p-3"
          style={{ borderColor: `${primaryColor}30`, backgroundColor: `${primaryColor}06` }}
        >
          <div
            className="flex size-12 shrink-0 items-center justify-center rounded-lg text-white"
            style={{ backgroundColor: primaryColor }}
          >
            <BookOpen className="size-5" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-gray-900 truncate">CS101 - Data Structures</p>
            <p className="text-[11px] text-gray-500">Lesson 5: Binary Search Trees</p>
            <div className="mt-1.5 h-1.5 w-full rounded-full bg-gray-200">
              <div
                className="h-1.5 rounded-full"
                style={{ width: "65%", backgroundColor: primaryColor }}
              />
            </div>
          </div>
          <button
            className="flex size-9 shrink-0 items-center justify-center rounded-full text-white shadow-sm"
            style={{ backgroundColor: primaryColor }}
          >
            <Play className="size-4 ml-0.5" />
          </button>
        </div>
      </div>

      {/* Upcoming */}
      <div className="mt-5">
        <p className="text-sm font-semibold text-gray-900 mb-2">Upcoming</p>
        <div className="space-y-2">
          {UPCOMING.map((item, i) => (
            <div
              key={i}
              className="flex items-center gap-3 rounded-xl border border-gray-100 bg-white p-3"
            >
              <div
                className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${
                  item.type === "assignment"
                    ? "bg-amber-50"
                    : "bg-emerald-50"
                }`}
              >
                {item.type === "assignment" ? (
                  <Award className="size-4 text-amber-500" />
                ) : (
                  <Calendar className="size-4 text-emerald-500" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-medium text-gray-900 truncate">{item.label}</p>
                <p className="text-[10px] text-gray-400">{item.date}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Grade Summary */}
      <div className="mt-5 mb-2">
        <p className="text-sm font-semibold text-gray-900 mb-2">Grade Summary</p>
        <div className={`grid gap-2 ${desktop ? "grid-cols-4" : "grid-cols-3"}`}>
          {GRADES.map((g) => (
            <div
              key={g.course}
              className="flex flex-col items-center rounded-xl border border-gray-100 bg-white py-3"
            >
              <div
                className="flex size-10 items-center justify-center rounded-full text-sm font-bold text-white"
                style={{ backgroundColor: g.color }}
              >
                {g.grade}
              </div>
              <span className="mt-1.5 text-[11px] font-medium text-gray-600">{g.course}</span>
              <div className="mt-0.5 flex">
                {Array.from({ length: 5 }).map((_, j) => (
                  <Star
                    key={j}
                    className={`size-2.5 ${j < 4 ? "fill-amber-400 text-amber-400" : "text-gray-200"}`}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
