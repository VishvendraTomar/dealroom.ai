"use client";

import { Mic, MicOff, Camera, Hand, MessageCircle, LogOut, Users, Monitor } from "lucide-react";

interface ClassroomScreenProps {
  title?: string;
  primaryColor?: string;
  items?: unknown[];
  variant?: "mobile" | "desktop";
}

const PARTICIPANTS = [
  { name: "Amit", initial: "A", color: "bg-blue-500" },
  { name: "Neha", initial: "N", color: "bg-purple-500" },
  { name: "Prof. Williams", initial: "W", color: "bg-emerald-500" },
  { name: "Rahul", initial: "R", color: "bg-amber-500" },
];

const CHAT_MESSAGES = [
  { sender: "Amit", text: "Can you explain the useEffect cleanup?", time: "2:31 PM" },
  { sender: "Neha", text: "Great question! I was wondering the same", time: "2:32 PM" },
  { sender: "Prof. Williams", text: "Let me show you with an example...", time: "2:33 PM" },
];

export function ClassroomScreen({
  title = "Live: Advanced React",
  primaryColor = "#3b82f6",
  variant = "mobile",
}: ClassroomScreenProps) {
  const desktop = variant === "desktop";

  return (
    <div className="flex h-full flex-col bg-gray-900">
      {/* Header */}
      <div className={`shrink-0 flex items-center justify-between ${desktop ? "px-6 py-3" : "px-4 py-2.5"}`}>
        <div className="flex items-center gap-2">
          <div className="size-2 rounded-full bg-red-500 animate-pulse" />
          <span className="text-sm font-semibold text-white">{title}</span>
        </div>
        <div className="flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1">
          <Users className="size-3 text-white/70" />
          <span className="text-[11px] text-white/80">23</span>
        </div>
      </div>

      {/* Main content area */}
      <div className={`flex flex-1 min-h-0 ${desktop ? "gap-3 px-6 pb-3" : "flex-col px-4 pb-2"}`}>
        {/* Video / screen share area */}
        <div className={`relative rounded-xl bg-gray-800 overflow-hidden ${desktop ? "flex-1" : "w-full aspect-video"}`}>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <Monitor className="size-8 text-gray-500 mb-2" />
            <p className="text-xs text-gray-400">Prof. Williams is sharing screen</p>
          </div>

          {/* Participant strip */}
          <div className="absolute bottom-2 left-2 right-2 flex items-center gap-1.5">
            {PARTICIPANTS.map((p, i) => (
              <div
                key={i}
                className={`flex size-8 items-center justify-center rounded-full border-2 border-gray-800 text-[10px] font-bold text-white ${p.color}`}
              >
                {p.initial}
              </div>
            ))}
            <div className="flex size-8 items-center justify-center rounded-full border-2 border-gray-800 bg-gray-600 text-[9px] font-medium text-gray-300">
              +19
            </div>
          </div>
        </div>

        {/* Chat sidebar (desktop) / toggle (mobile shows inline) */}
        {desktop && (
          <div className="w-56 shrink-0 flex flex-col rounded-xl bg-gray-800 overflow-hidden">
            <div className="shrink-0 flex items-center gap-2 border-b border-gray-700 px-3 py-2.5">
              <MessageCircle className="size-3.5 text-gray-400" />
              <span className="text-xs font-medium text-gray-300">Chat</span>
            </div>
            <div className="flex-1 overflow-y-auto p-3 space-y-3">
              {CHAT_MESSAGES.map((msg, i) => (
                <div key={i}>
                  <div className="flex items-center gap-1.5 mb-0.5">
                    <span
                      className="text-[10px] font-semibold"
                      style={{ color: msg.sender === "Prof. Williams" ? "#10b981" : primaryColor }}
                    >
                      {msg.sender}
                    </span>
                    <span className="text-[9px] text-gray-500">{msg.time}</span>
                  </div>
                  <p className="text-[11px] text-gray-300 leading-relaxed">{msg.text}</p>
                </div>
              ))}
            </div>
            <div className="shrink-0 border-t border-gray-700 p-2">
              <div className="flex items-center rounded-lg bg-gray-700 px-2.5 py-1.5">
                <span className="text-[11px] text-gray-500">Type a message...</span>
              </div>
            </div>
          </div>
        )}

        {/* Mobile chat preview */}
        {!desktop && (
          <div className="mt-2 space-y-1.5">
            {CHAT_MESSAGES.slice(-2).map((msg, i) => (
              <div key={i} className="flex items-start gap-2 rounded-lg bg-gray-800 px-3 py-2">
                <span
                  className="text-[10px] font-semibold shrink-0"
                  style={{ color: msg.sender === "Prof. Williams" ? "#10b981" : primaryColor }}
                >
                  {msg.sender}
                </span>
                <p className="text-[10px] text-gray-400 leading-relaxed">{msg.text}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Bottom controls */}
      <div className={`shrink-0 bg-gray-900/95 backdrop-blur-sm border-t border-gray-800 ${desktop ? "px-8 py-3" : "px-4 py-2.5"}`}>
        <div className="flex items-center justify-center gap-3">
          <button className="flex size-10 items-center justify-center rounded-full bg-red-500/20 text-red-400">
            <MicOff className="size-4" />
          </button>
          <button className="flex size-10 items-center justify-center rounded-full bg-gray-700 text-white">
            <Camera className="size-4" />
          </button>
          <button className="flex size-10 items-center justify-center rounded-full bg-gray-700 text-white">
            <Hand className="size-4" />
          </button>
          <button className="flex size-10 items-center justify-center rounded-full bg-gray-700 text-white">
            <MessageCircle className="size-4" />
          </button>
          <button className="flex size-10 items-center justify-center rounded-full bg-red-500 text-white">
            <LogOut className="size-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
