"use client";

import { use, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence, useMotionValue, animate } from "motion/react";
import {
  Lock,
  Package,
  DollarSign,
  Clock,
  Users,
  Code2,
  MessageSquare,
  Send,
  Loader2,
  AlertTriangle,
  CheckCircle2,
  TrendingDown,
  BookOpen,
  Building2,
  Share2,
  Smartphone,
  Monitor,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";
import {
  useLiveProposal,
  type ProposalData,
  type Module,
  type Feature,
  type CaseStudy,
} from "@/hooks/useLiveProposal";
import { PrototypeRenderer } from "@/components/prototype/PrototypeRenderer";
import { WebPrototypeRenderer } from "@/components/prototype/WebPrototypeRenderer";
import { ThemeToggle } from "@/components/ThemeToggle";
import { useTheme } from "@/components/ThemeProvider";
import { apiFetch } from "@/lib/api";
import { ShareDialog } from "@/components/ShareDialog";

// ─── Analytics Tracker ──────────────────────────────────

function useAnalyticsTracker(slug: string, wsSendSectionView?: (section: string) => void) {
  const pageLoadTime = useRef(Date.now());
  const sectionTimers = useRef<Map<string, number>>(new Map());

  const track = useCallback(
    (eventType: string, eventData: Record<string, unknown>) => {
      apiFetch(`/api/p/${slug}/track`, {
        method: "POST",
        body: JSON.stringify({ event_type: eventType, event_data: eventData }),
      }).catch(() => {});
    },
    [slug],
  );

  // Track section visibility with IntersectionObserver
  const observerRef = useRef<IntersectionObserver | null>(null);
  const wsSendRef = useRef(wsSendSectionView);
  wsSendRef.current = wsSendSectionView;

  const observeSection = useCallback(
    (el: HTMLElement | null, moduleId: string, moduleName: string) => {
      if (!el) return;

      if (!observerRef.current) {
        observerRef.current = new IntersectionObserver(
          (entries) => {
            for (const entry of entries) {
              const id = entry.target.getAttribute("data-module-id") || "";
              const name = entry.target.getAttribute("data-module-name") || "";
              if (entry.isIntersecting) {
                sectionTimers.current.set(id, Date.now());
                // Broadcast section view via WebSocket for real-time team visibility
                wsSendRef.current?.(name);
              } else {
                const start = sectionTimers.current.get(id);
                if (start) {
                  const duration = Math.round((Date.now() - start) / 1000);
                  sectionTimers.current.delete(id);
                  if (duration >= 2) {
                    track("section_view", {
                      module_id: id,
                      module_name: name,
                      duration_seconds: duration,
                    });
                  }
                }
              }
            }
          },
          { threshold: 0.3 },
        );
      }

      el.setAttribute("data-module-id", moduleId);
      el.setAttribute("data-module-name", moduleName);
      observerRef.current.observe(el);
    },
    [track],
  );

  // Flush remaining section timers + log page exit on unmount
  useEffect(() => {
    return () => {
      // Flush any sections still visible
      sectionTimers.current.forEach((start, id) => {
        const duration = Math.round((Date.now() - start) / 1000);
        if (duration >= 2) {
          const url = `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"}/api/p/${slug}/track`;
          const body = JSON.stringify({
            event_type: "section_view",
            event_data: { module_id: id, duration_seconds: duration },
          });
          navigator.sendBeacon(
            url,
            new Blob([body], { type: "application/json" }),
          );
        }
      });

      const totalTime = Math.round((Date.now() - pageLoadTime.current) / 1000);
      const url = `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"}/api/p/${slug}/track`;
      const body = JSON.stringify({
        event_type: "page_exit",
        event_data: { time_on_page_seconds: totalTime },
      });
      navigator.sendBeacon(url, new Blob([body], { type: "application/json" }));

      observerRef.current?.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug]);

  return { observeSection };
}


// ─── Helpers ────────────────────────────────────────────

function featureCost(f: Feature): number {
  return f.hours_frontend * 80 + f.hours_backend * 90;
}

function moduleCost(mod: Module): number {
  return mod.features
    .filter((f) => f.enabled)
    .reduce((sum, f) => sum + featureCost(f), 0);
}

function enabledCount(mod: Module): number {
  return mod.features.filter((f) => f.enabled).length;
}

const PRIORITY_STYLE: Record<string, string> = {
  must: "bg-emerald-100 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/30",
  should:
    "bg-blue-100 dark:bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-200 dark:border-blue-500/30",
  could:
    "bg-gray-100 dark:bg-slate-700 text-gray-600 dark:text-slate-400 border-gray-200 dark:border-slate-600",
  wont: "bg-red-100 dark:bg-red-500/10 text-red-600 dark:text-red-400 border-red-200 dark:border-red-500/30",
};

const BREAKDOWN_COLORS = [
  "#3b82f6",
  "#6366f1",
  "#f59e0b",
  "#8b5cf6",
  "#94a3b8",
];

// ─── Component ──────────────────────────────────────────

export default function LivingProposalPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = use(params);
  const {
    proposal,
    loading,
    error,
    toggleFeature,
    togglingFeature,
    lastToggledId,
    lastImpactNote,
    lastToggleEnabled,
    discussions,
    sendMessage,
    discussing,
    sendSectionView,
  } = useLiveProposal(slug);

  const [messageInput, setMessageInput] = useState("");
  const [shareOpen, setShareOpen] = useState(false);
  const [protoMode, setProtoMode] = useState<"mobile" | "web">("mobile");
  const discussionEndRef = useRef<HTMLDivElement>(null);
  const { observeSection } = useAnalyticsTracker(slug, sendSectionView);

  // Auto-scroll discussion
  useEffect(() => {
    discussionEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [discussions]);

  // Error state — show error card instead of fake data
  if (error && !proposal) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50 dark:bg-[#0f172a]">
        <Card className="max-w-md mx-auto shadow-sm border-gray-200 dark:border-slate-700 bg-white dark:bg-[#1e293b]">
          <CardContent className="flex flex-col items-center gap-4 p-8 text-center">
            <AlertTriangle className="size-10 text-amber-500" />
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
              Unable to load proposal
            </h2>
            <p className="text-sm text-gray-500 dark:text-slate-400">
              {error}
            </p>
            <Button
              onClick={() => window.location.reload()}
              className="bg-blue-600 hover:bg-blue-500"
            >
              Retry
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const data = proposal;
  const originalCost = data?.strategy?.total_cost ?? 0;

  // Compute enabled feature IDs for prototype sync
  const enabledFeatureIds = useMemo(() => {
    if (!data?.feature_tree) return new Set<string>();
    const ids = new Set<string>();
    for (const mod of data.feature_tree) {
      for (const feat of mod.features) {
        if (feat.enabled) ids.add(feat.feature_id);
      }
    }
    return ids;
  }, [data?.feature_tree]);

  const handleSend = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      const msg = messageInput.trim();
      if (!msg) return;
      setMessageInput("");
      sendMessage(msg);
    },
    [messageInput, sendMessage],
  );

  // Loading state
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white dark:bg-[#0f172a]">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="size-8 animate-spin text-blue-600 dark:text-blue-400" />
          <p className="text-sm text-gray-500 dark:text-slate-400">
            Loading proposal...
          </p>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white dark:bg-[#0f172a]">
        <p className="text-gray-500 dark:text-slate-400">Proposal not found.</p>
      </div>
    );
  }

  const totals = data.totals ?? {
    total_cost: 0,
    timeline_weeks: 0,
    team_size: 0,
    dev_hours: 0,
    cost_breakdown: { frontend: 0, backend: 0, qa: 0, pm: 0, buffer: 0 },
  };
  const savings = originalCost - totals.total_cost;

  return (
    <div className="relative min-h-screen transition-colors duration-200 bg-gray-50 dark:bg-[#0f172a]">
      {/* Grid background (dark mode only) */}
      <div
        className="pointer-events-none absolute inset-0 opacity-0 dark:opacity-[0.04]"
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,255,255,.3) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.3) 1px, transparent 1px)",
          backgroundSize: "60px 60px",
        }}
      />


      <div className="relative z-10 mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8 flex items-start justify-between"
        >
          <h1 className="text-2xl font-bold text-gray-900">
            {data.client_name}
          </h1>
          <div className="mt-1 flex items-center gap-3">
            <p className="text-sm text-gray-500">Interactive Proposal</p>
            <Badge
              variant="outline"
              className="border-blue-200 bg-blue-50 text-blue-700 text-xs"
            >
              {data.strategy?.name ?? "Custom"} Strategy
            </Badge>
          </div>

          {/* Share + Theme toggle */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShareOpen(true)}
              className="inline-flex items-center justify-center size-9 rounded-md border transition-colors border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-600 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-slate-700 hover:text-gray-900 dark:hover:text-white"
              title="Share proposal"
            >
              <Share2 className="size-4" />
            </button>
            <ThemeToggle />
          </div>
        </motion.div>

        {/* Two-column layout */}
        <div className="flex flex-col lg:flex-row gap-6">
          {/* ── LEFT: Scope Configurator ─────────────── */}
          <div className="w-full lg:w-[45%]">
            <Card className="shadow-sm transition-colors duration-200 border-gray-200 dark:border-slate-700 bg-white dark:bg-[#1e293b]">
              <CardContent className="p-5">
                <h2 className="text-lg font-semibold flex items-center gap-2 mb-4 text-gray-900 dark:text-white">
                  <Package className="size-5 text-gray-600 dark:text-slate-400" />
                  Scope Configurator
                </h2>

                <Accordion
                  type="multiple"
                  defaultValue={
                    [data.feature_tree?.[0]?.module_id].filter(
                      Boolean,
                    ) as string[]
                  }
                  className="space-y-2"
                >
                  {(data.feature_tree ?? []).map((mod) => (
                    <AccordionItem
                      key={mod.module_id}
                      value={mod.module_id}
                      className="rounded-lg overflow-hidden border border-gray-200 dark:border-slate-700"
                      ref={(el: HTMLDivElement | null) =>
                        observeSection(el, mod.module_id, mod.module_name)
                      }
                    >
                      <AccordionTrigger className="px-4 py-3 hover:no-underline hover:bg-gray-50 dark:hover:bg-slate-800">
                        <div className="flex items-center justify-between w-full pr-2">
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-sm text-gray-900 dark:text-slate-200">
                              {mod.module_name}
                            </span>
                            <Badge
                              variant="outline"
                              className="text-[10px] text-gray-500 dark:text-slate-400 border-gray-300 dark:border-slate-600"
                            >
                              {enabledCount(mod)}/{mod.features.length}
                            </Badge>
                          </div>
                          <span className="text-xs font-mono mr-2 text-gray-500 dark:text-slate-400">
                            ${moduleCost(mod).toLocaleString()}
                          </span>
                        </div>
                      </AccordionTrigger>
                      <AccordionContent className="px-4 pb-4">
                        <div className="space-y-3">
                          {mod.features.map((feat) => (
                            <FeatureRow
                              key={feat.feature_id}
                              feature={feat}
                              isToggling={togglingFeature === feat.feature_id}
                              showImpact={lastToggledId === feat.feature_id}
                              impactNote={
                                lastToggledId === feat.feature_id
                                  ? lastImpactNote
                                  : null
                              }
                              impactIsPositive={
                                lastToggledId === feat.feature_id
                                  ? lastToggleEnabled
                                  : true
                              }
                              onToggle={(enabled) =>
                                toggleFeature(feat.feature_id, enabled)
                              }
                            />
                          ))}
                        </div>
                      </AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
              </CardContent>
            </Card>
          </div>

          {/* ── RIGHT: Dashboard + Prototype ──────────── */}
          <div className="w-full lg:w-[55%] flex flex-col gap-6">
            {/* Live Dashboard */}
            <Card className="shadow-sm transition-colors duration-200 border-gray-200 dark:border-slate-700 bg-white dark:bg-[#1e293b]">
              <CardContent className="p-5">
                <h2 className="text-lg font-semibold flex items-center gap-2 mb-5 text-gray-900 dark:text-white">
                  <DollarSign className="size-5 text-gray-600 dark:text-slate-400" />
                  Live Dashboard
                </h2>

                {/* Cost hero */}
                <div className="text-center mb-6">
                  <p className="text-sm mb-1 text-gray-500 dark:text-slate-400">
                    Total Investment
                  </p>
                  <div className="text-4xl font-bold text-gray-900 dark:text-white">
                    <AnimatedNumber value={totals.total_cost} prefix="$" />
                  </div>
                  <AnimatePresence>
                    {savings > 0 && (
                      <motion.div
                        initial={{ opacity: 0, y: 5 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        className="inline-flex items-center gap-1 mt-2 px-3 py-1 rounded-full text-sm font-medium bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                      >
                        <TrendingDown className="size-3.5" />$
                        {savings.toLocaleString()} saved
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Stats grid */}
                <div className="grid grid-cols-3 gap-4 mb-6">
                  <StatCard
                    icon={Clock}
                    label="Timeline"
                    value={`${totals.timeline_weeks} weeks`}
                  />
                  <StatCard
                    icon={Users}
                    label="Team Size"
                    value={`${totals.team_size} people`}
                  />
                  <StatCard
                    icon={Code2}
                    label="Dev Hours"
                    value={`${totals.dev_hours.toLocaleString()} hrs`}
                  />
                </div>

                {/* Team Composition */}
                <div className="mb-6">
                  <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-3 flex items-center gap-1.5">
                    <Users className="size-3.5" />
                    Team Composition
                  </p>
                  <div className="grid grid-cols-4 gap-3">
                    <TeamCard
                      label="Frontend"
                      value={totals.team_composition?.frontend ?? 0}
                      color="bg-blue-500"
                    />
                    <TeamCard
                      label="Backend"
                      value={totals.team_composition?.backend ?? 0}
                      color="bg-emerald-500"
                    />
                    <TeamCard
                      label="QA"
                      value={totals.team_composition?.qa ?? 0}
                      color="bg-amber-500"
                    />
                    <TeamCard
                      label="PM"
                      value={totals.team_composition?.pm ?? 0}
                      color="bg-purple-500"
                    />
                  </div>
                </div>

                {/* Cost breakdown chart */}
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide mb-3 text-gray-500 dark:text-slate-400">
                    Cost Breakdown
                  </p>
                  <CostBreakdownChart totals={totals} />
                </div>
              </CardContent>
            </Card>

          </div>
        </div>

        {/* ── Live Prototype (full-width) ──────────────── */}
        <div className="mt-6">
          <Card className="shadow-sm transition-colors duration-200 border-gray-200 dark:border-slate-700 bg-white dark:bg-[#1e293b]">
            <CardContent className="flex flex-col items-center py-6 px-5">
              {/* Mode toggle */}
              <div className="flex items-center gap-2 mb-4">
                <p className="text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-slate-400">
                  Live Prototype
                </p>
                <div className="flex items-center rounded-lg border border-gray-200 dark:border-slate-700 p-0.5 ml-3">
                  <button
                    onClick={() => setProtoMode("mobile")}
                    className={`flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                      protoMode === "mobile"
                        ? "bg-blue-600 text-white"
                        : "text-gray-500 dark:text-slate-400 hover:text-gray-700 dark:hover:text-slate-300"
                    }`}
                  >
                    <Smartphone className="size-3.5" />
                    Mobile
                  </button>
                  <button
                    onClick={() => setProtoMode("web")}
                    className={`flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                      protoMode === "web"
                        ? "bg-blue-600 text-white"
                        : "text-gray-500 dark:text-slate-400 hover:text-gray-700 dark:hover:text-slate-300"
                    }`}
                  >
                    <Monitor className="size-3.5" />
                    Web
                  </button>
                </div>
              </div>

              {protoMode === "mobile" ? (
                <PrototypeRenderer
                  config={{
                    screens: data.prototype_screens ?? [],
                    ...(data.prototype_config as Record<string, unknown>),
                  }}
                  enabledFeatureIds={enabledFeatureIds}
                  variant="mobile"
                />
              ) : (
                <div className="w-full">
                  <WebPrototypeRenderer
                    config={{
                      screens: data.prototype_screens ?? [],
                      ...(data.prototype_config as Record<string, unknown>),
                    }}
                    enabledFeatureIds={enabledFeatureIds}
                    appName={data.client_name}
                  />
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* ── Related Case Studies ────────────────────── */}
        {data.case_studies && data.case_studies.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="mt-8"
          >
            <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2 mb-4">
              <BookOpen className="size-5 text-gray-600" />
              Related Case Studies
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {data.case_studies.map((cs) => (
                <CaseStudyCard key={cs.id} caseStudy={cs} />
              ))}
            </div>
          </motion.div>
        )}

        {/* ── Discussion Thread ──────────────────────── */}
        <div className="mt-8">
          <Separator className="dark:bg-slate-700" />
          <div className="mt-6" />
          <h3 className="text-lg font-semibold flex items-center gap-2 mb-4 text-gray-900 dark:text-white">
            <MessageSquare className="size-5 text-gray-600 dark:text-slate-400" />
            Discussion
          </h3>

          <Card className="shadow-sm transition-colors duration-200 border-gray-200 dark:border-slate-700 bg-white dark:bg-[#1e293b]">
            <CardContent className="p-0">
              <ScrollArea className="h-64">
                <div className="flex flex-col gap-3 p-4">
                  {discussions.length === 0 && !discussing && (
                    <p className="text-center text-sm py-8 text-gray-400 dark:text-slate-500">
                      Ask a question about this proposal...
                    </p>
                  )}
                  {discussions.map((msg, i) => (
                    <div
                      key={i}
                      className={`flex ${msg.sender === "client" ? "justify-end" : "justify-start"}`}
                    >
                      <div
                        className={`max-w-[75%] rounded-lg px-4 py-2.5 text-sm leading-relaxed ${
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
                  <div ref={discussionEndRef} />
                </div>
              </ScrollArea>

              <div className="border-t p-3 border-gray-200 dark:border-slate-700">
                <form onSubmit={handleSend} className="flex gap-2">
                  <Input
                    placeholder="Ask a question about this proposal..."
                    value={messageInput}
                    onChange={(e) => setMessageInput(e.target.value)}
                    className="flex-1 dark:bg-slate-800 dark:border-slate-600 dark:text-white dark:placeholder:text-slate-500"
                    disabled={discussing}
                  />
                  <Button
                    type="submit"
                    disabled={!messageInput.trim() || discussing}
                    size="icon"
                    className="bg-blue-600 hover:bg-blue-500"
                  >
                    <Send className="size-4" />
                  </Button>
                </form>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Footer spacing */}
        <div className="h-12" />
      </div>

      {/* Share Dialog */}
      <ShareDialog
        open={shareOpen}
        onOpenChange={setShareOpen}
        proposalUrl={`/p/${slug}`}
        projectName={data.client_name}
        clientName={data.client_name}
      />
    </div>
  );
}

// ─── Sub-components ─────────────────────────────────────

function FeatureRow({
  feature,
  isToggling,
  showImpact,
  impactNote,
  impactIsPositive,
  onToggle,
}: {
  feature: Feature;
  isToggling: boolean;
  showImpact: boolean;
  impactNote: string | null;
  impactIsPositive: boolean;
  onToggle: (enabled: boolean) => void;
}) {
  const cost = featureCost(feature);
  const priorityClass =
    PRIORITY_STYLE[feature.priority] || PRIORITY_STYLE.could;

  return (
    <div>
      <div className="flex items-center justify-between gap-3 py-1.5">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <span className="text-sm truncate text-gray-800 dark:text-slate-200">
            {feature.name}
          </span>
          <Badge
            variant="outline"
            className={`text-[10px] px-1.5 py-0 border shrink-0 ${priorityClass}`}
          >
            {feature.priority}
          </Badge>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <span className="text-xs font-mono text-gray-400 dark:text-slate-500">
            ${cost.toLocaleString()}
          </span>
          {feature.locked ? (
            <Lock className="size-4 text-gray-400 dark:text-slate-500" />
          ) : (
            <Switch
              checked={feature.enabled}
              onCheckedChange={(checked) => onToggle(checked)}
              disabled={isToggling}
              className="data-[state=checked]:bg-blue-600 dark:data-[state=unchecked]:bg-slate-700"
            />
          )}
        </div>
      </div>

      {/* Impact note */}
      <AnimatePresence>
        {showImpact && impactNote && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.25 }}
            className="overflow-hidden"
          >
            <div
              className={`mt-1.5 mb-1 rounded-md p-3 text-sm leading-relaxed flex items-start gap-2 ${
                impactIsPositive
                  ? "bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 text-emerald-800 dark:text-emerald-300"
                  : "bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20 text-amber-800 dark:text-amber-300"
              }`}
            >
              {impactIsPositive ? (
                <CheckCircle2 className="size-4 mt-0.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <AlertTriangle className="size-4 mt-0.5 shrink-0 text-amber-600 dark:text-amber-400" />
              )}
              <span>{impactNote}</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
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
    <div className="rounded-lg border px-4 py-3 text-center transition-colors duration-200 border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800/50">
      <Icon className="size-4 mx-auto mb-1 text-gray-400 dark:text-slate-500" />
      <p className="text-xs text-gray-500 dark:text-slate-400">{label}</p>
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
    <div className="rounded-lg border px-3 py-2.5 text-center transition-colors duration-200 border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800">
      <div className="flex items-center justify-center gap-1.5 mb-1">
        <div className={`w-2 h-2 rounded-full ${color}`} />
        <span className="text-lg font-bold text-gray-900 dark:text-white">
          {value % 1 === 0 ? value : value.toFixed(1)}
        </span>
      </div>
      <p className="text-[10px] text-gray-500 dark:text-slate-400 uppercase tracking-wide">
        {label}
      </p>
    </div>
  );
}

function CostBreakdownChart({ totals }: { totals: ProposalData["totals"] }) {
  const { theme } = useTheme();
  const isDark = theme === "dark";

  const chartData = useMemo(
    () => [
      { name: "Frontend", value: totals.cost_breakdown.frontend },
      { name: "Backend", value: totals.cost_breakdown.backend },
      { name: "QA", value: totals.cost_breakdown.qa },
      { name: "PM", value: totals.cost_breakdown.pm },
      { name: "Buffer", value: totals.cost_breakdown.buffer },
    ],
    [totals],
  );

  return (
    <ResponsiveContainer width="100%" height={160}>
      <BarChart data={chartData} layout="vertical">
        <XAxis
          type="number"
          tickFormatter={(v: number) => `$${(v / 1000).toFixed(0)}K`}
          tick={{ fontSize: 11, fill: isDark ? "#94a3b8" : "#9ca3af" }}
          axisLine={false}
          tickLine={false}
        />
        <YAxis
          type="category"
          dataKey="name"
          tick={{ fontSize: 11, fill: isDark ? "#cbd5e1" : "#6b7280" }}
          width={70}
          axisLine={false}
          tickLine={false}
        />
        <Tooltip
          formatter={(value) => [`$${Number(value).toLocaleString()}`, "Cost"]}
          contentStyle={{
            fontSize: 12,
            borderRadius: 8,
            border: isDark ? "1px solid #334155" : "1px solid #e5e7eb",
            backgroundColor: isDark ? "#1e293b" : "#fff",
            color: isDark ? "#e2e8f0" : undefined,
          }}
        />
        <Bar dataKey="value" radius={[0, 4, 4, 0]} barSize={16}>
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

function CaseStudyCard({ caseStudy }: { caseStudy: CaseStudy }) {
  // Limit displayed items for cleaner UI
  const displayFeatures = caseStudy.key_features?.slice(0, 3) ?? [];
  const displayTech = caseStudy.tech_stack?.slice(0, 5) ?? [];

  return (
    <Card className="border-gray-200 bg-white shadow-sm hover:shadow-md transition-shadow">
      <CardContent className="p-4">
        <div className="flex items-start gap-3 mb-2">
          <div className="rounded-lg bg-blue-50 p-2">
            <Building2 className="size-4 text-blue-600" />
          </div>
          <div className="flex-1 min-w-0">
            <h4 className="font-medium text-gray-900 text-sm leading-tight">
              {caseStudy.title}
            </h4>
            <Badge
              variant="outline"
              className="mt-1 text-[10px] border-gray-300 text-gray-500"
            >
              {caseStudy.domain}
            </Badge>
          </div>
        </div>

        {caseStudy.relevance_summary && (
          <p className="text-xs text-gray-500 mb-2">
            {caseStudy.relevance_summary}
          </p>
        )}

        {displayFeatures.length > 0 && (
          <ul className="space-y-0.5 mb-2">
            {displayFeatures.map((feature, idx) => (
              <li
                key={idx}
                className="text-[11px] text-gray-600 flex items-start gap-1.5"
              >
                <CheckCircle2 className="size-3 mt-0.5 shrink-0 text-emerald-500" />
                <span className="line-clamp-1">{feature}</span>
              </li>
            ))}
          </ul>
        )}

        {displayTech.length > 0 && (
          <div className="flex flex-wrap gap-1 mb-2">
            {displayTech.map((tech, idx) => (
              <Badge
                key={idx}
                variant="secondary"
                className="text-[9px] px-1.5 py-0 bg-slate-100 text-slate-600 border-0"
              >
                {tech}
              </Badge>
            ))}
          </div>
        )}

        <div className="flex items-center gap-3 pt-2 border-t border-gray-100 text-[10px] text-gray-500">
          {caseStudy.timeline_weeks && (
            <span className="flex items-center gap-1">
              <Clock className="size-3" />
              {caseStudy.timeline_weeks} wks
            </span>
          )}
          {caseStudy.budget_range && (
            <span className="flex items-center gap-1">
              <DollarSign className="size-3" />
              {caseStudy.budget_range}
            </span>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
