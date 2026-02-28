"use client";

import { useEffect, useRef, useState, use } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Eye,
  Clock,
  ToggleRight,
  MessageSquare,
  Timer,
  Sparkles,
  FileText,
  Flame,
  Check,
  X,
  ArrowLeft,
  Loader2,
  ExternalLink,
  Share2,
  Wifi,
  WifiOff,
  Activity,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { ShareDialog } from "@/components/ShareDialog";
import { apiFetch } from "@/lib/api";
import { createReconnectingWS } from "@/lib/ws";

// ─── Types ──────────────────────────────────────────────

interface ModuleEngagement {
  module_name: string;
  toggle_count: number;
  views: number;
  time_seconds: number;
}

interface ToggleEvent {
  timestamp: string | null;
  feature_id: string;
  feature_name: string;
  enabled: boolean;
  cost_delta: number;
}

interface AnalyticsData {
  proposal_id: string;
  client_name: string;
  slug: string;
  total_views: number;
  total_time_seconds: number;
  total_toggles: number;
  total_questions: number;
  last_viewed: string | null;
  module_engagement: ModuleEngagement[];
  toggle_history: ToggleEvent[];
}

interface InsightsData {
  summary: string;
  key_observations: string[];
  recommendations: string[];
}

interface LiveEvent {
  id: string;
  event: string;
  timestamp: string;
  // toggle
  feature_name?: string;
  enabled?: boolean;
  cost_impact?: string;
  new_total?: string;
  // question
  message?: string;
  ai_response?: string;
  // section_view
  section?: string;
}

// ─── Mock Data ──────────────────────────────────────────

const MOCK_ANALYTICS: AnalyticsData = {
  proposal_id: "",
  client_name: "Acme Corp",
  slug: "",
  total_views: 7,
  total_time_seconds: 1380,
  total_toggles: 12,
  total_questions: 3,
  last_viewed: new Date(Date.now() - 12 * 60 * 1000).toISOString(),
  module_engagement: [
    { module_name: "Payments & Billing", toggle_count: 5, views: 4, time_seconds: 390 },
    { module_name: "Booking System", toggle_count: 3, views: 3, time_seconds: 255 },
    { module_name: "Admin Dashboard", toggle_count: 2, views: 2, time_seconds: 225 },
    { module_name: "User Management", toggle_count: 1, views: 2, time_seconds: 180 },
    { module_name: "Notifications", toggle_count: 1, views: 1, time_seconds: 120 },
    { module_name: "Search & Discovery", toggle_count: 0, views: 1, time_seconds: 90 },
  ],
  toggle_history: [
    { timestamp: new Date(Date.now() - 8 * 60000).toISOString(), feature_id: "f1", feature_name: "WhatsApp Notifications", enabled: true, cost_delta: 3400 },
    { timestamp: new Date(Date.now() - 12 * 60000).toISOString(), feature_id: "f2", feature_name: "BNPL Integration", enabled: false, cost_delta: 12600 },
    { timestamp: new Date(Date.now() - 15 * 60000).toISOString(), feature_id: "f3", feature_name: "AI Matching Engine", enabled: false, cost_delta: 8200 },
    { timestamp: new Date(Date.now() - 18 * 60000).toISOString(), feature_id: "f4", feature_name: "Multi-Currency Support", enabled: true, cost_delta: 4800 },
    { timestamp: new Date(Date.now() - 22 * 60000).toISOString(), feature_id: "f5", feature_name: "Stripe Connect", enabled: true, cost_delta: 6200 },
    { timestamp: new Date(Date.now() - 28 * 60000).toISOString(), feature_id: "f6", feature_name: "Push Notifications", enabled: false, cost_delta: 2800 },
    { timestamp: new Date(Date.now() - 33 * 60000).toISOString(), feature_id: "f7", feature_name: "Advanced Analytics", enabled: false, cost_delta: 5400 },
    { timestamp: new Date(Date.now() - 38 * 60000).toISOString(), feature_id: "f8", feature_name: "Calendar Sync", enabled: true, cost_delta: 3200 },
  ],
};

