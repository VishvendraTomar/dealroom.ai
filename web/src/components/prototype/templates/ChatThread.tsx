"use client";

import { Send, Paperclip, Smile, Phone, MoreVertical } from "lucide-react";

interface ChatThreadProps {
  title?: string;
  primaryColor?: string;
}

const MESSAGES = [
  { sender: "them", text: "Hi! I saw you're looking for a yoga session this week?", time: "10:23 AM" },
  { sender: "me", text: "Yes! I'd love to book a private session. Do you have availability on Thursday?", time: "10:25 AM" },
  { sender: "them", text: "Thursday works great! I have 10 AM and 2 PM slots open. Which works better for you?", time: "10:26 AM" },
  { sender: "me", text: "2 PM would be perfect!", time: "10:28 AM" },
  { sender: "them", text: "Done! I've sent you a booking confirmation. Looking forward to our session! Remember to bring a mat and water bottle.", time: "10:29 AM" },
];

export function ChatThread({
  title = "Maya R.",
  primaryColor = "#3b82f6",
}: ChatThreadProps) {
  return (
    <div className="flex h-full flex-col">
      {/* Chat header */}
      <div className="flex items-center gap-3 border-b border-gray-100 px-4 py-3">
        <div
          className="flex size-9 shrink-0 items-center justify-center rounded-full text-white text-sm font-bold"
          style={{ backgroundColor: primaryColor }}
        >
          {title.charAt(0)}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-gray-900">{title}</p>
          <div className="flex items-center gap-1">
            <div className="size-1.5 rounded-full bg-emerald-500" />
            <span className="text-[11px] text-gray-500">Online</span>
          </div>
        </div>
        <button className="p-1.5 text-gray-400">
          <Phone className="size-4" />
        </button>
        <button className="p-1.5 text-gray-400">
          <MoreVertical className="size-4" />
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
        {MESSAGES.map((msg, i) => (
          <div
            key={i}
            className={`flex ${msg.sender === "me" ? "justify-end" : "justify-start"}`}
          >
            <div
              className={`max-w-[80%] rounded-2xl px-3.5 py-2.5 ${
                msg.sender === "me"
                  ? "rounded-br-sm text-white"
                  : "rounded-bl-sm bg-gray-100 text-gray-800"
              }`}
              style={msg.sender === "me" ? { backgroundColor: primaryColor } : undefined}
            >
              <p className="text-sm leading-relaxed">{msg.text}</p>
              <p
                className={`text-[10px] mt-1 text-right ${
                  msg.sender === "me" ? "text-white/70" : "text-gray-400"
                }`}
              >
                {msg.time}
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* Input bar */}
      <div className="border-t border-gray-100 px-3 py-2.5">
        <div className="flex items-center gap-2">
          <button className="p-1.5 text-gray-400">
            <Paperclip className="size-4" />
          </button>
          <div className="flex-1 flex items-center rounded-full border border-gray-200 bg-gray-50 px-3 py-2">
            <span className="text-sm text-gray-400 flex-1">Type a message...</span>
            <Smile className="size-4 text-gray-400" />
          </div>
          <button
            className="flex size-9 items-center justify-center rounded-full text-white"
            style={{ backgroundColor: primaryColor }}
          >
            <Send className="size-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
