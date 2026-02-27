"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "motion/react";
import {
  Microscope,
  HardHat,
  DollarSign,
  AlertTriangle,
  Target,
  Wallet,
  Smartphone,
  Zap,
  ArrowRight,
  Loader2,
  CheckCircle2,
  BarChart3,
  Wifi,
  WifiOff,
  RotateCcw,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";
import { apiFetch } from "@/lib/api";
import { createSSEConnection } from "@/lib/sse";

// ─── Types ──────────────────────────────────────────────
type AgentName = "analyst" | "architect" | "estimator";
type AgentStatus = "idle" | "thinking" | "speaking" | "done";

interface AgentMessage {
  id: number;
  agent: AgentName;
  type: "thinking" | "insight" | "flag" | "done";
  text: string;
  severity?: string;
}

interface ConfidenceScores {
  requirements: number;
  tech_stack: number;
  estimates: number;
  timeline: number;
  overall: number;
}

const AGENT_META: Record<
  AgentName,
  {
    label: string;
    icon: typeof Microscope;
    color: string;
    textColor: string;
    bg: string;
    border: string;
    glow: string;
    msgBorder: string;
  }
> = {
  analyst: {
    label: "The Analyst",
    icon: Microscope,
    color: "text-blue-600 dark:text-blue-400",
    textColor: "text-blue-500 dark:text-blue-300",
    bg: "bg-blue-100 dark:bg-blue-500/10",
    border: "border-t-blue-500",
    glow: "shadow-[0_0_20px_rgba(59,130,246,0.3)]",
    msgBorder: "border-l-blue-500",
  },
  architect: {
    label: "The Architect",
    icon: HardHat,
    color: "text-purple-600 dark:text-purple-400",
    textColor: "text-purple-500 dark:text-purple-300",
    bg: "bg-purple-100 dark:bg-purple-500/10",
    border: "border-t-purple-500",
    glow: "shadow-[0_0_20px_rgba(139,92,246,0.3)]",
    msgBorder: "border-l-purple-500",
  },
  estimator: {
    label: "The Estimator",
    icon: DollarSign,
    color: "text-amber-600 dark:text-amber-400",
    textColor: "text-amber-500 dark:text-amber-300",
    bg: "bg-amber-100 dark:bg-amber-500/10",
    border: "border-t-amber-500",
    glow: "shadow-[0_0_20px_rgba(245,158,11,0.3)]",
    msgBorder: "border-l-amber-500",
  },
};

const AGENTS_ORDER: AgentName[] = ["analyst", "architect", "estimator"];

const INTERVENTIONS = [
  {
    label: "Optimize MVP",
    value: "Focus on MVP features only, defer nice-to-haves to Phase 2",
    icon: Target,
  },
  {
    label: "Reduce Cost",
    value: "Minimize cost, use most affordable tech choices, smaller team",
    icon: Wallet,
  },
  {
    label: "Mobile-First",
    value: "Prioritize mobile experience, responsive design is critical",
    icon: Smartphone,
  },
  {
    label: "Prioritize Speed",
    value: "Fastest delivery timeline, parallel workstreams, lean process",
    icon: Zap,
  },
];

function scoreColorClass(val: number) {
  if (val >= 0.8) return "[&>[data-slot=progress-indicator]]:bg-emerald-500";
  if (val >= 0.5) return "[&>[data-slot=progress-indicator]]:bg-yellow-500";
  return "[&>[data-slot=progress-indicator]]:bg-red-500";
}

function scorePercent(val: number) {
  return Math.round(val * 100);
}

// ─── Component ──────────────────────────────────────────
export default function WarRoomPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const sessionId = params.id;

  const [agentStatuses, setAgentStatuses] = useState<
    Record<AgentName, AgentStatus>
  >({
    analyst: "idle",
    architect: "idle",
    estimator: "idle",
  });
  const [messages, setMessages] = useState<AgentMessage[]>([]);
  const [confidence, setConfidence] = useState<ConfidenceScores>({
    requirements: 0,
    tech_stack: 0,
    estimates: 0,
    timeline: 0,
    overall: 0,
  });
  const [phaseComplete, setPhaseComplete] = useState(false);
  const [started, setStarted] = useState(false);
  const [interventionSent, setInterventionSent] = useState<string | null>(null);
  const [isReplay, setIsReplay] = useState(false);
  const msgCounter = useRef(0);
  const streamEndRef = useRef<HTMLDivElement>(null);
  // Track ALL seen messages to prevent duplicates (key = "type:agent:text")
  const seenMessages = useRef(new Set<string>());

  // Auto-scroll
  useEffect(() => {
    streamEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Process events (shared between live SSE and cached replay)
  const processEvent = useCallback((evt: Record<string, unknown>) => {
    const eventName = evt.event as string;
    const agent = evt.agent as AgentName | undefined;

    // Helper: only add a message if we haven't seen this exact content before
    const addMessage = (msg: Omit<AgentMessage, "id">) => {
      const key = `${msg.type}:${msg.agent}:${msg.text}`;
      if (seenMessages.current.has(key)) return;
      seenMessages.current.add(key);
      setMessages((prev) => [...prev, { ...msg, id: ++msgCounter.current }]);
    };

    if (eventName === "agent_start" && agent) {
      setAgentStatuses((prev) => ({ ...prev, [agent]: "thinking" }));
      addMessage({ agent, type: "thinking", text: evt.status as string });
    } else if (eventName === "agent_stream" && agent) {
      setAgentStatuses((prev) =>
        prev[agent] === "thinking" ? { ...prev, [agent]: "speaking" } : prev,
      );
    } else if (eventName === "agent_progress" && agent) {
      // Transient progress — update the agent card status text, don't add to messages
      setAgentStatuses((prev) => ({ ...prev, [agent]: "speaking" }));
    } else if (eventName === "agent_insight" && agent) {
      addMessage({ agent, type: "insight", text: evt.text as string });
    } else if (eventName === "agent_flag") {
      const flagMsg = evt.message as string;
      if (flagMsg) {
        addMessage({
          agent: agent || "analyst",
          type: "flag",
          text: flagMsg,
          severity: evt.severity as string,
        });
      }
    } else if (eventName === "agent_done" && agent) {
      setAgentStatuses((prev) => ({ ...prev, [agent]: "done" }));
      const doneKey = `done:${agent}:${evt.status as string}`;
      if (!seenMessages.current.has(doneKey)) {
        seenMessages.current.add(doneKey);
        setMessages((prev) => {
          const filtered = prev.filter(
            (m) => !(m.agent === agent && m.type === "thinking"),
          );
          return [
            ...filtered,
            {
              id: ++msgCounter.current,
              agent,
              type: "done",
              text: evt.status as string,
            },
          ];
        });
      }
    } else if (eventName === "confidence_update") {
      const scores = evt.scores as ConfidenceScores;
      setConfidence(scores);
    } else if (eventName === "phase_complete") {
      setPhaseComplete(true);
      return true; // Signal completion
    } else if (eventName === "error") {
      addMessage({
        agent: "analyst",
        type: "flag",
        text: `Error: ${evt.message}`,
        severity: "high",
      });
      return true; // Signal completion
    }
    return false;
  }, []);

  // Replay cached events with animation delays
  const replayCachedEvents = useCallback(
    async (events: Record<string, unknown>[]) => {
      for (const evt of events) {
        const eventName = evt.event as string;
        processEvent(evt);

        // Add small delays for visual effect
        if (
          [
            "agent_start",
            "agent_done",
            "confidence_update",
            "phase_complete",
          ].includes(eventName)
        ) {
          await new Promise((r) => setTimeout(r, 150));
        } else if (eventName === "agent_insight") {
          await new Promise((r) => setTimeout(r, 100));
        } else if (eventName === "agent_flag") {
          await new Promise((r) => setTimeout(r, 80));
        }
      }
    },
    [processEvent],
  );

  // Start analysis + connect SSE
  const startAnalysis = useCallback(async () => {
    if (started) return;
    setStarted(true);

    // Check if analysis already exists
    const result = await apiFetch<{ status: string; session_id?: string }>(
      `/api/session/${sessionId}/start-analysis`,
      { method: "POST" },
    );

    // If already analyzed, fetch and replay the cached summary
    if (result.status === "already_analyzed") {
      console.log(
        "[WarRoom] Analysis already complete, loading cached data...",
      );
      setIsReplay(true);
      try {
        const summary = await apiFetch<{
          status: string;
          events: Record<string, unknown>[];
          confidence_scores: ConfidenceScores;
        }>(`/api/session/${sessionId}/analysis-summary`);

        if (summary.status === "analyzed" && summary.events) {
          await replayCachedEvents(summary.events);
        }
      } catch (err) {
        console.error("[WarRoom] Failed to load cached analysis:", err);
      }
      return;
    }

    // Otherwise, connect to live SSE stream
    const es = createSSEConnection(
      `/api/session/${sessionId}/stream`,
      (_type, data) => {
        const evt = data as Record<string, unknown>;
        console.log(`[WarRoom] ${evt.event}`, evt);
        const isComplete = processEvent(evt);
        if (isComplete) {
          es.close();
        }
      },
      () => {
        console.warn("[WarRoom] SSE connection error — closing");
        es.close();
      },
    );
  }, [sessionId, started, processEvent, replayCachedEvents]);

  // Auto-start on mount
  useEffect(() => {
    startAnalysis();
  }, [startAnalysis]);

  const sendIntervention = useCallback(
    async (value: string) => {
      await apiFetch(`/api/session/${sessionId}/intervene`, {
        method: "POST",
        body: JSON.stringify({ type: "preset", value }),
      });
      setInterventionSent(value);
      setTimeout(() => setInterventionSent(null), 2000);
    },
    [sessionId],
  );

  return (
    <div className="relative min-h-screen bg-slate-50 dark:bg-[#0f172a] text-slate-900 dark:text-white overflow-hidden transition-colors">
      {/* Grid bg */}
      <div
        className="pointer-events-none absolute inset-0 opacity-0 dark:opacity-[0.04]"
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,255,255,.3) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.3) 1px, transparent 1px)",
          backgroundSize: "60px 60px",
        }}
      />

      <div className="relative z-10 mx-auto flex h-screen max-w-7xl flex-col gap-4 p-4">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <h1 className="text-xl font-bold tracking-tight">War Room</h1>
            {isReplay && (
              <Badge className="bg-blue-500/20 text-blue-400 border-blue-500/30 text-[10px]">
                Cached Analysis
              </Badge>
            )}
          </div>
          <Badge variant="outline" className="border-slate-600 text-slate-400">
            Session {sessionId.slice(0, 8)}...
          </Badge>
        </div>

        {/* Main layout: left (agents + stream) + right (confidence) */}
        <div className="flex flex-1 gap-4 min-h-0">
          {/* ── Left column ──────────────────────────── */}
          <div className="flex flex-1 flex-col gap-4 min-h-0">
            {/* Agent cards */}
            <div className="grid grid-cols-3 gap-3">
              {AGENTS_ORDER.map((name, idx) => {
                const meta = AGENT_META[name];
                const status = agentStatuses[name];
                const isActive = status === "thinking" || status === "speaking";
                const isDone = status === "done";
                const Icon = meta.icon;
                return (
                  <motion.div
                    key={name}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.1 }}
                  >
                    <Card
                      className={`bg-white dark:bg-[#1e293b] border-t-2 ${meta.border} border-slate-200 dark:border-slate-700 transition-shadow duration-300 ${
                        isActive ? meta.glow : ""
                      }`}
                    >
                      <CardContent className="flex items-center gap-3 py-3 px-4">
                        <div className={`rounded-lg p-2 ${meta.bg}`}>
                          <Icon className={`size-5 ${meta.color}`} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-slate-700 dark:text-slate-200 truncate">
                            {meta.label}
                          </p>
                          <p className="text-xs text-slate-400 dark:text-slate-500">
                            {status === "speaking" ? (
                              <span className="flex items-center gap-1 text-green-600 dark:text-green-400">
                                <span className="inline-block size-1.5 rounded-full bg-green-600 dark:bg-green-400 animate-pulse" />
                                Speaking
                              </span>
                            ) : status === "thinking" ? (
                              <span className="flex items-center gap-1 text-blue-600 dark:text-blue-400">
                                <Loader2 className="size-3 animate-spin" />
                                Thinking
                              </span>
                            ) : isDone ? (
                              <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                                <CheckCircle2 className="size-3" />
                                Done
                              </span>
                            ) : (
                              <span className="capitalize">{status}</span>
                            )}
                          </p>
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                );
              })}
            </div>

            {/* Debate stream */}
            <ScrollArea className="h-0 flex-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white/50 dark:bg-[#1e293b]/50">
              <div className="flex flex-col gap-2 p-4">
                <AnimatePresence initial={false}>
                  {messages.map((msg) => {
                    const meta = AGENT_META[msg.agent];
                    const Icon = meta.icon;

                    if (msg.type === "flag") {
                      return (
                        <motion.div
                          key={msg.id}
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          className="rounded-md border border-red-400 dark:border-red-500/40 bg-red-100 dark:bg-red-500/10 p-3"
                        >
                          <div className="flex items-start gap-2">
                            <AlertTriangle className="mt-0.5 size-4 shrink-0 text-red-600 dark:text-red-400" />
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5 mb-1">
                                <span className="text-[10px] font-semibold uppercase tracking-wider text-red-600 dark:text-red-400">
                                  Risk{" "}
                                  {msg.severity === "high"
                                    ? "— High"
                                    : msg.severity === "medium"
                                      ? "— Medium"
                                      : ""}
                                </span>
                              </div>
                              <p className="text-xs text-red-700 dark:text-red-200 leading-relaxed">
                                {msg.text}
                              </p>
                            </div>
                          </div>
                        </motion.div>
                      );
                    }

                    if (msg.type === "done") {
                      return (
                        <motion.div
                          key={msg.id}
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          className={`rounded-md border-l-2 ${meta.msgBorder} bg-emerald-100 dark:bg-emerald-500/5 border border-emerald-300 dark:border-emerald-500/20 p-3`}
                        >
                          <div className="flex items-center gap-2">
                            <CheckCircle2 className="size-3.5 text-emerald-600 dark:text-emerald-400" />
                            <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                              {meta.label} — {msg.text}
                            </span>
                          </div>
                        </motion.div>
                      );
                    }

                    if (msg.type === "thinking") {
                      return (
                        <motion.div
                          key={msg.id}
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          className={`rounded-md border-l-2 ${meta.msgBorder} bg-white dark:bg-[#1e293b] p-3`}
                        >
                          <div className="flex items-center gap-2">
                            <Icon
                              className={`size-3.5 shrink-0 ${meta.color}`}
                            />
                            <span
                              className={`text-[10px] font-semibold uppercase tracking-wider ${meta.textColor}`}
                            >
                              {meta.label}
                            </span>
                          </div>
                          <div className="mt-1.5 flex items-center gap-2">
                            <Loader2 className="size-3 animate-spin text-slate-500 dark:text-slate-400" />
                            <p className="text-xs text-slate-500 dark:text-slate-400 italic">
                              {msg.text}
                            </p>
                          </div>
                        </motion.div>
                      );
                    }

                    // insight — parse title + bullet points format
                    const lines = msg.text.split("\n");
                    const title =
                      lines[0] && !lines[0].startsWith("- ") ? lines[0] : null;
                    const bullets = lines
                      .filter((l) => l.startsWith("- "))
                      .map((l) => l.slice(2));
                    const plainText = !title && bullets.length === 0;

                    return (
                      <motion.div
                        key={msg.id}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        className={`rounded-md border-l-2 ${meta.msgBorder} bg-white dark:bg-[#1e293b] p-3`}
                      >
                        <div className="flex items-center gap-2 mb-1.5">
                          <Icon className={`size-3.5 shrink-0 ${meta.color}`} />
                          <span
                            className={`text-[10px] font-semibold uppercase tracking-wider ${meta.textColor}`}
                          >
                            {meta.label}
                          </span>
                        </div>
                        {plainText ? (
                          <p className="whitespace-pre-wrap text-xs text-slate-600 dark:text-slate-300 leading-relaxed pl-5.5">
                            {msg.text}
                          </p>
                        ) : (
                          <div className="pl-5.5">
                            {title && (
                              <p className="text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                                {title}
                              </p>
                            )}
                            {bullets.length > 0 && (
                              <ul className="space-y-0.5">
                                {bullets.map((bullet, idx) => (
                                  <li
                                    key={idx}
                                    className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed flex items-start gap-1.5"
                                  >
                                    <span className="text-slate-400 dark:text-slate-500 mt-1 shrink-0">
                                      &#8226;
                                    </span>
                                    <span>{bullet}</span>
                                  </li>
                                ))}
                              </ul>
                            )}
                          </div>
                        )}
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
                <div ref={streamEndRef} />
              </div>
            </ScrollArea>

            {/* Intervention buttons */}
            <div className="flex flex-wrap gap-2">
              {INTERVENTIONS.map((i) => {
                const Icon = i.icon;
                return (
                  <Button
                    key={i.value}
                    variant="outline"
                    size="sm"
                    className="border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-slate-900 dark:hover:text-white hover:border-slate-400 dark:hover:border-slate-500 transition-colors"
                    onClick={() => sendIntervention(i.value)}
                    disabled={phaseComplete}
                  >
                    <Icon className="size-3.5" />
                    {i.label}
                  </Button>
                );
              })}
              <AnimatePresence>
                {interventionSent && (
                  <motion.span
                    initial={{ opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0 }}
                    className="flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400"
                  >
                    <CheckCircle2 className="size-3" />
                    Intervention sent
                  </motion.span>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* ── Right sidebar: Confidence ─────────────── */}
          <div className="flex w-64 shrink-0 flex-col gap-4">
            <Card className="bg-white dark:bg-[#1e293b] border-slate-200 dark:border-slate-700">
              <CardContent className="flex flex-col gap-4 py-4 px-4">
                <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                  Confidence Scores
                </p>
                {(
                  [
                    ["Requirements", confidence.requirements],
                    ["Tech Stack", confidence.tech_stack],
                    ["Estimates", confidence.estimates],
                    ["Timeline", confidence.timeline],
                    ["Overall", confidence.overall],
                  ] as [string, number][]
                ).map(([label, val]) => (
                  <div key={label} className="flex flex-col gap-1">
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        {label}
                      </span>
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
              </CardContent>
            </Card>

            {/* Phase complete CTA */}
            <AnimatePresence>
              {phaseComplete && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="flex flex-col gap-2"
                >
                  <Button
                    onClick={() => router.push(`/strategies/${sessionId}`)}
                    className="w-full bg-emerald-600 py-5 text-sm font-semibold text-white hover:bg-emerald-500"
                    size="lg"
                  >
                    View Strategies
                    <ArrowRight className="size-4" />
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() =>
                      router.push(`/proposals/${sessionId}/analytics`)
                    }
                    className="w-full border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-slate-900 dark:hover:text-white"
                    size="sm"
                  >
                    <BarChart3 className="size-3.5" />
                    Client Analytics
                  </Button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  );
}