const MOCK_INSIGHTS: InsightsData = {
  summary:
    "Client is cost-conscious but values direct communication. Spent most time on Payments & Billing (6:30) — likely their #1 concern. Toggled off AI features and BNPL. Asked about Adyen integration — they may have an existing payment provider relationship.",
  key_observations: [
    "Heavy focus on Payments module (5 toggles, 6:30 time spent)",
    "Disabled AI Matching and BNPL — suggests budget constraints on advanced features",
    "Enabled WhatsApp Notifications — values direct client communication",
    "Asked about Adyen — likely has existing payment infrastructure",
  ],
  recommendations: [
    "Prepare payment migration options for the follow-up call",
    "Lead with WhatsApp as a differentiator — they clearly value it",
    "Propose a phased approach: core payments now, AI features in Phase 2",
    "Research their current payment provider before the call",
  ],
};

// ─── Helpers ────────────────────────────────────────────

function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  if (mins >= 60) {
    const hrs = Math.floor(mins / 60);
    const remainMins = mins % 60;
    return `${hrs}h ${remainMins}m`;
  }
  return secs > 0 ? `${mins}:${secs.toString().padStart(2, "0")}` : `${mins} min`;
}

function timeAgo(isoString: string): string {
  const diff = Date.now() - new Date(isoString).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

function formatTimestamp(isoString: string): string {
  const d = new Date(isoString);
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function formatCost(cost: number): string {
  if (cost >= 1000) return `$${(cost / 1000).toFixed(1)}K`;
  return `$${cost.toLocaleString()}`;
}

// ─── Component ──────────────────────────────────────────

export default function AnalyticsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: proposalId } = use(params);

  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [insights, setInsights] = useState<InsightsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [usingMock, setUsingMock] = useState(false);
  const [insightsLoading, setInsightsLoading] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);

  // Live feed state
  const [clientOnline, setClientOnline] = useState(false);
  const [liveEvents, setLiveEvents] = useState<LiveEvent[]>([]);
  const liveEventCounter = useRef(0);
  const [wsSlug, setWsSlug] = useState<string | null>(null);

  // Fetch analytics data
  useEffect(() => {
    async function load() {
      try {
        const data = await apiFetch<AnalyticsData>(
          `/api/proposals/${proposalId}/analytics`
        );
        setAnalytics(data);
        if (data.slug) setWsSlug(data.slug);

        // If no real data, fall back to mock
        if (data.total_views === 0 && data.total_toggles === 0) {
          setAnalytics({ ...MOCK_ANALYTICS, proposal_id: proposalId });
          setUsingMock(true);
        }
      } catch {
        setAnalytics({ ...MOCK_ANALYTICS, proposal_id: proposalId });
        setUsingMock(true);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [proposalId]);

  // Fetch insights (separate, may be slow due to LLM)
  useEffect(() => {
    async function loadInsights() {
      if (usingMock) {
        setInsights(MOCK_INSIGHTS);
        return;
      }
      setInsightsLoading(true);
      try {
        const data = await apiFetch<InsightsData>(
          `/api/proposals/${proposalId}/insights`
        );
        setInsights(data);
      } catch {
        setInsights(MOCK_INSIGHTS);
      } finally {
        setInsightsLoading(false);
      }
    }
    if (!loading) loadInsights();
  }, [proposalId, loading, usingMock]);

  // WebSocket connection for real-time team updates
  useEffect(() => {
    if (!wsSlug) return;
    const slug = wsSlug;

    const ws = createReconnectingWS(
      `/ws/proposal/${slug}/team`,
      (msg) => {
        const event = msg.event as string;

        if (event === "client_connected" || event === "client_heartbeat") {
          setClientOnline(true);
        } else if (event === "client_disconnected") {
          setClientOnline(false);
        } else if (event === "client_status") {
          setClientOnline(!!(msg as Record<string, unknown>).online);
        } else if (event === "toggle" || event === "question" || event === "section_view") {
          const id = `live-${++liveEventCounter.current}`;
          const liveEvt: LiveEvent = {
            id,
            event,
            timestamp: (msg.timestamp as string) || new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
            feature_name: msg.feature_name as string | undefined,
            enabled: msg.enabled as boolean | undefined,
            cost_impact: msg.cost_impact as string | undefined,
            new_total: msg.new_total as string | undefined,
            message: msg.message as string | undefined,
            ai_response: msg.ai_response as string | undefined,
            section: msg.section as string | undefined,
          };
          setLiveEvents((prev) => [liveEvt, ...prev].slice(0, 50));

          // Optimistically update stats
          if (event === "toggle") {
            setAnalytics((prev) => prev ? { ...prev, total_toggles: prev.total_toggles + 1 } : prev);
          } else if (event === "question") {
            setAnalytics((prev) => prev ? { ...prev, total_questions: prev.total_questions + 1 } : prev);
          }
        }
      },
    );

    return () => {
      ws.close();
    };
  }, [wsSlug]);

  if (loading) {
    return (
      <div className="relative min-h-screen bg-slate-50 dark:bg-[#0f172a] text-slate-900 dark:text-white overflow-hidden transition-colors">
        <GridBg />
        <div className="relative z-10 flex min-h-screen items-center justify-center">
          <Loader2 className="size-8 animate-spin text-slate-400 dark:text-slate-400" />
        </div>
      </div>
    );
  }

  const data = analytics!;
  const modules = data.module_engagement ?? [];
  const toggles = data.toggle_history ?? [];
  const maxTime = Math.max(...modules.map((m) => m.time_seconds), 1);

  return (
    <div className="relative min-h-screen bg-slate-50 dark:bg-[#0f172a] text-slate-900 dark:text-white overflow-hidden transition-colors">
      <GridBg />

      <div className="relative z-10 mx-auto flex max-w-7xl flex-col gap-6 p-6 pt-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-between"
        >
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => window.history.back()}
              className="text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <ArrowLeft className="size-4" />
            </Button>
            <div>
              <h1 className="text-xl font-bold tracking-tight">
                Client Analytics
              </h1>
              <p className="text-sm text-slate-400 dark:text-slate-400">
                {data.client_name} — Proposal Engagement
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {/* Client online status */}
            <Badge
              variant="outline"
              className={clientOnline
                ? "border-emerald-300 dark:border-emerald-500/30 bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                : "border-slate-300 dark:border-slate-600 text-slate-400 dark:text-slate-500"
              }
            >
              {clientOnline ? (
                <>
                  <Wifi className="size-3 mr-1" />
                  <span className="relative flex size-1.5 mr-1">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                    <span className="relative inline-flex rounded-full size-1.5 bg-emerald-500" />
                  </span>
                  Client viewing
                </>
              ) : (
                <>
                  <WifiOff className="size-3 mr-1" />
                  Client offline
                </>
              )}
            </Badge>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShareOpen(true)}
              className="border-slate-300 dark:border-slate-600 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-slate-900 dark:hover:text-white hover:border-slate-400 dark:hover:border-slate-500"
            >
              <Share2 className="size-3.5" />
              Share
            </Button>
            {usingMock && (
              <Badge className="bg-amber-100 dark:bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-300 dark:border-amber-500/20">
                Demo Data
              </Badge>
            )}
            <Badge variant="outline" className="border-slate-300 dark:border-slate-600 text-slate-500 dark:text-slate-400">
              ID {proposalId.slice(0, 8)}...
            </Badge>
          </div>
        </motion.div>

        {/* ── Stats Row ─────────────────────────────────── */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          {([
            { icon: Eye, label: "Total Views", value: String(data.total_views ?? 0), color: "text-blue-600 dark:text-blue-400", bg: "bg-blue-100 dark:bg-blue-500/10" },
            { icon: Clock, label: "Total Time", value: formatTime(data.total_time_seconds ?? 0), color: "text-emerald-600 dark:text-emerald-400", bg: "bg-emerald-100 dark:bg-emerald-500/10" },
            { icon: ToggleRight, label: "Toggles Made", value: String(data.total_toggles ?? 0), color: "text-purple-600 dark:text-purple-400", bg: "bg-purple-100 dark:bg-purple-500/10" },
            { icon: MessageSquare, label: "Questions Asked", value: String(data.total_questions ?? 0), color: "text-amber-600 dark:text-amber-400", bg: "bg-amber-100 dark:bg-amber-500/10" },
            { icon: Timer, label: "Last Viewed", value: data.last_viewed ? timeAgo(data.last_viewed) : "Never", color: "text-rose-600 dark:text-rose-400", bg: "bg-rose-100 dark:bg-rose-500/10" },
          ] as const).map((stat, idx) => {
            const Icon = stat.icon;
            return (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.05 }}
              >
                <Card className="bg-white dark:bg-[#1e293b] border-slate-200 dark:border-slate-700">
                  <CardContent className="flex items-center gap-3 py-3 px-4">
                    <div className={`rounded-lg p-2 ${stat.bg}`}>
                      <Icon className={`size-4 ${stat.color}`} />
                    </div>
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-slate-400 dark:text-slate-500">
                        {stat.label}
                      </p>
                      <p className="text-lg font-bold text-slate-800 dark:text-slate-100">
                        {stat.value}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </div>

        {/* ── Live Feed ─────────────────────────────────── */}
        <AnimatePresence>
          {liveEvents.length > 0 && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
            >
              <Card className="bg-white dark:bg-[#1e293b] border-slate-200 dark:border-slate-700 border-l-2 border-l-emerald-500">
                <CardContent className="p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <Activity className="size-4 text-emerald-500" />
                    <h2 className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                      Live Activity
                    </h2>
                    <span className="relative flex size-2">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                      <span className="relative inline-flex rounded-full size-2 bg-emerald-500" />
                    </span>
                  </div>
                  <div className="flex flex-col gap-1.5 max-h-40 overflow-y-auto">
                    {liveEvents.slice(0, 10).map((evt) => (
                      <motion.div
                        key={evt.id}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        className="flex items-center gap-3 text-sm rounded-md bg-slate-50 dark:bg-slate-800/40 px-3 py-2"
                      >
                        <span className="shrink-0 text-xs font-mono text-slate-400 dark:text-slate-500 w-12">
                          {evt.timestamp}
                        </span>
                        {evt.event === "toggle" && (
                          <>
                            {evt.enabled ? (
                              <div className="shrink-0 flex items-center justify-center size-5 rounded-full bg-emerald-100 dark:bg-emerald-500/15">
                                <Check className="size-3 text-emerald-600 dark:text-emerald-400" />
                              </div>
                            ) : (
                              <div className="shrink-0 flex items-center justify-center size-5 rounded-full bg-red-100 dark:bg-red-500/15">
                                <X className="size-3 text-red-600 dark:text-red-400" />
                              </div>
                            )}
                            <span className="text-xs text-slate-600 dark:text-slate-300">
                              Toggled <strong>{evt.feature_name}</strong> {evt.enabled ? "ON" : "OFF"}
                            </span>
                            <span className={`ml-auto text-xs font-mono ${evt.enabled ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400"}`}>
                              {evt.cost_impact}
                            </span>
                          </>
                        )}
                        {evt.event === "question" && (
                          <>
                            <div className="shrink-0 flex items-center justify-center size-5 rounded-full bg-amber-100 dark:bg-amber-500/15">
                              <MessageSquare className="size-3 text-amber-600 dark:text-amber-400" />
                            </div>
                            <span className="text-xs text-slate-600 dark:text-slate-300 truncate">
                              Asked: &ldquo;{evt.message?.slice(0, 60)}{(evt.message?.length ?? 0) > 60 ? "..." : ""}&rdquo;
                            </span>
                          </>
                        )}
                        {evt.event === "section_view" && (
                          <>
                            <div className="shrink-0 flex items-center justify-center size-5 rounded-full bg-blue-100 dark:bg-blue-500/15">
                              <Eye className="size-3 text-blue-600 dark:text-blue-400" />
                            </div>
                            <span className="text-xs text-slate-600 dark:text-slate-300">
                              Viewing <strong>{evt.section}</strong>
                            </span>
                          </>
                        )}
                      </motion.div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── Middle Row: Heatmap + Toggle History ──────── */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* LEFT: Engagement Heatmap */}
          <motion.div
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
          >
            <Card className="bg-white dark:bg-[#1e293b] border-slate-200 dark:border-slate-700 h-full">
              <CardContent className="flex flex-col gap-4 p-5">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                    Engagement by Module
                  </h2>
                  <Badge variant="outline" className="border-slate-300 dark:border-slate-600 text-slate-400 dark:text-slate-500 text-[10px]">
                    Sorted by time
                  </Badge>
                </div>

                {/* Table header */}
                <div className="grid grid-cols-[1fr_80px_70px_60px] gap-2 text-[10px] uppercase tracking-wider text-slate-400 dark:text-slate-500 px-1">
                  <span>Module</span>
                  <span className="text-right">Time</span>
                  <span className="text-right">Toggles</span>
                  <span className="text-right">Views</span>
                </div>

                {/* Rows */}
                <div className="flex flex-col gap-2">
                  {modules.map((mod, idx) => {
                    const isTop = idx === 0;
                    const barWidth = Math.max((mod.time_seconds / maxTime) * 100, 8);
                    const intensity = mod.time_seconds / maxTime;
                    return (
                      <motion.div
                        key={mod.module_name}
                        initial={{ opacity: 0, x: -5 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.3 + idx * 0.05 }}
                        className={`relative grid grid-cols-[1fr_80px_70px_60px] items-center gap-2 rounded-md px-3 py-2.5 ${
                          isTop ? "bg-amber-500/5 border border-amber-300 dark:border-amber-500/20" : "bg-slate-100 dark:bg-slate-800/40"
                        }`}
                      >
                        {/* Time bar background */}
                        <div
                          className="absolute inset-y-0 left-0 rounded-md"
                          style={{
                            width: `${barWidth}%`,
                            backgroundColor: isTop
                              ? `rgba(245, 158, 11, ${0.06 + intensity * 0.08})`
                              : `rgba(59, 130, 246, ${0.03 + intensity * 0.06})`,
                          }}
                        />

                        <span className="relative z-10 text-sm font-medium text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                          {mod.module_name}
                          {isTop && <Flame className="size-3.5 text-amber-600 dark:text-amber-400" />}
                        </span>
                        <span className="relative z-10 text-right text-sm font-mono text-slate-600 dark:text-slate-300">
                          {formatTime(mod.time_seconds)}
                        </span>
                        <span className="relative z-10 text-right text-sm font-mono text-slate-500 dark:text-slate-400">
                          {mod.toggle_count}
                        </span>
                        <span className="relative z-10 text-right text-sm font-mono text-slate-500 dark:text-slate-400">
                          {mod.views}
                        </span>
                      </motion.div>
                    );
                  })}

                  {modules.length === 0 && (
                    <p className="text-center text-sm text-slate-400 dark:text-slate-500 py-6">
                      No engagement data yet
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* RIGHT: Toggle History */}
          <motion.div
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.25 }}
          >
            <Card className="bg-white dark:bg-[#1e293b] border-slate-200 dark:border-slate-700 h-full">
              <CardContent className="flex flex-col gap-4 p-5">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                    Toggle History
                  </h2>
                  <Badge variant="outline" className="border-slate-300 dark:border-slate-600 text-slate-400 dark:text-slate-500 text-[10px]">
                    {toggles.length} events
                  </Badge>
                </div>

                <ScrollArea className="h-[320px]">
                  <div className="flex flex-col gap-1.5 pr-3">
                    {toggles.map((evt, idx) => (
                      <motion.div
                        key={`${evt.feature_id}-${idx}`}
                        initial={{ opacity: 0, x: 5 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.3 + idx * 0.03 }}
                        className="flex items-center gap-3 rounded-md bg-slate-100 dark:bg-slate-800/40 px-3 py-2.5"
                      >
                        {/* Time */}
                        <span className="shrink-0 w-12 text-xs font-mono text-slate-400 dark:text-slate-500">
                          {evt.timestamp ? formatTimestamp(evt.timestamp) : "--:--"}
                        </span>

                        {/* ON/OFF indicator */}
                        {evt.enabled ? (
                          <div className="shrink-0 flex items-center justify-center size-5 rounded-full bg-emerald-100 dark:bg-emerald-500/15">
                            <Check className="size-3 text-emerald-600 dark:text-emerald-400" />
                          </div>
                        ) : (
                          <div className="shrink-0 flex items-center justify-center size-5 rounded-full bg-red-100 dark:bg-red-500/15">
                            <X className="size-3 text-red-600 dark:text-red-400" />
                          </div>
                        )}

                        {/* Feature + action */}
                        <div className="flex-1 min-w-0">
                          <span className={`text-xs font-medium ${evt.enabled ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400"}`}>
                            {evt.enabled ? "ON" : "OFF"}
                          </span>
                          <span className="text-xs text-slate-600 dark:text-slate-300 ml-1.5 truncate">
                            {evt.feature_name}
                          </span>
                        </div>

                        {/* Cost impact */}
                        <span className={`shrink-0 text-xs font-mono ${evt.enabled ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400"}`}>
                          {evt.enabled ? "+" : "-"}{formatCost(evt.cost_delta)}
                        </span>
                      </motion.div>
                    ))}

                    {toggles.length === 0 && (
                      <p className="text-center text-sm text-slate-400 dark:text-slate-500 py-6">
                        No toggles recorded yet
                      </p>
                    )}
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>
          </motion.div>
        </div>

        {/* ── AI Insight Card ──────────────────────────── */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35 }}
        >
          <Card className="bg-white dark:bg-[#1e293b] border-slate-200 dark:border-slate-700 border-t-2 border-t-violet-500">
            <CardContent className="p-6">
              <div className="flex items-center gap-2 mb-4">
                <div className="rounded-lg p-2 bg-violet-100 dark:bg-violet-500/10">
                  <Sparkles className="size-4 text-violet-600 dark:text-violet-400" />
                </div>
                <h2 className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                  AI Sales Insight
                </h2>
                {insightsLoading && (
                  <Loader2 className="size-3.5 animate-spin text-slate-500 dark:text-slate-400 ml-2" />
                )}
              </div>

              {insights ? (
                <div className="flex flex-col gap-4">
                  {/* Summary */}
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {insights.summary}
                  </p>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Key Observations */}
                    <div className="rounded-lg bg-slate-100 dark:bg-slate-800/50 p-4">
                      <p className="text-[10px] uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-2">
                        Key Observations
                      </p>
                      <ul className="flex flex-col gap-1.5">
                        {(insights.key_observations ?? []).map((obs, i) => (
                          <li key={i} className="flex items-start gap-2 text-xs text-slate-500 dark:text-slate-400">
                            <span className="shrink-0 mt-0.5 size-1.5 rounded-full bg-violet-400" />
                            {obs}
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* Recommendations */}
                    <div className="rounded-lg bg-slate-100 dark:bg-slate-800/50 p-4">
                      <p className="text-[10px] uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-2">
                        Recommendations
                      </p>
                      <ul className="flex flex-col gap-1.5">
                        {(insights.recommendations ?? []).map((rec, i) => (
                          <li key={i} className="flex items-start gap-2 text-xs text-slate-500 dark:text-slate-400">
                            <span className="shrink-0 mt-0.5 size-1.5 rounded-full bg-emerald-400" />
                            {rec}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-2 text-sm text-slate-400 dark:text-slate-500">
                  <Loader2 className="size-4 animate-spin" />
                  Generating insights...
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* ── Action Buttons ───────────────────────────── */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="flex flex-wrap gap-3 pb-10"
        >
          <Button
            variant="outline"
            className="border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-slate-900 dark:hover:text-white hover:border-slate-400 dark:hover:border-slate-500"
            onClick={() => window.location.href = `/war-room/${proposalId}`}
          >
            <ArrowLeft className="size-4" />
            Back to War Room
          </Button>
          <Button
            variant="outline"
            className="border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-slate-900 dark:hover:text-white hover:border-slate-400 dark:hover:border-slate-500"
            onClick={() => {
              const slug = analytics?.slug || "demo";
              window.open(`/p/${slug}`, "_blank");
            }}
          >
            <ExternalLink className="size-4" />
            Open Client Link
          </Button>
          <Button
            variant="outline"
            className="border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-slate-900 dark:hover:text-white hover:border-slate-400 dark:hover:border-slate-500"
            disabled
          >
            <FileText className="size-4" />
            Export PDF
          </Button>
          <Button
            variant="outline"
            className="border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-slate-900 dark:hover:text-white hover:border-slate-400 dark:hover:border-slate-500"
            onClick={() => setShareOpen(true)}
          >
            <Share2 className="size-4" />
            Share
          </Button>
        </motion.div>

        {/* Share Dialog */}
        <ShareDialog
          open={shareOpen}
          onOpenChange={setShareOpen}
          proposalUrl={`/p/${data.slug || "demo"}`}
          projectName={data.client_name}
          clientName={data.client_name}
        />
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
