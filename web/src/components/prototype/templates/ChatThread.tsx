"use client";

import { Send, Paperclip, Smile, Check, CheckCheck } from "lucide-react";

interface ChatThreadProps {
  title?: string;
  primaryColor?: string;
  items?: unknown[];
  variant?: "mobile" | "desktop";
}

const MESSAGES = [
  { id: 1, sender: "them", text: "Hi! I saw your listing and I'm very interested.", time: "10:23 AM", status: "read" },
  { id: 2, sender: "me", text: "Thank you! Would you like to schedule a viewing?", time: "10:25 AM", status: "read" },
  { id: 3, sender: "them", text: "Yes, that would be great! Are you available this Saturday?", time: "10:26 AM", status: "read" },
  { id: 4, sender: "me", text: "Saturday works perfectly. How about 2 PM?", time: "10:28 AM", status: "delivered" },
  { id: 5, sender: "them", text: "Perfect, see you then! 😊", time: "10:29 AM", status: "read" },
];

export function ChatThread({
  title = "Emma Wilson",
  primaryColor = "#3b82f6",
  variant = "mobile",
}: ChatThreadProps) {
  const desktop = variant === "desktop";

  return (
    <div className="flex h-full flex-col">
      {/* Chat header */}
      <div className={`shrink-0 border-b border-gray-100 bg-white ${desktop ? "px-6 py-3" : "px-4 py-2.5"}`}>
        <div className="flex items-center gap-3">
          <div
            className="flex size-9 items-center justify-center rounded-full text-white text-sm font-bold"
            style={{ backgroundColor: primaryColor }}
          >
            {title.charAt(0)}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-gray-900 truncate">{title}</p>
            <div className="flex items-center gap-1">
              <div className="size-1.5 rounded-full bg-emerald-500" />
              <span className="text-[11px] text-emerald-600">Online</span>
            </div>
          </div>
        </div>
      </div>

      {/* Messages */}
      <div className={`flex-1 overflow-y-auto space-y-3 ${desktop ? "px-6 py-4" : "px-4 py-3"}`}>
        {MESSAGES.map((msg) => {
          const isMe = msg.sender === "me";
          return (
            <div key={msg.id} className={`flex ${isMe ? "justify-end" : "justify-start"}`}>
              <div
                className={`max-w-[75%] rounded-2xl px-3.5 py-2.5 ${
                  isMe
                    ? "text-white rounded-br-md"
                    : "bg-gray-100 text-gray-800 rounded-bl-md"
                }`}
                style={isMe ? { backgroundColor: primaryColor } : undefined}
              >
                <p className="text-sm leading-relaxed">{msg.text}</p>
                <div className={`flex items-center justify-end gap-1 mt-1 ${isMe ? "text-white/70" : "text-gray-400"}`}>
                  <span className="text-[10px]">{msg.time}</span>
                  {isMe && (
                    msg.status === "read"
                      ? <CheckCheck className="size-3" />
                      : <Check className="size-3" />
                  )}
                </div>
              </div>
            </div>
          );
        })}

        {/* Typing indicator */}
        <div className="flex justify-start">
          <div className="rounded-2xl rounded-bl-md bg-gray-100 px-4 py-3">
            <div className="flex gap-1">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="size-1.5 rounded-full bg-gray-400"
                  style={{
                    animation: `pulse 1.4s ease-in-out ${i * 0.2}s infinite`,
                  }}
                />
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Input bar */}
      <div className={`shrink-0 border-t border-gray-100 bg-white ${desktop ? "px-6 py-3" : "px-3 py-2.5"}`}>
        <div className="flex items-center gap-2">
          <button className="shrink-0 p-1.5 text-gray-400">
            <Paperclip className="size-5" />
          </button>
          <div className="flex-1 flex items-center gap-2 rounded-full border border-gray-200 bg-gray-50 px-4 py-2">
            <span className="flex-1 text-sm text-gray-400">Type a message...</span>
            <Smile className="size-4 text-gray-400" />
          </div>
          <button
            className="flex size-9 shrink-0 items-center justify-center rounded-full text-white"
            style={{ backgroundColor: primaryColor }}
          >
            <Send className="size-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
