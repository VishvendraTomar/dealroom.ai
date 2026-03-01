"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Wallet,
  ChevronDown,
  Check,
  AlertTriangle,
  Loader2,
  Shield,
  ShieldAlert,
  ShieldX,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { BudgetScenario } from "@/hooks/useLiveProposal";

interface BudgetScenariosProps {
  scenarios: BudgetScenario[];
  currentCost: number;
  onApply: (index: number, disabledFeatureIds: string[]) => void;
  applying: boolean;
  appliedIndex: number | null;
}

function scenarioLabel(budget: number, baseCost: number): string {
  const ratio = budget / baseCost;
  if (ratio > 0.8) return "Streamlined";
  if (ratio > 0.65) return "MVP Focus";
  return "Lean Start";
}

function riskLevel(assessment: string): "low" | "medium" | "high" | "critical" {
  const lower = assessment.toLowerCase();
  if (lower.startsWith("critical")) return "critical";
  if (lower.startsWith("high")) return "high";
  if (lower.startsWith("medium")) return "medium";
  return "low";
}

const RISK_STYLES: Record<string, { border: string; badge: string; icon: typeof Shield }> = {
  low: {
    border: "border-t-emerald-500",
    badge: "bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/30",
    icon: Shield,
  },
  medium: {
    border: "border-t-amber-500",
    badge: "bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-500/30",
    icon: ShieldAlert,
  },
  high: {
    border: "border-t-red-500",
    badge: "bg-red-50 dark:bg-red-500/10 text-red-700 dark:text-red-400 border-red-200 dark:border-red-500/30",
    icon: ShieldX,
  },
  critical: {
    border: "border-t-red-700",
    badge: "bg-red-100 dark:bg-red-500/20 text-red-800 dark:text-red-300 border-red-300 dark:border-red-500/40",
    icon: ShieldX,
  },
};

export function BudgetScenarios({
  scenarios,
  currentCost,
  onApply,
  applying,
  appliedIndex,
}: BudgetScenariosProps) {
  const [expanded, setExpanded] = useState(false);

  if (!scenarios || scenarios.length === 0) return null;

  // Use the first scenario's budget + savings to derive a rough base cost
  const baseCost = scenarios[0].budget + scenarios[0].savings;

  return (
    <div className="mt-8">
      {/* Collapsible header */}
      <button
        onClick={() => setExpanded((v) => !v)}
        className="w-full flex items-center justify-between group cursor-pointer"
      >
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center size-9 rounded-lg bg-violet-50 dark:bg-violet-500/10">
            <Wallet className="size-4.5 text-violet-600 dark:text-violet-400" />
          </div>
          <div className="text-left">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center gap-2">
              Budget Options
              <Badge
                variant="outline"
                className="text-[10px] border-gray-300 dark:border-slate-600 text-gray-500 dark:text-slate-400"
              >
                {scenarios.length} available
              </Badge>
            </h3>
            <p className="text-xs text-gray-500 dark:text-slate-400">
              Explore pre-configured budget alternatives
            </p>
          </div>
        </div>
        <motion.div animate={{ rotate: expanded ? 180 : 0 }} transition={{ duration: 0.2 }}>
          <ChevronDown className="size-5 text-gray-400 dark:text-slate-500 group-hover:text-gray-600 dark:group-hover:text-slate-300 transition-colors" />
        </motion.div>
      </button>

      {/* Expandable content */}
      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: "easeInOut" }}
            className="overflow-hidden"
          >
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-5">
              {scenarios.map((scenario, idx) => {
                const risk = riskLevel(scenario.risk_assessment);
                const style = RISK_STYLES[risk] || RISK_STYLES.low;
                const RiskIcon = style.icon;
                const label = scenarioLabel(scenario.budget, baseCost);
                const isApplied = appliedIndex === idx;

                return (
                  <motion.div
                    key={idx}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.1, duration: 0.3 }}
                  >
                    <Card
                      className={`relative border-t-[3px] ${style.border} transition-colors duration-200 border-gray-200 dark:border-slate-700 bg-white dark:bg-[#1e293b] ${
                        isApplied ? "ring-2 ring-blue-500/50" : ""
                      }`}
                    >
                      <CardContent className="p-5">
                        {/* Label & budget */}
                        <div className="mb-3">
                          <p className="text-sm font-semibold text-gray-900 dark:text-white">
                            {label}
                          </p>
                          <p className="text-2xl font-bold mt-1 text-gray-900 dark:text-white">
                            ${scenario.budget.toLocaleString()}
                          </p>
                        </div>

                        {/* Savings + Risk badges */}
                        <div className="flex items-center gap-2 mb-4">
                          <Badge
                            variant="outline"
                            className="text-[10px] bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/30"
                          >
                            Save ${scenario.savings.toLocaleString()}
                          </Badge>
                          <Badge variant="outline" className={`text-[10px] ${style.badge}`}>
                            <RiskIcon className="size-3 mr-1" />
                            {risk.charAt(0).toUpperCase() + risk.slice(1)} risk
                          </Badge>
                        </div>

                        <div className="border-t border-gray-100 dark:border-slate-700 my-3" />

                        {/* Pros */}
                        <div className="space-y-1.5 mb-3">
                          {scenario.pros.map((pro, i) => (
                            <div key={i} className="flex items-start gap-2 text-xs">
                              <Check className="size-3.5 mt-0.5 shrink-0 text-emerald-500" />
                              <span className="text-gray-600 dark:text-slate-300">{pro}</span>
                            </div>
                          ))}
                        </div>

                        {/* Cons */}
                        <div className="space-y-1.5 mb-4">
                          {scenario.cons.map((con, i) => (
                            <div key={i} className="flex items-start gap-2 text-xs">
                              <AlertTriangle className="size-3.5 mt-0.5 shrink-0 text-amber-500" />
                              <span className="text-gray-600 dark:text-slate-300">{con}</span>
                            </div>
                          ))}
                        </div>

                        <div className="border-t border-gray-100 dark:border-slate-700 my-3" />

                        {/* Removed features */}
                        <p className="text-[10px] uppercase tracking-wide font-medium mb-1.5 text-gray-400 dark:text-slate-500">
                          Removes
                        </p>
                        <p className="text-xs text-gray-500 dark:text-slate-400 mb-4 line-clamp-2">
                          {(scenario.removed_feature_names ?? []).join(", ")}
                        </p>

                        {/* Apply button */}
                        <Button
                          variant={isApplied ? "outline" : "default"}
                          size="sm"
                          className={`w-full text-xs ${
                            isApplied
                              ? "border-blue-300 dark:border-blue-500/40 text-blue-600 dark:text-blue-400 cursor-default"
                              : "bg-blue-600 hover:bg-blue-500 text-white"
                          }`}
                          disabled={isApplied || applying}
                          onClick={() => onApply(idx, scenario.removed_features)}
                        >
                          {applying && !isApplied ? (
                            <>
                              <Loader2 className="size-3.5 animate-spin mr-1.5" />
                              Applying...
                            </>
                          ) : isApplied ? (
                            <>
                              <Check className="size-3.5 mr-1.5" />
                              Applied
                            </>
                          ) : (
                            "Apply This Scenario"
                          )}
                        </Button>
                      </CardContent>
                    </Card>
                  </motion.div>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
