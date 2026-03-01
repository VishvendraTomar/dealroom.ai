"use client";

import { motion } from "motion/react";
import { CalendarDays } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import type { TimelinePhase } from "@/hooks/useLiveProposal";

interface TimelinePhasesProps {
  phases?: TimelinePhase[];
  totalWeeks: number;
}

const PHASE_COLORS = [
  "bg-blue-500",
  "bg-indigo-500",
  "bg-violet-500",
  "bg-purple-500",
  "bg-fuchsia-500",
];

export function TimelinePhases({ phases, totalWeeks }: TimelinePhasesProps) {
  if (!phases || phases.length === 0) {
    return <section id="timeline" className="scroll-mt-8" />;
  }

  return (
    <section id="timeline" className="mb-12 scroll-mt-8">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.4 }}
      >
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white flex items-center gap-2 mb-4">
          <CalendarDays className="size-5 text-indigo-500" />
          Timeline & Phases
        </h2>

        <Card className="border-gray-200 dark:border-slate-700 bg-white dark:bg-[#1e293b] shadow-sm">
          <CardContent className="p-6">
            {/* Visual bar */}
            <div className="mb-6">
              <div className="flex items-center gap-0.5 h-8 rounded-lg overflow-hidden">
                {phases.map((phase, i) => {
                  const pct =
                    totalWeeks > 0
                      ? Math.max((phase.weeks / totalWeeks) * 100, 8)
                      : 100 / phases.length;
                  return (
                    <motion.div
                      key={i}
                      initial={{ width: 0 }}
                      whileInView={{ width: `${pct}%` }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.6, delay: i * 0.1 }}
                      className={`h-full ${PHASE_COLORS[i % PHASE_COLORS.length]} flex items-center justify-center`}
                    >
                      <span className="text-[10px] font-medium text-white truncate px-2">
                        {phase.weeks}w
                      </span>
                    </motion.div>
                  );
                })}
              </div>
              <div className="flex justify-between mt-1">
                <span className="text-[10px] text-gray-400 dark:text-slate-500">
                  Week 0
                </span>
                <span className="text-[10px] text-gray-400 dark:text-slate-500">
                  Week {totalWeeks}
                </span>
              </div>
            </div>

            {/* Phase details */}
            <div className="space-y-4">
              {phases.map((phase, i) => (
                <div key={i} className="flex gap-4">
                  <div className="flex flex-col items-center">
                    <div
                      className={`size-3 rounded-full shrink-0 ${PHASE_COLORS[i % PHASE_COLORS.length]}`}
                    />
                    {i < phases.length - 1 && (
                      <div className="w-px flex-1 bg-gray-200 dark:bg-slate-700 my-1" />
                    )}
                  </div>
                  <div className="pb-4">
                    <div className="flex items-center gap-2 mb-1">
                      <p className="text-sm font-medium text-gray-900 dark:text-white">
                        {phase.phase}
                      </p>
                      <span className="text-xs text-gray-400 dark:text-slate-500 font-mono">
                        {phase.weeks} weeks
                      </span>
                    </div>
                    {(phase.features ?? []).length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {(phase.features ?? []).map((feat, j) => (
                          <span
                            key={j}
                            className="inline-block text-[11px] rounded-md border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-gray-600 dark:text-slate-400 px-2 py-0.5"
                          >
                            {feat}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </section>
  );
}
