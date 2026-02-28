"use client";

import { X, Send, ChevronLeft, ChevronRight } from "lucide-react";

interface StoryViewScreenProps {
  title?: string;
  primaryColor?: string;
  items?: unknown[];
  variant?: "mobile" | "desktop";
}

const PROGRESS_SEGMENTS = [
  { filled: true },
  { filled: true },
  { active: true },
  { filled: false },
];

export function StoryViewScreen({
  title = "Neha Kapoor",
  primaryColor = "#3b82f6",
  variant = "mobile",
}: StoryViewScreenProps) {
  const desktop = variant === "desktop";

  return (
    <div className={`flex h-full flex-col bg-gray-900 relative ${desktop ? "px-8 pt-6 pb-4" : "px-5 pt-4 pb-2"}`}>
      {/* Progress bars */}
      <div className="flex gap-1 mb-3">
        {PROGRESS_SEGMENTS.map((seg, i) => (
          <div key={i} className="flex-1 h-0.5 rounded-full bg-white/30 overflow-hidden">
            {seg.filled && <div className="h-full w-full bg-white rounded-full" />}
            {seg.active && <div className="h-full w-3/5 bg-white rounded-full" />}
          </div>
        ))}
      </div>

      {/* Header */}
      <div className="flex items-center gap-3 mb-4">
        <div
          className="flex items-center justify-center rounded-full text-white text-xs font-bold shrink-0"
          style={{ width: 32, height: 32, backgroundColor: primaryColor }}
        >
          NK
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-white truncate">{title}</p>
          <p className="text-[10px] text-white/60">2h ago</p>
        </div>
        <button className="text-white/80 shrink-0">
          <X className="size-5" />
        </button>
      </div>

      {/* Story content area */}
      <div className="flex-1 flex items-center justify-center relative rounded-xl bg-gray-800 mx-auto w-full">
        <div className="text-gray-500 text-sm">Story Content</div>

        {/* Swipe hint arrows */}
        <button className="absolute left-2 top-1/2 -translate-y-1/2 text-white/40">
          <ChevronLeft className="size-6" />
        </button>
        <button className="absolute right-2 top-1/2 -translate-y-1/2 text-white/40">
          <ChevronRight className="size-6" />
        </button>
      </div>

      {/* Reply bar */}
      <div className="mt-3 flex items-center gap-2">
        <div className="flex-1 flex items-center rounded-full border border-white/20 bg-white/10 px-4 py-2">
          <span className="text-sm text-white/50">Reply to {title.split(" ")[0]}...</span>
        </div>
        <button
          className="flex items-center justify-center rounded-full text-white shrink-0"
          style={{ width: 36, height: 36, backgroundColor: primaryColor }}
        >
          <Send className="size-4" />
        </button>
      </div>
    </div>
  );
}
