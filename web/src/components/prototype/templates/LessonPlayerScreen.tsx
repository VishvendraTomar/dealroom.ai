"use client";

import { Play, FileText, Download, CheckCircle, Circle, ChevronLeft, ChevronRight } from "lucide-react";

interface LessonPlayerScreenProps {
  title?: string;
  primaryColor?: string;
  items?: unknown[];
  variant?: "mobile" | "desktop";
}

const LESSONS = [
  { name: "Lesson 3: Stacks & Queues", completed: true },
  { name: "Lesson 4: Linked Lists", completed: true },
  { name: "Lesson 5: Binary Search Trees", completed: false, current: true },
  { name: "Lesson 6: AVL Trees", completed: false },
  { name: "Lesson 7: Heaps", completed: false },
];

const RESOURCES = [
  { name: "Lecture Slides.pdf", size: "2.4 MB" },
  { name: "Practice Problems.pdf", size: "1.1 MB" },
];

export function LessonPlayerScreen({
  title = "Lesson 5: Binary Search Trees",
  primaryColor = "#3b82f6",
  variant = "mobile",
}: LessonPlayerScreenProps) {
  const desktop = variant === "desktop";

  return (
    <div className={`flex h-full flex-col overflow-y-auto ${desktop ? "px-8 pt-6 pb-4" : "px-5 pt-4 pb-2"}`}>
      {/* Video player area */}
      <div className="relative w-full rounded-xl bg-gray-800 overflow-hidden" style={{ aspectRatio: "16/9" }}>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <button
            className="flex size-14 items-center justify-center rounded-full bg-white/20 backdrop-blur-sm"
          >
            <Play className="size-6 ml-0.5 text-white" />
          </button>
        </div>
        {/* Duration badge */}
        <div className="absolute bottom-2 right-2 rounded bg-black/60 px-1.5 py-0.5">
          <span className="text-[10px] font-medium text-white">12:34</span>
        </div>
        {/* Progress bar on video */}
        <div className="absolute bottom-0 left-0 right-0 h-1 bg-white/20">
          <div className="h-1 w-2/5" style={{ backgroundColor: primaryColor }} />
        </div>
      </div>

      {/* Lesson title */}
      <p className="mt-3 text-sm font-semibold text-gray-900">{title}</p>
      <p className="text-[11px] text-gray-500 mt-0.5">CS101 - Data Structures / Module 3</p>

      {/* Progress bar */}
      <div className="mt-2">
        <div className="h-1.5 w-full rounded-full bg-gray-100">
          <div
            className="h-1.5 rounded-full"
            style={{ width: "40%", backgroundColor: primaryColor }}
          />
        </div>
      </div>

      {/* Prev / Next buttons */}
      <div className="mt-3 flex gap-2">
        <button className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-gray-200 bg-white py-2 text-xs font-medium text-gray-600">
          <ChevronLeft className="size-3.5" />
          Previous
        </button>
        <button
          className="flex flex-1 items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-medium text-white"
          style={{ backgroundColor: primaryColor }}
        >
          Next
          <ChevronRight className="size-3.5" />
        </button>
      </div>

      {/* Notes */}
      <div className="mt-4">
        <p className="text-xs font-semibold text-gray-900 mb-1.5">Notes</p>
        <div className="rounded-lg border border-gray-200 bg-gray-50 px-3 py-2.5">
          <span className="text-xs text-gray-400">Add your notes...</span>
        </div>
      </div>

      {/* Resources */}
      <div className="mt-4">
        <p className="text-xs font-semibold text-gray-900 mb-1.5">Resources</p>
        <div className="space-y-2">
          {RESOURCES.map((res, i) => (
            <div
              key={i}
              className="flex items-center gap-2.5 rounded-lg border border-gray-100 bg-white p-2.5"
            >
              <div
                className="flex size-8 shrink-0 items-center justify-center rounded-lg"
                style={{ backgroundColor: `${primaryColor}15` }}
              >
                <FileText className="size-4" style={{ color: primaryColor }} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-medium text-gray-900 truncate">{res.name}</p>
                <p className="text-[10px] text-gray-400">{res.size}</p>
              </div>
              <Download className="size-4 text-gray-400 shrink-0" />
            </div>
          ))}
        </div>
      </div>

      {/* Lesson list */}
      <div className="mt-4 mb-2">
        <p className="text-xs font-semibold text-gray-900 mb-1.5">Lessons</p>
        <div className="space-y-1">
          {LESSONS.map((lesson, i) => (
            <div
              key={i}
              className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2 ${
                lesson.current
                  ? "border border-gray-200 bg-gray-50"
                  : ""
              }`}
              style={lesson.current ? { borderColor: `${primaryColor}40` } : undefined}
            >
              {lesson.completed ? (
                <CheckCircle className="size-4 shrink-0 text-emerald-500" />
              ) : (
                <Circle
                  className="size-4 shrink-0"
                  style={lesson.current ? { color: primaryColor } : { color: "#d1d5db" }}
                />
              )}
              <span
                className={`text-xs ${
                  lesson.current
                    ? "font-semibold"
                    : lesson.completed
                    ? "text-gray-500"
                    : "text-gray-600"
                }`}
                style={lesson.current ? { color: primaryColor } : undefined}
              >
                {lesson.name}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
