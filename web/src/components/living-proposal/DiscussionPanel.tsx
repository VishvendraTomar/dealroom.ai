"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { MessageSquare, Send, Loader2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import type { DiscussionMessage } from "@/hooks/useLiveProposal";

interface DiscussionPanelProps {
  discussions: DiscussionMessage[];
  discussing: boolean;
  onSend: (message: string) => void;
}

export function DiscussionPanel({
  discussions,
  discussing,
  onSend,
}: DiscussionPanelProps) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [discussions]);

  const handleSend = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      const msg = input.trim();
      if (!msg) return;
      setInput("");
      onSend(msg);
    },
    [input, onSend],
  );

  return (
    <>
      {/* FAB button */}
      <button
        onClick={() => setOpen((v) => !v)}
        className="fixed bottom-6 right-6 z-50 size-14 rounded-full bg-blue-600 hover:bg-blue-500 text-white shadow-lg flex items-center justify-center transition-transform hover:scale-105"
        title="Ask a question"
      >
        {open ? (
          <X className="size-5" />
        ) : (
          <>
            <MessageSquare className="size-5" />
            {discussions.length > 0 && (
              <span className="absolute -top-1 -right-1 size-5 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center">
                {discussions.length}
              </span>
            )}
          </>
        )}
      </button>

      {/* Slide-out panel */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ x: "100%", opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: "100%", opacity: 0 }}
            transition={{ type: "spring", damping: 25, stiffness: 300 }}
            className="fixed right-0 top-0 h-screen w-full sm:w-96 z-40 border-l bg-white dark:bg-[#1e293b] border-gray-200 dark:border-slate-700 shadow-2xl flex flex-col"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200 dark:border-slate-700">
              <h3 className="text-sm font-semibold text-gray-900 dark:text-white flex items-center gap-2">
                <MessageSquare className="size-4 text-blue-500" />
                Discussion
              </h3>
              <button
                onClick={() => setOpen(false)}
                className="size-8 rounded-md flex items-center justify-center text-gray-400 hover:text-gray-600 dark:hover:text-slate-300 hover:bg-gray-100 dark:hover:bg-slate-800"
              >
                <X className="size-4" />
              </button>
            </div>

            {/* Messages */}
            <ScrollArea className="flex-1">
              <div className="flex flex-col gap-3 p-4">
                {discussions.length === 0 && !discussing && (
                  <p className="text-center text-sm py-12 text-gray-400 dark:text-slate-500">
                    Ask a question about this proposal...
                  </p>
                )}
                {discussions.map((msg, i) => (
                  <div
                    key={i}
                    className={`flex ${msg.sender === "client" ? "justify-end" : "justify-start"}`}
                  >
                    <div
                      className={`max-w-[85%] rounded-lg px-4 py-2.5 text-sm leading-relaxed ${
                        msg.sender === "client"
                          ? "bg-blue-600 text-white"
                          : "bg-gray-100 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-800 dark:text-slate-200"
                      }`}
                    >
                      {msg.sender === "client"
                        ? msg.message
                        : msg.ai_response || msg.message}
                    </div>
                  </div>
                ))}
                {discussing && (
                  <div className="flex justify-start">
                    <div className="rounded-lg px-4 py-2.5 text-sm bg-gray-100 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-400 dark:text-slate-400">
                      <Loader2 className="size-4 animate-spin inline mr-1.5" />
                      Thinking...
                    </div>
                  </div>
                )}
                <div ref={endRef} />
              </div>
            </ScrollArea>

            {/* Input */}
            <div className="border-t border-gray-200 dark:border-slate-700 p-3">
              <form onSubmit={handleSend} className="flex gap-2">
                <Input
                  placeholder="Ask about this proposal..."
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  className="flex-1 dark:bg-slate-800 dark:border-slate-600 dark:text-white dark:placeholder:text-slate-500"
                  disabled={discussing}
                />
                <Button
                  type="submit"
                  disabled={!input.trim() || discussing}
                  size="icon"
                  className="bg-blue-600 hover:bg-blue-500"
                >
                  <Send className="size-4" />
                </Button>
              </form>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
