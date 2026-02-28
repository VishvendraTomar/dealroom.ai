"use client";

import { motion } from "motion/react";
import {
  PiggyBank,
  CheckCircle2,
  XCircle,
  ShieldAlert,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { BudgetScenario } from "@/hooks/useLiveProposal";

interface BudgetOptionsProps {
  scenarios?: BudgetScenario[];
  baseCost: number;
}

const RISK_COLOR: Record<string, string> = {
  Low: "text-emerald-600 dark:text-emerald-400",
  Medium: "text-amber-600 dark:text-amber-400",
  High: "text-red-600 dark:text-red-400",
  Critical: "text-red-700 dark:text-red-300",
};

function riskLevel(assessment: string): string {
  if (assessment.startsWith("Low")) return "Low";
  if (assessment.startsWith("Medium")) return "Medium";
  if (assessment.startsWith("High")) return "High";
  if (assessment.startsWith("Critical")) return "Critical";
  return "Medium";
}

export function BudgetOptions({ scenarios, baseCost }: BudgetOptionsProps) {
  if (!scenarios || scenarios.length === 0) {
    return <section id="budget" className="scroll-mt-8" />;
  }

  return (
    <section id="budget" className="mb-12 scroll-mt-8">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.4 }}
      >
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white flex items-center gap-2 mb-1">
          <PiggyBank className="size-5 text-pink-500" />
          Budget Options
        </h2>
        <p className="text-sm text-gray-400 dark:text-slate-500 mb-4">
          Alternative budget scenarios if you need to optimize costs.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {scenarios.map((scenario, i) => {
            const level = riskLevel(scenario.risk_assessment);
            const savingsPct = baseCost
              ? Math.round((scenario.savings / baseCost) * 100)
              : 0;

            return (
              <Card
                key={i}
                className="border-gray-200 dark:border-slate-700 bg-white dark:bg-[#1e293b] shadow-sm"
              >
                <CardContent className="p-5">
                  <div className="flex items-center justify-between mb-3">
                    <p className="text-2xl font-bold text-gray-900 dark:text-white">
                      ${scenario.budget.toLocaleString()}
                    </p>
                    <Badge
                      variant="outline"
                      className="text-[10px] border-pink-200 dark:border-pink-500/30 text-pink-600 dark:text-pink-400 bg-pink-50 dark:bg-pink-500/10"
                    >
                      -{savingsPct}%
                    </Badge>
                  </div>

                  <p className="text-xs text-gray-500 dark:text-slate-400 mb-3">
                    Saves ${scenario.savings.toLocaleString()} by deferring{" "}
                    {(scenario.removed_feature_names ?? []).length} feature(s)
                  </p>

                  {/* Pros */}
                  <div className="space-y-1.5 mb-3">
                    {scenario.pros.slice(0, 3).map((pro, j) => (
                      <div
                        key={j}
                        className="flex items-start gap-1.5 text-xs text-emerald-700 dark:text-emerald-400"
                      >
                        <CheckCircle2 className="size-3 mt-0.5 shrink-0" />
                        <span>{pro}</span>
                      </div>
                    ))}
                  </div>

                  {/* Cons */}
                  <div className="space-y-1.5 mb-3">
                    {scenario.cons.slice(0, 3).map((con, j) => (
                      <div
                        key={j}
                        className="flex items-start gap-1.5 text-xs text-red-600 dark:text-red-400"
                      >
                        <XCircle className="size-3 mt-0.5 shrink-0" />
                        <span>{con}</span>
                      </div>
                    ))}
                  </div>

                  {/* Risk */}
                  <div
                    className={`flex items-center gap-1.5 text-xs font-medium ${RISK_COLOR[level] ?? RISK_COLOR.Medium}`}
                  >
                    <ShieldAlert className="size-3.5" />
                    {scenario.risk_assessment}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </motion.div>
    </section>
  );
}
