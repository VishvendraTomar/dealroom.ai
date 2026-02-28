"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "motion/react";
import {
  Shield,
  Scale,
  Rocket,
  ArrowLeft,
  ArrowRight,
  Loader2,
  CheckCircle2,
  Clock,
  DollarSign,
  Users,
  Layers,
  BarChart3,
  Share2,
  AlertCircle,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { ShareDialog } from "@/components/ShareDialog";
import { apiFetch } from "@/lib/api";

// ─── Types ──────────────────────────────────────────────
interface TeamComposition {
  frontend: number;
  backend: number;
  qa: number;
  pm: number;
}

interface Strategy {
  name: string;
  description: string;
  total_cost: number;
  timeline_weeks: number;
  team_size: number;
  team_composition?: TeamComposition;
  features_included: string[];
  risk_level: string;
  ideal_for?: string;
}

interface ConfidenceScores {
  requirements: number;
  tech_stack: number;
  estimates: number;
  timeline: number;
  overall: number;
}

interface StrategiesResponse {
  strategies: Record<string, Strategy>;
  confidence_scores: ConfidenceScores;
  modules: unknown[];
}

type StrategyKey = "conservative" | "balanced" | "aggressive";
type PageState = "loading" | "ready" | "generating";

interface GenerateResult {
  slug: string;
  url: string;
}

const STRATEGY_META: Record<
  StrategyKey,
  {
    icon: typeof Shield;
    borderColor: string;
    glowColor: string;
    iconBg: string;
    iconColor: string;
    riskBadge: string;
    riskText: string;
  }
> = {
  conservative: {
    icon: Shield,
    borderColor: "border-t-indigo-500",
    glowColor: "shadow-[0_0_24px_rgba(99,102,241,0.25)]",
    iconBg: "bg-indigo-100 dark:bg-indigo-500/10",
    iconColor: "text-indigo-600 dark:text-indigo-400",
    riskBadge: "bg-emerald-100 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-300 dark:border-emerald-500/20",
    riskText: "Low Risk",
  },
  balanced: {
    icon: Scale,
    borderColor: "border-t-emerald-500",
    glowColor: "shadow-[0_0_24px_rgba(16,185,129,0.25)]",
    iconBg: "bg-emerald-100 dark:bg-emerald-500/10",
    iconColor: "text-emerald-600 dark:text-emerald-400",
    riskBadge: "bg-yellow-100 dark:bg-yellow-500/10 text-yellow-600 dark:text-yellow-400 border-yellow-300 dark:border-yellow-500/20",
    riskText: "Medium Risk",
  },
  aggressive: {
    icon: Rocket,
    borderColor: "border-t-red-500",
    glowColor: "shadow-[0_0_24px_rgba(239,68,68,0.25)]",
    iconBg: "bg-red-100 dark:bg-red-500/10",
    iconColor: "text-red-600 dark:text-red-400",
    riskBadge: "bg-red-100 dark:bg-red-500/10 text-red-600 dark:text-red-400 border-red-300 dark:border-red-500/20",
    riskText: "High Risk",
  },
};

const STRATEGY_ORDER: StrategyKey[] = ["conservative", "balanced", "aggressive"];

function scoreColorClass(val: number) {
  if (val >= 0.8) return "[&>[data-slot=progress-indicator]]:bg-emerald-500";
  if (val >= 0.5) return "[&>[data-slot=progress-indicator]]:bg-yellow-500";
  return "[&>[data-slot=progress-indicator]]:bg-red-500";
}

function scorePercent(val: number) {
  return Math.round(val * 100);
}

function formatCost(cost: number | undefined | null) {
  if (cost == null || isNaN(cost)) return '$0';
  if (cost >= 1000) return `$${(cost / 1000).toFixed(0)}K`;
  return `$${cost.toLocaleString()}`;
}

// ─── Component ──────────────────────────────────────────
export default function StrategiesPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const sessionId = params.id;

  const [pageState, setPageState] = useState<PageState>("loading");
  const [strategies, setStrategies] = useState<Record<string, Strategy>>({});
  const [confidence, setConfidence] = useState<ConfidenceScores>({
    requirements: 0,
    tech_stack: 0,
    estimates: 0,
    timeline: 0,
    overall: 0,
  });
  const [selected, setSelected] = useState<StrategyKey>("balanced");
  const [shareDialogOpen, setShareDialogOpen] = useState(false);
  const [generateResult, setGenerateResult] = useState<GenerateResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Fetch strategies on mount
  useEffect(() => {
    async function load() {
      try {
        const data = await apiFetch<StrategiesResponse>(
          `/api/session/${sessionId}/strategies`
        );
        setStrategies(data.strategies || {});
        setConfidence(
          data.confidence_scores || {
            requirements: 0,
            tech_stack: 0,
            estimates: 0,
            timeline: 0,
            overall: 0,
          }
        );
        setPageState("ready");
      } catch {
        setPageState("ready");
      }
    }
    load();
  }, [sessionId]);

  const handleGenerate = useCallback(async () => {
    setPageState("generating");
    setError(null);
    try {
      // Select strategy
      await apiFetch(`/api/session/${sessionId}/select-strategy`, {
        method: "POST",
        body: JSON.stringify({ strategy: selected }),
      });

      // Generate living proposal
      const result = await apiFetch<GenerateResult>(
        `/api/session/${sessionId}/generate-living`,
        { method: "POST" }
      );

      setGenerateResult(result);
      setPageState("ready");
      router.push(result.url);
    } catch (err) {
      console.error("Failed to generate living proposal:", err);
      setError("Failed to generate proposal. Please try again.");
      setPageState("ready");
    }
  }, [sessionId, selected, router]);

  // Loading skeleton
  if (pageState === "loading") {
    return (
      <div className="relative min-h-screen bg-slate-50 dark:bg-[#0f172a] text-slate-900 dark:text-white overflow-hidden transition-colors">
        <GridBg />
        <div className="relative z-10 mx-auto flex max-w-6xl flex-col gap-8 p-6 pt-10">
          <div className="h-8 w-64 animate-pulse rounded bg-slate-200 dark:bg-slate-700" />
          <div className="grid grid-cols-3 gap-6">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="h-72 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800/60"
              />
            ))}
          </div>
          <div className="h-40 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800/60" />
        </div>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen bg-slate-50 dark:bg-[#0f172a] text-slate-900 dark:text-white overflow-hidden transition-colors">
      <GridBg />

      <div className="relative z-10 mx-auto flex max-w-6xl flex-col gap-8 p-6 pt-10">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-between"
        >
          <div className="flex items-center gap-3">
            <button
              onClick={() => router.push(`/war-room/${sessionId}`)}
              className="flex items-center gap-1 text-xs text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 transition-colors"
            >
              <ArrowLeft className="size-3.5" />
              War Room
            </button>
            <span className="text-slate-300 dark:text-slate-600">|</span>
            <h1 className="text-2xl font-bold tracking-tight">
              Choose Your Strategy
            </h1>
          </div>
          <div className="flex items-center gap-2">
            {generateResult && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShareDialogOpen(true)}
                className="border-slate-300 dark:border-slate-600 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-slate-900 dark:hover:text-white hover:border-slate-400 dark:hover:border-slate-500"
              >
                <Share2 className="size-3.5" />
                Share
              </Button>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={() => router.push(`/proposals/${sessionId}/analytics`)}
              className="border-slate-300 dark:border-slate-600 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-slate-900 dark:hover:text-white hover:border-slate-400 dark:hover:border-slate-500"
            >
              <BarChart3 className="size-3.5" />
              Analytics
            </Button>
            <Badge
              variant="outline"
              className="border-slate-300 dark:border-slate-600 text-slate-500 dark:text-slate-400"
            >
              Session {sessionId.slice(0, 8)}...
            </Badge>
          </div>
        </motion.div>

        {/* Strategy cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {STRATEGY_ORDER.map((key, idx) => {
            const s = strategies[key];
            if (!s) return null;
            const meta = STRATEGY_META[key];
            const Icon = meta.icon;
            const isSelected = selected === key;
            const isBalanced = key === "balanced";

            return (
              <motion.div
                key={key}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.12 }}
              >
                <Card
                  onClick={() => setSelected(key)}
                  className={`relative cursor-pointer border-t-2 ${meta.borderColor} bg-white dark:bg-[#1e293b] border-slate-200 dark:border-slate-700 transition-all duration-300
                    ${isSelected ? `ring-2 ring-slate-900/10 dark:ring-white/20 ${meta.glowColor}` : "hover:border-slate-300 dark:hover:border-slate-600"}
                    ${isBalanced && !isSelected ? "scale-[1.02]" : ""}
                    ${isSelected ? "scale-[1.03]" : ""}
                  `}
                >
                  {/* Recommended badge */}
                  {isBalanced && (
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                      <Badge className="bg-emerald-600 text-white border-0 text-[10px] px-2.5 py-0.5">
                        Recommended
                      </Badge>
                    </div>
                  )}

                  {/* Selected checkmark */}
                  <AnimatePresence>
                    {isSelected && (
                      <motion.div
                        initial={{ opacity: 0, scale: 0.5 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.5 }}
                        className="absolute top-3 right-3"
                      >
                        <CheckCircle2 className="size-5 text-emerald-600 dark:text-emerald-400" />
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <CardContent className="flex flex-col gap-4 p-5 pt-6">
                    {/* Icon + name */}
                    <div className="flex items-center gap-3">
                      <div className={`rounded-lg p-2.5 ${meta.iconBg}`}>
                        <Icon className={`size-5 ${meta.iconColor}`} />
                      </div>
                      <div>
                        <h3 className="font-semibold text-slate-800 dark:text-slate-100">
                          {s.name}
                        </h3>
                        <Badge
                          variant="outline"
                          className={`mt-1 text-[10px] px-1.5 py-0 border ${meta.riskBadge}`}
                        >
                          {meta.riskText}
                        </Badge>
                      </div>
                    </div>

                    {/* Description */}
                    <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                      {s.description}
                    </p>

                    {/* Stats */}
                    <div className="grid grid-cols-2 gap-3 pt-1">
                      <StatItem
                        icon={DollarSign}
                        label="Cost"
                        value={formatCost(s.total_cost)}
                      />
                      <StatItem
                        icon={Clock}
                        label="Timeline"
                        value={`${s.timeline_weeks ?? '?'} wks`}
                      />
                      <StatItem
                        icon={Layers}
                        label="Features"
                        value={`${s.features_included?.length || 0}`}
                      />
                    </div>

                    {/* Team Composition */}
                    {s.team_composition && (
                      <div className="pt-3 border-t border-slate-600/50 mt-2">
                        <p className="text-[10px] text-slate-500 uppercase tracking-wide mb-2 flex items-center gap-1.5">
                          <Users className="size-3" />
                          Team Composition
                        </p>
                        <div className="grid grid-cols-4 gap-2">
                          <TeamBadge label="FE" value={s.team_composition.frontend} color="text-blue-400" />
                          <TeamBadge label="BE" value={s.team_composition.backend} color="text-emerald-400" />
                          <TeamBadge label="QA" value={s.team_composition.qa} color="text-amber-400" />
                          <TeamBadge label="PM" value={s.team_composition.pm} color="text-purple-400" />
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </div>

        {/* Confidence scores */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
        >
          <Card className="bg-white dark:bg-[#1e293b] border-slate-200 dark:border-slate-700">
            <CardContent className="p-5">
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-4">
                Confidence Scores
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-5 gap-4">
                {(
                  [
                    ["Requirements", confidence.requirements],
                    ["Tech Stack", confidence.tech_stack],
                    ["Estimates", confidence.estimates],
                    ["Timeline", confidence.timeline],
                    ["Overall", confidence.overall],
                  ] as [string, number][]
                ).map(([label, val]) => (
                  <div key={label} className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-slate-500 dark:text-slate-400">{label}</span>
                      <span className="text-xs font-mono text-slate-600 dark:text-slate-300">
                        {scorePercent(val)}%
                      </span>
                    </div>
                    <Progress
                      value={scorePercent(val)}
                      className={`h-2 bg-slate-200 dark:bg-slate-700 ${scoreColorClass(val)}`}
                    />
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Generate button */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="flex flex-col items-center gap-3 pb-10"
        >
          <Button
            onClick={handleGenerate}
            disabled={pageState === "generating"}
            className="bg-emerald-600 hover:bg-emerald-500 text-white font-semibold px-8 py-6 text-base rounded-xl transition-colors"
            size="lg"
          >
            {pageState === "generating" ? (
              <>
                <Loader2 className="size-5 animate-spin" />
                Generating Living Proposal...
              </>
            ) : (
              <>
                Generate Living Proposal
                <ArrowRight className="size-5" />
              </>
            )}
          </Button>
          {error && (
            <div className="flex items-center gap-2 text-red-500 dark:text-red-400 text-sm">
              <AlertCircle className="size-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}
        </motion.div>

        {/* Share Dialog */}
        {generateResult && (
          <ShareDialog
            open={shareDialogOpen}
            onOpenChange={setShareDialogOpen}
            proposalUrl={generateResult.url}
            projectName={strategies[selected]?.name || "Project"}
          />
        )}
      </div>
    </div>
  );
}

// ─── Sub-components ─────────────────────────────────────

function GridBg() {
  return (
    <div
      className="pointer-events-none absolute inset-0 opacity-0 dark:opacity-[0.04]"
      style={{
        backgroundImage:
          "linear-gradient(rgba(255,255,255,.3) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.3) 1px, transparent 1px)",
        backgroundSize: "60px 60px",
      }}
    />
  );
}

function StatItem({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof DollarSign;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center gap-2">
      <Icon className="size-3.5 text-slate-400 dark:text-slate-500" />
      <div>
        <p className="text-[10px] text-slate-400 dark:text-slate-500 uppercase tracking-wide">
          {label}
        </p>
        <p className="text-sm font-medium text-slate-700 dark:text-slate-200">{value}</p>
      </div>
    </div>
  );
}

function TeamBadge({
  label,
  value,
  color,
}: {
  label: string;
  value: number;
  color: string;
}) {
  return (
    <div className="text-center">
      <p className={`text-sm font-semibold ${color}`}>
        {value % 1 === 0 ? value : value.toFixed(1)}
      </p>
      <p className="text-[9px] text-slate-500 uppercase tracking-wide">
        {label}
      </p>
    </div>
  );
}
