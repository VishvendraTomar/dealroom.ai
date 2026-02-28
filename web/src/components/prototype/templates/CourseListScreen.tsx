"use client";

import { BookOpen, Star, Play, CheckCircle } from "lucide-react";

interface CourseListScreenProps {
  title?: string;
  primaryColor?: string;
  items?: unknown[];
  variant?: "mobile" | "desktop";
}

const TABS = ["All", "In Progress", "Completed"];

const COURSES = [
  {
    name: "CS101 - Data Structures",
    instructor: "Prof. Kumar",
    rating: 4.8,
    progress: 65,
    lessons: "12/18 lessons",
    status: "in_progress" as const,
  },
  {
    name: "Advanced React",
    instructor: "Sarah Williams",
    rating: 4.6,
    progress: 30,
    lessons: "6/20 lessons",
    status: "in_progress" as const,
  },
  {
    name: "Machine Learning Basics",
    instructor: "Dr. Patel",
    rating: 4.9,
    progress: 0,
    lessons: "0/15 lessons",
    status: "enrolled" as const,
  },
];

export function CourseListScreen({
  title = "My Courses",
  primaryColor = "#3b82f6",
  variant = "mobile",
}: CourseListScreenProps) {
  const desktop = variant === "desktop";

  return (
    <div className={`flex h-full flex-col overflow-y-auto ${desktop ? "px-8 pt-6 pb-4" : "px-5 pt-4 pb-2"}`}>
      <p className="text-lg font-bold text-gray-900">{title}</p>

      {/* Tab pills */}
      <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
        {TABS.map((tab, i) => (
          <button
            key={tab}
            className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-medium ${
              i === 0
                ? "text-white"
                : "border border-gray-200 bg-white text-gray-600"
            }`}
            style={i === 0 ? { backgroundColor: primaryColor } : undefined}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Course cards */}
      <div className={`mt-3 space-y-3 ${desktop ? "grid grid-cols-2 gap-3 space-y-0" : ""}`}>
        {COURSES.map((course, i) => (
          <div
            key={i}
            className="rounded-xl border border-gray-100 bg-white p-3"
          >
            {/* Thumbnail */}
            <div className="flex gap-3">
              <div className="size-14 shrink-0 rounded-lg bg-gray-100 flex items-center justify-center">
                <BookOpen className="size-6 text-gray-300" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900 truncate">{course.name}</p>
                <p className="text-[11px] text-gray-500">{course.instructor}</p>
                <div className="mt-1 flex items-center gap-2">
                  <span className="flex items-center gap-0.5 text-[11px] font-medium text-amber-600">
                    <Star className="size-3 fill-amber-500 text-amber-500" />
                    {course.rating}
                  </span>
                  {course.status === "enrolled" ? (
                    <span
                      className="rounded-full px-2 py-0.5 text-[10px] font-medium text-white"
                      style={{ backgroundColor: primaryColor }}
                    >
                      Enrolled
                    </span>
                  ) : (
                    <span className="text-[11px] text-gray-400">{course.lessons}</span>
                  )}
                </div>
              </div>
              {course.status === "in_progress" && (
                <button
                  className="flex size-8 shrink-0 items-center justify-center self-center rounded-full text-white"
                  style={{ backgroundColor: primaryColor }}
                >
                  <Play className="size-3.5 ml-0.5" />
                </button>
              )}
            </div>

            {/* Progress bar */}
            {course.progress > 0 && (
              <div className="mt-2.5">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[10px] text-gray-400">Progress</span>
                  <span className="text-[10px] font-medium text-gray-600">{course.progress}%</span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-gray-100">
                  <div
                    className="h-1.5 rounded-full"
                    style={{ width: `${course.progress}%`, backgroundColor: primaryColor }}
                  />
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Browse Courses button */}
      <div className="mt-4 mb-2">
        <button
          className="w-full rounded-xl py-3 text-sm font-semibold text-white shadow-md"
          style={{ backgroundColor: primaryColor }}
        >
          <span className="flex items-center justify-center gap-2">
            <CheckCircle className="size-4" />
            Browse Courses
          </span>
        </button>
      </div>
    </div>
  );
}
