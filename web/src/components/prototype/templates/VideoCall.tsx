"use client";

import { Mic, MicOff, Video, PhoneOff, Monitor, MoreHorizontal, MessageSquare } from "lucide-react";

interface VideoCallProps {
  title?: string;
  primaryColor?: string;
  items?: unknown[];
  variant?: "mobile" | "desktop";
}

export function VideoCall({
  title = "Dr. Sarah Mitchell",
  primaryColor = "#3b82f6",
  variant = "mobile",
}: VideoCallProps) {
  const desktop = variant === "desktop";

  return (
    <div className="flex h-full flex-col bg-gray-900">
      {/* Main participant area */}
      <div className="relative flex-1">
        <div className="absolute inset-0 bg-gradient-to-b from-gray-800 to-gray-900 flex items-center justify-center">
          {/* Remote participant placeholder */}
          <div className="flex flex-col items-center">
            <div
              className="flex size-20 items-center justify-center rounded-full text-white text-2xl font-bold"
              style={{ backgroundColor: primaryColor }}
            >
              {title.charAt(0)}
            </div>
            <p className="mt-3 text-sm font-medium text-white">{title}</p>
            <p className="text-xs text-gray-400 mt-1">Connected • 12:34</p>
          </div>
        </div>

        {/* Top bar */}
        <div className="absolute top-0 left-0 right-0 flex items-center justify-between bg-gradient-to-b from-black/40 to-transparent px-4 pt-3 pb-6">
          <div className="flex items-center gap-2">
            <div className="size-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-xs font-medium text-white/80">12:34</span>
          </div>
          <button className="text-white/70">
            <MoreHorizontal className="size-5" />
          </button>
        </div>

        {/* Self-view PiP */}
        <div className={`absolute ${desktop ? "bottom-4 right-4 w-40 h-28" : "bottom-3 right-3 w-24 h-32"} rounded-xl border-2 border-white/20 bg-gray-700 overflow-hidden shadow-lg`}>
          <div className="flex h-full items-center justify-center">
            <div className="flex flex-col items-center">
              <div className="flex size-10 items-center justify-center rounded-full bg-gray-600 text-white text-sm font-bold">
                Y
              </div>
              <p className="text-[10px] text-gray-400 mt-1">You</p>
            </div>
          </div>
          {/* Muted indicator */}
          <div className="absolute top-1.5 right-1.5 flex size-5 items-center justify-center rounded-full bg-red-500/80">
            <MicOff className="size-2.5 text-white" />
          </div>
        </div>

        {/* Participant count */}
        {desktop && (
          <div className="absolute top-3 left-1/2 -translate-x-1/2 flex items-center gap-2 rounded-full bg-black/30 px-3 py-1 backdrop-blur-sm">
            <div className="flex -space-x-1.5">
              {["bg-blue-500", "bg-emerald-500", "bg-purple-500"].map((color, i) => (
                <div key={i} className={`size-5 rounded-full border border-gray-800 ${color} flex items-center justify-center text-[8px] text-white font-bold`}>
                  {["S", "Y", "J"][i]}
                </div>
              ))}
            </div>
            <span className="text-xs text-white/80">3 participants</span>
          </div>
        )}
      </div>

      {/* Bottom controls */}
      <div className={`shrink-0 bg-gray-900/95 backdrop-blur-sm ${desktop ? "px-8 py-4" : "px-4 py-3"}`}>
        <div className="flex items-center justify-center gap-4">
          <button className="flex size-11 items-center justify-center rounded-full bg-gray-700 text-white">
            <Mic className="size-5" />
          </button>
          <button className="flex size-11 items-center justify-center rounded-full bg-gray-700 text-white">
            <Video className="size-5" />
          </button>
          <button className="flex size-11 items-center justify-center rounded-full bg-gray-700 text-white">
            <Monitor className="size-5" />
          </button>
          <button className="flex size-11 items-center justify-center rounded-full bg-gray-700 text-white">
            <MessageSquare className="size-5" />
          </button>
          <button className="flex size-12 items-center justify-center rounded-full bg-red-500 text-white">
            <PhoneOff className="size-5" />
          </button>
        </div>
      </div>
    </div>
  );
}
