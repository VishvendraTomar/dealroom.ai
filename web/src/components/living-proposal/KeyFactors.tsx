"use client";

import { motion } from "motion/react";
import { AlertTriangle, Cpu, Briefcase, ShieldAlert } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import type { KeyFactor } from "@/hooks/useLiveProposal";

interface KeyFactorsProps {
  factors?: KeyFactor[];
}

const CATEGORY_STYLE: Record<
  string,
  { icon: typeof Cpu; color: string; bg: string }
> = {
  Technical: {
    icon: Cpu,
    color: "text-cyan-600 dark:text-cyan-400",
    bg: "bg-cyan-50 dark:bg-cyan-500/10 border-cyan-200 dark:border-cyan-500/20",
  },
  Business: {
    icon: Briefcase,
    color: "text-blue-600 dark:text-blue-400",
    bg: "bg-blue-50 dark:bg-blue-500/10 border-blue-200 dark:border-blue-500/20",
  },
  Risk: {
    icon: ShieldAlert,
    color: "text-amber-600 dark:text-amber-400",
    bg: "bg-amber-50 dark:bg-amber-500/10 border-amber-200 dark:border-amber-500/20",
  },
};

export function KeyFactors({ factors }: KeyFactorsProps) {
  if (!factors || factors.length === 0) {
    return <section id="key-factors" className="scroll-mt-8" />;
  }

  return (
    <section id="key-factors" className="mb-12 scroll-mt-8">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.4 }}
      >
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white flex items-center gap-2 mb-4">
          <AlertTriangle className="size-5 text-amber-500" />
          Key Factors
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {factors.map((group) => {
            const style =
              CATEGORY_STYLE[group.category] ?? CATEGORY_STYLE.Business;
            const Icon = style.icon;

            return (
              <Card
                key={group.category}
                className={`border shadow-sm ${style.bg}`}
              >
                <CardContent className="p-5">
                  <div className="flex items-center gap-2 mb-3">
                    <Icon className={`size-4 ${style.color}`} />
                    <p
                      className={`text-sm font-semibold ${style.color}`}
                    >
                      {group.category}
                    </p>
                  </div>
                  <ul className="space-y-2">
                    {group.factors.map((factor, j) => (
                      <li
                        key={j}
                        className="text-xs text-gray-600 dark:text-slate-300 flex items-start gap-2"
                      >
                        <div className="mt-1.5 size-1.5 rounded-full bg-current shrink-0 opacity-40" />
                        {factor}
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </motion.div>
    </section>
  );
}
