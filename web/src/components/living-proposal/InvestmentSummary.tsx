"use client";

import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence, useMotionValue, animate } from "motion/react";
import {
  DollarSign,
  Clock,
  Users,
  Code2,
  TrendingDown,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";
import { useTheme } from "@/components/ThemeProvider";
import type { Totals } from "@/hooks/useLiveProposal";

interface InvestmentSummaryProps {
  totals: Totals;
  originalCost: number;
}

const BREAKDOWN_COLORS = [
  "#3b82f6",
  "#f59e0b",
  "#10b981",
  "#8b5cf6",
  "#6366f1",
  "#94a3b8",
];

/**
 * Full investment dashboard — used inside the sticky right column on desktop.
 */
export function InvestmentSummary({
  totals,
  originalCost,
}: InvestmentSummaryProps) {
  const savings = originalCost - totals.total_cost;

  return (
    <Card className="border-gray-200 dark:border-slate-700 bg-white dark:bg-[#1e293b] shadow-sm overflow-hidden">
      <CardContent className="p-4">
        {/* Header */}
        <h3 className="text-base font-semibold text-gray-900 dark:text-white flex items-center gap-2 mb-4">
          <DollarSign className="size-4 text-emerald-500" />
          Investment Summary
        </h3>

        {/* Cost hero */}
        <div className="text-center mb-5">
          <p className="text-xs mb-1 text-gray-500 dark:text-slate-400">
            Total Investment
          </p>
          <div className="text-3xl font-bold text-gray-900 dark:text-white">
            <AnimatedNumber value={totals.total_cost} prefix="$" />
          </div>
          <AnimatePresence>
            {savings > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="inline-flex items-center gap-1 mt-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
              >
                <TrendingDown className="size-3" />$
                {savings.toLocaleString()} saved
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Stats grid */}
        <div className="grid grid-cols-3 gap-2 mb-5">
          <StatCard
            icon={Clock}
            label="Timeline"
            value={`${totals.timeline_weeks}w`}
          />
          <StatCard
            icon={Users}
            label="Team"
            value={`${totals.team_size}`}
          />
          <StatCard
            icon={Code2}
            label="Hours"
            value={`${totals.dev_hours.toLocaleString()}`}
          />
        </div>

        {/* Team Composition */}
        {totals.team_composition && (
          <div className="mb-5">
            <p className="text-[10px] font-medium text-gray-500 uppercase tracking-wide mb-2 flex items-center gap-1">
              <Users className="size-3" />
              Team
            </p>
            <div className="grid grid-cols-2 gap-2">
              <TeamCard
                label="FE"
                value={totals.team_composition.frontend}
                color="bg-blue-500"
              />
              <TeamCard
                label="BE"
                value={totals.team_composition.backend}
                color="bg-emerald-500"
              />
              <TeamCard
                label="QA"
                value={totals.team_composition.qa}
                color="bg-amber-500"
              />
              <TeamCard
                label="PM"
                value={totals.team_composition.pm}
                color="bg-purple-500"
              />
            </div>
          </div>
        )}

        {/* Cost breakdown chart */}
        <div>
          <p className="text-[10px] font-medium uppercase tracking-wide mb-2 text-gray-500 dark:text-slate-400">
            Cost Breakdown
          </p>
          <CostBreakdownChart totals={totals} />
        </div>
      </CardContent>
    </Card>
  );
}

/**
 * Collapsed mobile summary — shows just the total cost as a sticky bar.
 */
export function InvestmentMobileSummary({
  totals,
  originalCost,
}: InvestmentSummaryProps) {
  const savings = originalCost - totals.total_cost;

  return (
    <div className="rounded-lg border border-gray-200 dark:border-slate-700 bg-white dark:bg-[#1e293b] p-3 shadow-sm">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <DollarSign className="size-4 text-emerald-500" />
          <span className="text-sm font-semibold text-gray-900 dark:text-white">
            <AnimatedNumber value={totals.total_cost} prefix="$" />
          </span>
          {savings > 0 && (
            <span className="text-[10px] font-medium text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/10 px-1.5 py-0.5 rounded">
              -${savings.toLocaleString()}
            </span>
          )}
        </div>
        <div className="flex items-center gap-3 text-[10px] text-gray-400 dark:text-slate-500">
          <span className="flex items-center gap-0.5">
            <Clock className="size-3" />
            {totals.timeline_weeks}w
          </span>
          <span className="flex items-center gap-0.5">
            <Users className="size-3" />
            {totals.team_size}
          </span>
          <span className="flex items-center gap-0.5">
            <Code2 className="size-3" />
            {totals.dev_hours.toLocaleString()}h
          </span>
        </div>
      </div>
    </div>
  );
}

function AnimatedNumber({
  value,
  prefix = "",
  suffix = "",
}: {
  value: number;
  prefix?: string;
  suffix?: string;
}) {
  const motionVal = useMotionValue(0);
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    const controls = animate(motionVal, value, {
      duration: 0.8,
      ease: "easeOut",
      onUpdate: (v) => setDisplay(Math.round(v)),
    });
    return controls.stop;
  }, [value, motionVal]);

  return (
    <span>
      {prefix}
      {display.toLocaleString()}
      {suffix}
    </span>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Clock;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-lg border px-2 py-2 text-center transition-colors duration-200 border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800/50">
      <Icon className="size-3.5 mx-auto mb-0.5 text-gray-400 dark:text-slate-500" />
      <p className="text-[10px] text-gray-500 dark:text-slate-400">{label}</p>
      <p className="text-sm font-semibold text-gray-900 dark:text-slate-100">
        {value}
      </p>
    </div>
  );
}

