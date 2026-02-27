"use client";

import { Wifi, Signal, Battery } from "lucide-react";

import { useTheme } from "@/components/ThemeProvider";

export function PhoneFrame({
  children,
}: {
  children: React.ReactNode;
}) {
  const { theme } = useTheme();
  const dark = theme === "dark";

  return (
    <div className="relative mx-auto w-[300px] h-[600px] rounded-[40px] border-[4px] border-gray-900 bg-gray-900 shadow-2xl overflow-hidden">
      {/* Status bar */}
      <div
        className={`relative z-20 flex items-center justify-between px-6 pt-2 pb-1 transition-colors duration-200 ${
          dark ? "bg-slate-900" : "bg-white"
        }`}
      >
        <span
          className={`text-[10px] font-semibold ${dark ? "text-slate-300" : "text-gray-900"}`}
        >
          9:41
        </span>
        {/* Notch */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[120px] h-[28px] bg-gray-900 rounded-b-[18px]" />
        <div className="flex items-center gap-1">
          <Signal className={`size-3 ${dark ? "text-slate-300" : "text-gray-900"}`} />
          <Wifi className={`size-3 ${dark ? "text-slate-300" : "text-gray-900"}`} />
          <Battery className={`size-3.5 ${dark ? "text-slate-300" : "text-gray-900"}`} />
        </div>
      </div>

      {/* Screen content */}
      <div
        className={`relative h-[calc(100%-28px)] overflow-hidden transition-colors duration-200 ${
          dark ? "bg-slate-900" : "bg-white"
        }`}
      >
        {children}
      </div>

      {/* Home indicator */}
      <div
        className={`absolute bottom-2 left-1/2 -translate-x-1/2 w-[100px] h-[4px] rounded-full z-20 ${
          dark ? "bg-slate-600" : "bg-gray-900/20"
        }`}
      />
    </div>
  );
}
