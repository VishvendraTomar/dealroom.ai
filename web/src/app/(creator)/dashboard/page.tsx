"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "motion/react";
import {
  Search,
  Eye,
  ToggleRight,
  MessageSquare,
  ArrowUpDown,
  ArrowRight,
  BarChart3,
  Briefcase,
  ExternalLink,
  Play,
  Layers,
  Clock,
  Trash2,
  Plus,
  Loader2,
  Copy,
  Check,
  Link2,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { apiFetch } from "@/lib/api";
import { ShareDialog } from "@/components/ShareDialog";
import { NewDealDialog } from "@/components/NewDealDialog";

// ─── Types ────────────────────────────────────────────────

interface ProposalEngagement {
  views: number;
  toggles: number;
  questions: number;
}

interface StrategySummary {
  total_cost: number | null;
  timeline_weeks: number | null;
}

interface ProposalSummary {
  id: string;
  slug: string;
  client_name: string;
  project_name: string;
  rfp_filename: string;
  status: string;
  deal_stage: string | null;
  source_count: number;
  feature_count: number;
  selected_strategy: string | null;
  total_cost: number | null;
  timeline_weeks: number | null;
  strategies_summary: Record<string, StrategySummary> | null;
  agent_progress: { completed: string[]; active: string | null } | null;
  created_at: string | null;
  shared_at: string | null;
  engagement: ProposalEngagement;
}

// ─── Status config ────────────────────────────────────────

type DealStage = "gathering" | "analyzing" | "ready" | "shared";

const STATUS_FILTERS = ["all", "gathering", "analyzing", "ready", "shared"] as const;
type StatusFilter = (typeof STATUS_FILTERS)[number];

const STATUS_LABELS: Record<string, string> = {
  all: "All",
  gathering: "Gathering",
  analyzing: "Analyzing",
  ready: "Ready",
  shared: "Shared",
};

const STAGE_BADGE: Record<DealStage, string> = {
  gathering: "bg-slate-500/15 text-slate-400 border-slate-500/30",
  analyzing: "bg-amber-500/15 text-amber-400 border-amber-500/30 animate-pulse",
  ready: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
  shared: "bg-blue-500/15 text-blue-400 border-blue-500/30",
};

const STAGE_BORDER: Record<DealStage, string> = {
  gathering: "border-l-slate-400 dark:border-l-slate-500",
  analyzing: "border-l-amber-500",
  ready: "border-l-emerald-500",
  shared: "border-l-blue-500",
};

const STAGE_LABELS: Record<DealStage, string> = {
  gathering: "Gathering",
  analyzing: "Analyzing",
  ready: "Ready",
  shared: "Shared",
};

const FEATURES = [
  {
    emoji: "\u{1F52C}",
    title: "AI War Room",
    desc: "Watch 3 AI agents analyze your RFP live",
  },
  {
    emoji: "\u{1F4F1}",
    title: "Live Prototype",
    desc: "Auto-generated clickable screens from your RFP",
  },
  {
    emoji: "\u{1F4C8}",
    title: "Client Analytics",
    desc: "See which features your client cares about",
  },
];

// ─── Helpers ──────────────────────────────────────────────

function timeAgo(dateStr: string | null): string {
  if (!dateStr) return "";
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

function formatDate(dateStr: string | null): string {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatCost(cost: number | null): string {
  if (cost == null) return "--";
  if (cost >= 1000) {
    const k = cost / 1000;
    return k % 1 === 0 ? `$${k.toFixed(0)}K` : `$${k.toFixed(1)}K`;
  }
  return `$${cost}`;
}

/**
 * Derive stage from actual deal data, not from a potentially stale DB field.
 * Priority: shared_at → strategies exist → sources exist → gathering
 */
function resolveStage(p: ProposalSummary): DealStage {
  // 1. If shared_at is set, it's shared
  if (p.shared_at) return "shared";

  // 2. If strategies exist with costs, the estimator has finished → ready
  const strats = p.strategies_summary;
  if (strats && Object.keys(strats).length > 0) return "ready";

  // 3. If the deal_stage or legacy status says analyzing/analyzed, trust it
  if (
    p.deal_stage === "analyzing" ||
    p.status === "analyzing" ||
    p.status === "analyzed"
  )
    return "analyzing";

  // 4. If deal_stage says ready (e.g. strategies exist but summary wasn't populated), trust it
  if (p.deal_stage === "ready" || p.status === "ready") return "ready";

  // 5. If deal_stage says shared (fallback for missing shared_at)
  if (p.deal_stage === "shared" || p.status === "shared") return "shared";

  // 6. Default: gathering
  return "gathering";
}

// ─── Skeleton card ────────────────────────────────────────

function SkeletonCard() {
  return (
    <Card className="flex flex-col p-4 bg-white dark:bg-[#1e293b] border-slate-200 dark:border-slate-700/60">
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 space-y-2">
          <div className="h-4 w-36 rounded bg-slate-200 dark:bg-slate-700 animate-pulse" />
          <div className="h-3 w-48 rounded bg-slate-100 dark:bg-slate-800 animate-pulse" />
        </div>
        <div className="h-5 w-14 rounded-full bg-slate-200 dark:bg-slate-700 animate-pulse" />
      </div>
      <div className="mt-4 flex gap-3">
        <div className="h-3 w-16 rounded bg-slate-100 dark:bg-slate-800 animate-pulse" />
        <div className="h-3 w-12 rounded bg-slate-100 dark:bg-slate-800 animate-pulse" />
        <div className="h-3 w-14 rounded bg-slate-100 dark:bg-slate-800 animate-pulse" />
      </div>
      <div className="mt-auto pt-4">
        <div className="h-8 w-28 rounded bg-slate-200 dark:bg-slate-700 animate-pulse" />
      </div>
    </Card>
  );
}

// ─── Strategy Comparison Row ─────────────────────────────

function StrategyRow({
  strategies,
  selected,
}: {
  strategies: Record<string, StrategySummary>;
  selected: string | null;
}) {
  const keys = ["conservative", "balanced", "aggressive"] as const;
  const labels = {
    conservative: "Conservative",
    balanced: "Balanced",
    aggressive: "Aggressive",
  };

  return (
    <div className="mt-3 grid grid-cols-3 gap-1.5 text-center">
      {keys.map((key) => {
        const s = strategies[key];
        if (!s) return <div key={key} />;
        const isSelected = selected === key;
        return (
          <div
            key={key}
            className={`rounded-md px-1 py-1.5 ${
              isSelected
                ? "bg-emerald-50 dark:bg-emerald-500/10 ring-1 ring-emerald-300 dark:ring-emerald-500/30"
                : ""
            }`}
          >
            <div className="text-[10px] text-slate-400 dark:text-slate-500">
              {labels[key]}
            </div>
            <div className="flex items-center justify-center gap-1 mt-0.5">
              <span
                className={`text-xs font-semibold ${
                  isSelected
                    ? "text-emerald-700 dark:text-emerald-300"
                    : "text-slate-700 dark:text-slate-200"
                }`}
              >
                {formatCost(s.total_cost)}
              </span>
              {s.timeline_weeks != null && (
                <span className="text-[10px] text-slate-400 dark:text-slate-500">
                  · {s.timeline_weeks}w
                </span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ─── Copy Link Button ────────────────────────────────────

function CopyLinkButton({ slug }: { slug: string }) {
  const [copied, setCopied] = useState(false);

  function handleCopy() {
    const url = `${window.location.origin}/p/${slug}`;
    navigator.clipboard.writeText(url).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  return (
    <Button
      size="sm"
      variant="outline"
      className="border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-slate-800 dark:hover:text-white"
      onClick={handleCopy}
    >
      {copied ? (
        <>
          <Check className="size-3.5 mr-1" /> Copied
        </>
      ) : (
        <>
          <Copy className="size-3.5 mr-1" /> Copy Link
        </>
      )}
    </Button>
  );
}

// ─── Component ────────────────────────────────────────────

export default function DashboardPage() {
  const router = useRouter();
  const [proposals, setProposals] = useState<ProposalSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [search, setSearch] = useState("");
  const [sortNewest, setSortNewest] = useState(true);

  // Share dialog state
  const [shareOpen, setShareOpen] = useState(false);
  const [shareTarget, setShareTarget] = useState<ProposalSummary | null>(null);

  // New Deal dialog state
  const [newDealOpen, setNewDealOpen] = useState(false);

  // ── Fetch proposals ─────────────────────────────────────
  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (search.trim()) params.set("search", search.trim());
        params.set("sort", sortNewest ? "newest" : "oldest");

        const data = await apiFetch<{ proposals: ProposalSummary[] }>(
          `/api/proposals?${params}`,
        );
        if (!cancelled) {
          let filtered = data.proposals;
          if (statusFilter !== "all") {
            filtered = filtered.filter(
              (p) => resolveStage(p) === statusFilter,
            );
          }
          setProposals(filtered);
        }
      } catch {
        if (!cancelled) setProposals([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [statusFilter, search, sortNewest]);

  // ── Actions ─────────────────────────────────────────────

  function openShare(p: ProposalSummary) {
    setShareTarget(p);
    setShareOpen(true);
  }

  async function handleDelete(p: ProposalSummary) {
    if (!confirm(`Delete "${p.client_name}"? This cannot be undone.`)) return;
    try {
      await apiFetch(`/api/proposals/${p.id}`, { method: "DELETE" });
      setProposals((prev) => prev.filter((x) => x.id !== p.id));
    } catch {
      // silent
    }
  }

  // ── CTA per stage ─────────────────────────────────────

  function getQuickActions(p: ProposalSummary) {
    const stage = resolveStage(p);

    switch (stage) {
      case "gathering":
        return (
          <Button
            size="sm"
            variant="outline"
            className="border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-slate-800 dark:hover:text-white"
            onClick={() => router.push(`/deals/${p.id}`)}
          >
            <Play className="size-3.5 mr-1" /> Start Analysis
            <ArrowRight className="size-3 ml-0.5" />
          </Button>
        );

      case "analyzing":
        return (
          <Button
            size="sm"
            variant="outline"
            className="border-amber-500/40 text-amber-600 dark:text-amber-400 hover:bg-amber-500/10 hover:text-amber-700 dark:hover:text-amber-300"
            onClick={() => router.push(`/war-room/${p.id}`)}
          >
            <Layers className="size-3.5 mr-1" /> War Room
          </Button>
        );

      case "ready":
        return (
          <Button
            size="sm"
            className="bg-emerald-600 text-white hover:bg-emerald-500"
            onClick={() => {
              if (p.slug) {
                window.open(`/p/${p.slug}`, "_blank");
              } else {
                router.push(`/strategies/${p.id}`);
              }
            }}
          >
            View Proposal <ArrowRight className="size-3.5 ml-1" />
          </Button>
        );

      case "shared":
        return (
          <div className="flex items-center gap-2 w-full">
            <Button
              size="sm"
              variant="outline"
              className="flex-1 border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-slate-800 dark:hover:text-white"
              onClick={() => window.open(`/p/${p.slug}`, "_blank")}
            >
              <ExternalLink className="size-3.5 mr-1" /> View Proposal
            </Button>
            <CopyLinkButton slug={p.slug} />
          </div>
        );

      default:
        return (
          <Button
            size="sm"
            variant="outline"
            className="border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-slate-800 dark:hover:text-white"
            onClick={() => router.push(`/deals/${p.id}`)}
          >
            <Play className="size-3.5 mr-1" /> Continue
          </Button>
        );
    }
  }

  // ── Card subtitle (line 2 under client name) ──────────

  function renderSubtitle(p: ProposalSummary, stage: DealStage) {
    switch (stage) {
      case "gathering":
        if (p.source_count > 0) {
          return `${p.source_count} source${p.source_count !== 1 ? "s" : ""} uploaded`;
        }
        return p.project_name || "No sources yet";

      case "analyzing":
        return (
          <>
            {p.source_count > 0 && (
              <>{p.source_count} source{p.source_count !== 1 ? "s" : ""} · </>
            )}
            Generating proposal...
          </>
        );

      case "ready":
        return (
          <>
            {p.source_count > 0 && (
              <>{p.source_count} source{p.source_count !== 1 ? "s" : ""}</>
            )}
            {p.feature_count > 0 && (
              <>
                {p.source_count > 0 ? " · " : ""}
                {p.feature_count} feature{p.feature_count !== 1 ? "s" : ""}
              </>
            )}
            {p.source_count === 0 && p.feature_count === 0 && (
              <>{p.project_name || "Proposal ready"}</>
            )}
          </>
        );

      case "shared": {
        // "Balanced · $51K · 9.2w"
        const parts: string[] = [];
        if (p.selected_strategy) {
          parts.push(
            p.selected_strategy.charAt(0).toUpperCase() +
              p.selected_strategy.slice(1),
          );
        }
        if (p.total_cost != null) parts.push(formatCost(p.total_cost));
        if (p.timeline_weeks != null) parts.push(`${p.timeline_weeks}w`);
        return parts.join(" · ") || "Shared";
      }
    }
  }

  // ── Card body (middle section) ────────────────────────

  function renderCardBody(p: ProposalSummary, stage: DealStage) {
    switch (stage) {
      case "gathering":
        // Empty space — card stays compact
        return <div className="flex-1" />;

      case "analyzing":
        // Simple centered spinner
        return (
          <div className="flex-1 flex items-center justify-center py-4">
            <Loader2 className="size-6 animate-spin text-amber-500/60" />
          </div>
        );

      case "ready":
        // Strategy comparison row
        if (
          p.strategies_summary &&
          Object.keys(p.strategies_summary).length > 0
        ) {
          return (
            <StrategyRow
              strategies={p.strategies_summary}
              selected={p.selected_strategy}
            />
          );
        }
        // Fallback: show cost/timeline if no strategy breakdown
        return (
          <div className="mt-3 flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
            {p.total_cost != null && (
              <span className="font-medium text-slate-700 dark:text-slate-200">
                {formatCost(p.total_cost)}
              </span>
            )}
            {p.timeline_weeks != null && (
              <span className="flex items-center gap-0.5">
                <Clock className="size-3" /> {p.timeline_weeks}w
              </span>
            )}
          </div>
        );

      case "shared":
        return (
          <div className="mt-1.5">
            {/* Shared date */}
            <p className="text-xs text-slate-400 dark:text-slate-500">
              Shared on {formatDate(p.shared_at)}
            </p>
            {/* Engagement stats */}
            {(p.engagement.views > 0 ||
              p.engagement.toggles > 0 ||
              p.engagement.questions > 0) && (
              <div className="mt-2 flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                <span className="flex items-center gap-1">
                  <Eye className="size-3" /> {p.engagement.views}
                </span>
                <span className="flex items-center gap-1">
                  <ToggleRight className="size-3" /> {p.engagement.toggles}
                </span>
                <span className="flex items-center gap-1">
                  <MessageSquare className="size-3" /> {p.engagement.questions}
                </span>
                <Button
                  size="sm"
                  variant="ghost"
                  className="ml-auto h-6 px-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-white"
                  onClick={() => router.push(`/proposals/${p.id}/analytics`)}
                >
                  <BarChart3 className="size-3" />
                </Button>
              </div>
            )}
          </div>
        );
    }
  }

  // ── Render ──────────────────────────────────────────────

  const isFirstTime =
    !loading &&
    proposals.length === 0 &&
    statusFilter === "all" &&
    !search.trim();
  const isFilteredEmpty =
    !loading &&
    proposals.length === 0 &&
    (statusFilter !== "all" || !!search.trim());

  return (
    <div className="relative min-h-[calc(100vh-3rem)] bg-slate-50 dark:bg-[#0f172a] text-slate-900 dark:text-white transition-colors">
      {/* Subtle radial gradient */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse at top center, rgba(59,130,246,0.05) 0%, transparent 60%)",
        }}
      />

      {/* Grid background (dark mode) */}
      <div
        className="pointer-events-none absolute inset-0 opacity-0 dark:opacity-[0.04]"
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,255,255,.3) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.3) 1px, transparent 1px)",
          backgroundSize: "60px 60px",
        }}
      />

      {loading ? (
        <div className="relative z-10 mx-auto max-w-6xl px-6 py-8">
          <div className="mb-8">
            <div className="h-7 w-36 rounded bg-slate-200 dark:bg-slate-700 animate-pulse" />
            <div className="h-4 w-20 rounded bg-slate-100 dark:bg-slate-800 animate-pulse mt-2" />
          </div>
          <div
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
            style={{ gridAutoRows: "1fr" }}
          >
            {[0, 1, 2].map((i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
        </div>
      ) : isFirstTime ? (
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="relative z-10 flex flex-col items-center justify-center min-h-[calc(100vh-3rem)] px-6 pb-20"
        >
          <h1 className="text-3xl font-bold tracking-tight text-slate-800 dark:text-white">
            Welcome to DealRoom.ai
          </h1>
          <p className="mt-3 text-base text-slate-500 dark:text-slate-400 text-center max-w-md leading-relaxed">
            Gather all your deal info — RFPs, emails, screenshots — and let AI
            turn it into an interactive proposal
          </p>

          <Button
            onClick={() => setNewDealOpen(true)}
            className="mt-8 bg-emerald-600 text-white hover:bg-emerald-500 px-6 h-11 text-base gap-2"
          >
            <Briefcase className="size-4" />
            Start a New Deal
            <ArrowRight className="size-4" />
          </Button>

          <div className="flex gap-10 mt-12">
            {FEATURES.map((f) => (
              <div key={f.title} className="text-center max-w-[180px]">
                <span className="text-2xl">{f.emoji}</span>
                <p className="text-sm font-medium text-slate-700 dark:text-slate-200 mt-1.5">
                  {f.title}
                </p>
                <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5 leading-relaxed">
                  {f.desc}
                </p>
              </div>
            ))}
          </div>
        </motion.div>
      ) : (
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="relative z-10 mx-auto max-w-6xl px-6 py-8"
        >
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-2xl font-bold tracking-tight">Deals</h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {proposals.length} deal{proposals.length !== 1 ? "s" : ""}
            </p>
          </div>

          {/* Filter bar */}
          <div className="flex flex-wrap items-center gap-3 mb-6">
            <div className="flex gap-1.5">
              {STATUS_FILTERS.map((s) => (
                <button
                  key={s}
                  onClick={() => setStatusFilter(s)}
                  className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                    statusFilter === s
                      ? "bg-emerald-600 text-white"
                      : "bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-300 dark:hover:bg-slate-700"
                  }`}
                >
                  {STATUS_LABELS[s]}
                </button>
              ))}
            </div>

            <div className="flex-1" />

            <div className="relative w-56">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-slate-400" />
              <Input
                placeholder="Search deals..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-8 h-8 text-xs bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700"
              />
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() => setSortNewest((v) => !v)}
              className="border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700"
            >
              <ArrowUpDown className="size-3.5 mr-1" />
              {sortNewest ? "Newest" : "Oldest"}
            </Button>
          </div>

          {/* Card grid or filtered-empty */}
          {isFilteredEmpty ? (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex flex-col items-center justify-center py-20"
            >
              <p className="text-sm text-slate-500 dark:text-slate-400">
                No deals match the current filters
              </p>
              <Button
                variant="outline"
                size="sm"
                className="mt-4 border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700"
                onClick={() => {
                  setStatusFilter("all");
                  setSearch("");
                }}
              >
                Clear filters
              </Button>
            </motion.div>
          ) : (
            <div
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
              style={{ gridAutoRows: "1fr" }}
            >
              <AnimatePresence mode="popLayout">
                {proposals.map((p, idx) => {
                  const stage = resolveStage(p);
                  return (
                    <motion.div
                      key={p.id}
                      layout
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      transition={{ delay: idx * 0.05 }}
                      whileHover={{ scale: 1.02 }}
                      className="flex"
                    >
                      <Card
                        className={`group relative flex flex-col w-full p-4 border-l-4 ${
                          STAGE_BORDER[stage]
                        } bg-white dark:bg-[#1e293b] border-y-slate-200 border-r-slate-200 dark:border-y-slate-700/60 dark:border-r-slate-700/60 hover:shadow-lg dark:hover:shadow-slate-900/50 transition-shadow`}
                      >
                        {/* Delete button — visible on hover */}
                        <button
                          onClick={() => handleDelete(p)}
                          className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded hover:bg-red-500/10 text-slate-400 hover:text-red-500 dark:text-slate-500 dark:hover:text-red-400 z-10"
                          title="Delete deal"
                        >
                          <Trash2 className="size-3.5" />
                        </button>

                        {/* Header: Client name + subtitle + badge */}
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <h3 className="font-semibold text-sm truncate text-slate-800 dark:text-white">
                              {p.client_name}
                            </h3>
                            <p className="text-xs text-slate-400 dark:text-slate-500 truncate mt-0.5">
                              {renderSubtitle(p, stage)}
                            </p>
                          </div>
                          <Badge
                            variant="outline"
                            className={`shrink-0 text-[10px] ${STAGE_BADGE[stage]}`}
                          >
                            {stage === "shared" && (
                              <Link2 className="size-2.5 mr-0.5" />
                            )}
                            {STAGE_LABELS[stage]}
                          </Badge>
                        </div>

                        {/* Body — varies by stage */}
                        {renderCardBody(p, stage)}

                        {/* Footer: CTA + time ago */}
                        <div className="mt-auto pt-3 border-t border-slate-100 dark:border-slate-700/50">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex-1">
                              {getQuickActions(p)}
                            </div>
                            <span className="text-[10px] text-slate-400 dark:text-slate-500 whitespace-nowrap shrink-0 ml-2">
                              {timeAgo(p.created_at)}
                            </span>
                          </div>
                        </div>
                      </Card>
                    </motion.div>
                  );
                })}
              </AnimatePresence>

              {/* Add card */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: proposals.length * 0.05 }}
                className="flex"
              >
                <Card
                  className="flex flex-col items-center justify-center w-full border-2 border-dashed border-slate-300 dark:border-slate-600 hover:border-emerald-400 dark:hover:border-emerald-500 cursor-pointer bg-transparent hover:bg-emerald-50/50 dark:hover:bg-emerald-500/5 transition-all"
                  onClick={() => setNewDealOpen(true)}
                >
                  <div className="rounded-full bg-slate-100 dark:bg-slate-800 p-3">
                    <Plus className="size-6 text-slate-400 dark:text-slate-500" />
                  </div>
                  <p className="text-sm font-medium text-slate-400 dark:text-slate-500 mt-3">
                    New Deal
                  </p>
                </Card>
              </motion.div>
            </div>
          )}
        </motion.div>
      )}

      {/* Share dialog */}
      {shareTarget && (
        <ShareDialog
          open={shareOpen}
          onOpenChange={setShareOpen}
          proposalUrl={`/p/${shareTarget.slug}`}
          projectName={shareTarget.client_name}
          clientName={shareTarget.client_name}
        />
      )}

      {/* New Deal dialog */}
      <NewDealDialog open={newDealOpen} onOpenChange={setNewDealOpen} />
    </div>
  );
}