function TeamCard({
  label,
  value,
  color,
}: {
  label: string;
  value: number;
  color: string;
}) {
  return (
    <div className="rounded-lg border px-2 py-2 text-center transition-colors duration-200 border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800">
      <div className="flex items-center justify-center gap-1 mb-0.5">
        <div className={`w-1.5 h-1.5 rounded-full ${color}`} />
        <span className="text-sm font-bold text-gray-900 dark:text-white">
          {value % 1 === 0 ? value : value.toFixed(1)}
        </span>
      </div>
      <p className="text-[9px] text-gray-500 dark:text-slate-400 uppercase tracking-wide">
        {label}
      </p>
    </div>
  );
}

function CostBreakdownChart({ totals }: { totals: Totals }) {
  const { theme } = useTheme();
  const isDark = theme === "dark";

  const chartData = useMemo(
    () => [
      { name: "Development", value: totals.cost_breakdown.development ?? 0 },
      { name: "QA", value: totals.cost_breakdown.qa ?? 0 },
      { name: "BA", value: totals.cost_breakdown.ba ?? 0 },
      { name: "Tech Lead", value: totals.cost_breakdown.tech_lead ?? 0 },
      { name: "UAT", value: totals.cost_breakdown.uat ?? 0 },
      { name: "Buffer", value: totals.cost_breakdown.buffer ?? 0 },
    ],
    [totals],
  );

  return (
    <ResponsiveContainer width="100%" height={160}>
      <BarChart data={chartData} layout="vertical" margin={{ left: 0, right: 0, top: 0, bottom: 0 }}>
        <XAxis
          type="number"
          tickFormatter={(v: number) => `$${(v / 1000).toFixed(0)}K`}
          tick={{ fontSize: 9, fill: isDark ? "#94a3b8" : "#9ca3af" }}
          axisLine={false}
          tickLine={false}
        />
        <YAxis
          type="category"
          dataKey="name"
          tick={{ fontSize: 9, fill: isDark ? "#cbd5e1" : "#6b7280" }}
          width={58}
          axisLine={false}
          tickLine={false}
        />
        <Tooltip
          formatter={(value) => [`$${Number(value).toLocaleString()}`, "Cost"]}
          contentStyle={{
            fontSize: 11,
            borderRadius: 8,
            border: isDark ? "1px solid #334155" : "1px solid #e5e7eb",
            backgroundColor: isDark ? "#1e293b" : "#fff",
            color: isDark ? "#e2e8f0" : undefined,
          }}
        />
        <Bar dataKey="value" radius={[0, 4, 4, 0]} barSize={14}>
          {chartData.map((_, idx) => (
            <Cell
              key={idx}
              fill={BREAKDOWN_COLORS[idx % BREAKDOWN_COLORS.length]}
            />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
