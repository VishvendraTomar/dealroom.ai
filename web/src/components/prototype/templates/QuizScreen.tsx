"use client";

import { Timer, ChevronLeft, ChevronRight, Circle, CheckCircle } from "lucide-react";

interface QuizScreenProps {
  title?: string;
  primaryColor?: string;
  items?: unknown[];
  variant?: "mobile" | "desktop";
}

const OPTIONS = [
  { label: "Queue", selected: false },
  { label: "Stack", selected: true },
  { label: "Array", selected: false },
  { label: "Linked List", selected: false },
];

const QUESTION_DOTS = [
  "answered",
  "answered",
  "current",
  "unanswered",
  "unanswered",
  "unanswered",
  "unanswered",
  "unanswered",
  "unanswered",
  "unanswered",
];

export function QuizScreen({
  title = "Quiz: Data Structures",
  primaryColor = "#3b82f6",
  variant = "mobile",
}: QuizScreenProps) {
  const desktop = variant === "desktop";

  return (
    <div className={`flex h-full flex-col overflow-y-auto ${desktop ? "px-8 pt-6 pb-4" : "px-5 pt-4 pb-2"}`}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <p className="text-sm font-bold text-gray-900">{title}</p>
        <div className="flex items-center gap-1.5 rounded-full bg-red-50 px-2.5 py-1">
          <Timer className="size-3.5 text-red-500" />
          <span className="text-xs font-semibold text-red-600">08:42</span>
        </div>
      </div>

      {/* Progress */}
      <div className="mt-3">
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-[11px] text-gray-500">Question 3 of 10</span>
          <span className="text-[11px] font-medium text-gray-600">30%</span>
        </div>
        <div className="h-1.5 w-full rounded-full bg-gray-100">
          <div
            className="h-1.5 rounded-full"
            style={{ width: "30%", backgroundColor: primaryColor }}
          />
        </div>
      </div>

      {/* Question */}
      <div className="mt-5 rounded-xl border border-gray-100 bg-gray-50 p-4">
        <p className="text-sm font-medium text-gray-900 leading-relaxed">
          Which data structure uses the LIFO (Last In, First Out) principle?
        </p>
      </div>

      {/* Options */}
      <div className={`mt-4 space-y-2.5 ${desktop ? "grid grid-cols-2 gap-2.5 space-y-0" : ""}`}>
        {OPTIONS.map((option, i) => (
          <button
            key={i}
            className={`flex w-full items-center gap-3 rounded-xl border-2 p-3.5 text-left transition-colors ${
              option.selected
                ? "bg-white"
                : "border-gray-100 bg-white"
            }`}
            style={
              option.selected
                ? { borderColor: primaryColor, backgroundColor: `${primaryColor}08` }
                : undefined
            }
          >
            {option.selected ? (
              <CheckCircle className="size-5 shrink-0" style={{ color: primaryColor }} />
            ) : (
              <Circle className="size-5 shrink-0 text-gray-300" />
            )}
            <span
              className={`text-sm font-medium ${
                option.selected ? "" : "text-gray-700"
              }`}
              style={option.selected ? { color: primaryColor } : undefined}
            >
              {option.label}
            </span>
          </button>
        ))}
      </div>

      {/* Navigation */}
      <div className="mt-auto pt-4 flex gap-2">
        <button className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-gray-200 bg-white py-3 text-xs font-medium text-gray-600">
          <ChevronLeft className="size-3.5" />
          Previous
        </button>
        <button
          className="flex flex-1 items-center justify-center gap-1.5 rounded-xl py-3 text-xs font-semibold text-white"
          style={{ backgroundColor: primaryColor }}
        >
          Next
          <ChevronRight className="size-3.5" />
        </button>
      </div>

      {/* Question dots */}
      <div className="mt-3 mb-2 flex items-center justify-center gap-1.5">
        {QUESTION_DOTS.map((status, i) => (
          <div
            key={i}
            className={`size-2 rounded-full ${
              status === "unanswered" ? "bg-gray-200" : ""
            }`}
            style={
              status === "answered"
                ? { backgroundColor: primaryColor }
                : status === "current"
                ? { backgroundColor: primaryColor, boxShadow: `0 0 0 3px ${primaryColor}30` }
                : undefined
            }
          />
        ))}
      </div>
    </div>
  );
}
