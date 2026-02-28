"use client";

import { RefreshCw, ChevronLeft, ChevronRight } from "lucide-react";

import { useTheme } from "@/components/ThemeProvider";

export function BrowserFrame({
  url = "app.clientname.com",
  children,
}: {
  url?: string;
  children: React.ReactNode;
}) {
  const { theme } = useTheme();
  const dark = theme === "dark";

  return (
    <div
      className={`w-full rounded-xl border shadow-xl overflow-hidden ${
        dark ? "border-slate-700 bg-slate-900" : "border-gray-200 bg-white"
      }`}
    >
      {/* Browser chrome */}
      <div
        className={`flex items-center gap-3 border-b px-4 py-2.5 ${
          dark ? "border-slate-700 bg-slate-800" : "border-gray-100 bg-gray-50"
        }`}
      >
        {/* Traffic lights */}
        <div className="flex items-center gap-1.5 shrink-0">
          <div className="size-3 rounded-full bg-red-400" />
          <div className="size-3 rounded-full bg-amber-400" />
          <div className="size-3 rounded-full bg-emerald-400" />
        </div>

        {/* Navigation */}
        <div className="flex items-center gap-1 shrink-0">
          <button className={`p-0.5 ${dark ? "text-slate-500" : "text-gray-400"}`}>
            <ChevronLeft className="size-4" />
          </button>
          <button className={`p-0.5 ${dark ? "text-slate-500" : "text-gray-400"}`}>
            <ChevronRight className="size-4" />
          </button>
        </div>

        {/* URL bar */}
        <div
          className={`flex flex-1 items-center gap-2 rounded-md border px-3 py-1 ${
            dark
              ? "border-slate-600 bg-slate-900 text-slate-400"
              : "border-gray-200 bg-white text-gray-500"
          }`}
        >
          <svg className="size-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="3" y="11" width="18" height="11" rx="2" />
            <path d="M7 11V7a5 5 0 0 1 10 0v4" />
          </svg>
          <span className="text-xs truncate">{url}</span>
        </div>

        {/* Refresh */}
        <button className={`shrink-0 ${dark ? "text-slate-500" : "text-gray-400"}`}>
          <RefreshCw className="size-3.5" />
        </button>
      </div>

      {/* Content area */}
      <div
        className={`relative min-h-[500px] overflow-hidden ${
          dark ? "bg-slate-900" : "bg-white"
        }`}
      >
        {children}
      </div>
    </div>
  );
}
