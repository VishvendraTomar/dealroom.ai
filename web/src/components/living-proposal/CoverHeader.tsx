"use client";

import { motion } from "motion/react";
import { Badge } from "@/components/ui/badge";
import { Share2 } from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";
import type { Strategy } from "@/hooks/useLiveProposal";

interface CoverHeaderProps {
  clientName: string;
  strategy: Strategy | null;
  onShareClick: () => void;
}

export function CoverHeader({
  clientName,
  strategy,
  onShareClick,
}: CoverHeaderProps) {
  const today = new Date().toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return (
    <section id="cover" className="mb-12">
      <motion.div
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        {/* Top bar */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-3">
            <div className="flex size-7 items-center justify-center rounded-full bg-emerald-600 text-white font-bold text-sm">
              d.
            </div>
            <div>
              <p className="text-sm font-medium text-gray-900 dark:text-white">
                DealRoom<span className="text-emerald-500">.ai</span>
              </p>
              <p className="text-xs text-gray-400 dark:text-slate-500">
                Interactive Proposal
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onShareClick}
              className="inline-flex items-center justify-center size-9 rounded-md border transition-colors border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-600 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-slate-700"
              title="Share proposal"
            >
              <Share2 className="size-4" />
            </button>
            <ThemeToggle />
          </div>
        </div>

        {/* Title block */}
        <div className="border-l-4 border-blue-600 pl-6 py-2">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
            {clientName}
          </h1>
          <div className="flex items-center gap-3 flex-wrap">
            <Badge
              variant="outline"
              className="border-blue-200 dark:border-blue-500/30 bg-blue-50 dark:bg-blue-500/10 text-blue-700 dark:text-blue-400 text-xs"
            >
              {strategy?.name ?? "Custom"} Strategy
            </Badge>
            <span className="text-sm text-gray-400 dark:text-slate-500">
              {today}
            </span>
          </div>
        </div>
      </motion.div>
    </section>
  );
}
