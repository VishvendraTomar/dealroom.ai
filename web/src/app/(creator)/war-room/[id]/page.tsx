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
  ArrowLeft,
  ArrowRight,
  Loader2,
  CheckCircle2,
  BarChart3,
  Wifi,
  WifiOff,
  RotateCcw,
  Skull,
  Swords,
  Shield,
  Trophy,
  GitBranch,
  ChevronDown,
  ChevronRight,
  MessageSquareWarning,
  ShieldCheck,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";
import { apiFetch } from "@/lib/api";
import { createSSEConnection } from "@/lib/sse";

// ─── Types ──────────────────────────────────────────────
type AgentName = "analyst" | "architect" | "estimator" | "devils_advocate";
type AgentStatus = "idle" | "thinking" | "speaking" | "done";

interface AgentMessage {
  id: number;
  agent: AgentName;
  type: "thinking" | "insight" | "flag" | "done" | "challenge" | "rebuttal" | "resolved" | "objection" | "counter_argument";
  text: string;
  severity?: string;
  from?: string;
  to?: string;
  action?: string;
  area?: string;
  score?: number;
  recommendation?: string;
}

interface AskBackOption {
  id: string;
  label: string;
  description?: string;
  value?: unknown;
}

interface AskBackQuestion {
  question_id: string;
  question_type: "budget" | "timeline" | "feasibility_decision";
  question: string;
  context: string;
  options: AskBackOption[];
}

interface ConfidenceScores {
  requirements: number;
  tech_stack: number;
  estimates: number;
  timeline: number;
  overall: number;
}

interface WinProbability {
  score: number;
  factors: Record<string, number>;
}

interface EvolutionStep {
  phase: string;
  agent: string;
  key_changes: { field: string; value: string; reason: string; change?: string }[];
  agents?: string[];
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
  devils_advocate: {
    label: "Devil's Advocate",
    icon: Skull,
    color: "text-red-600 dark:text-red-400",
    textColor: "text-red-500 dark:text-red-300",
    bg: "bg-red-100 dark:bg-red-500/10",
    border: "border-t-red-500",
    glow: "shadow-[0_0_20px_rgba(239,68,68,0.3)]",
    msgBorder: "border-l-red-500",
  },
};

const AGENTS_ORDER: AgentName[] = ["analyst", "architect", "estimator", "devils_advocate"];

const INTERVENTIONS = [
  { label: "Optimize MVP", value: "Focus on MVP features only, defer nice-to-haves to Phase 2", icon: Target },
  { label: "Reduce Cost", value: "Minimize cost, use most affordable tech choices, smaller team", icon: Wallet },
  { label: "Mobile-First", value: "Prioritize mobile experience, responsive design is critical", icon: Smartphone },
  { label: "Prioritize Speed", value: "Fastest delivery timeline, parallel workstreams, lean process", icon: Zap },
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

  const [agentStatuses, setAgentStatuses] = useState<Record<AgentName, AgentStatus>>({
    analyst: "idle",
    architect: "idle",
    estimator: "idle",
    devils_advocate: "idle",
  });
  const [messages, setMessages] = useState<AgentMessage[]>([]);
  const [confidence, setConfidence] = useState<ConfidenceScores>({
    requirements: 0, tech_stack: 0, estimates: 0, timeline: 0, overall: 0,
  });
  const [winProbability, setWinProbability] = useState<WinProbability | null>(null);
  const [evolutionTrail, setEvolutionTrail] = useState<EvolutionStep[]>([]);
  const [showEvolution, setShowEvolution] = useState(false);
  const [phaseComplete, setPhaseComplete] = useState(false);
  const [strategiesReady, setStrategiesReady] = useState(false);
  const [started, setStarted] = useState(false);
  const [isReplay, setIsReplay] = useState(false);
  const [interventionSent, setInterventionSent] = useState<string | null>(null);
  const [askBackQuestions, setAskBackQuestions] = useState<AskBackQuestion[]>([]);
  const [sseStatus, setSseStatus] = useState<"connected" | "reconnecting" | "failed">("connected");
  const sseErrorCount = useRef(0);
  const sseHadSuccess = useRef(false);
  const isTerminal = useRef(false);
  const esRef = useRef<{ close: () => void } | null>(null);
  const msgCounter = useRef(0);
  const streamEndRef = useRef<HTMLDivElement>(null);
  const seenMessages = useRef(new Set<string>());

  // Auto-scroll
  useEffect(() => {
    streamEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Start analysis + connect SSE
  const startAnalysis = useCallback(async () => {
    if (started) return;
    setStarted(true);

    await apiFetch(`/api/session/${sessionId}/start-analysis`, { method: "POST" });

    const es = createSSEConnection(
      `/api/session/${sessionId}/stream`,
      (_type, data) => {
        const evt = data as Record<string, unknown>;
        const eventName = evt.event as string;
        const agent = evt.agent as AgentName | undefined;

        // Skip processing if we already received a terminal event
        if (isTerminal.current && (eventName === "phase_complete" || eventName === "error")) {
          es.close();
          return;
        }

        sseErrorCount.current = 0;
        sseHadSuccess.current = true;
        setSseStatus("connected");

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
            prev[agent] === "thinking" ? { ...prev, [agent]: "speaking" } : prev
          );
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
          if (agent === "estimator") {
            setStrategiesReady(true);
          }
          const doneKey = `done:${agent}:${evt.status as string}`;
          if (!seenMessages.current.has(doneKey)) {
            seenMessages.current.add(doneKey);
            setMessages((prev) => {
              const filtered = prev.filter(
                (m) => !(m.agent === agent && m.type === "thinking")
              );
              return [
                ...filtered,
                { id: ++msgCounter.current, agent, type: "done", text: evt.status as string },
              ];
            });
          }
        // ── Innovation: Debate events ───────────────────
        } else if (eventName === "agent_challenge") {
          const from = evt.from as AgentName;
          const to = evt.to as AgentName;
          addMessage({
            agent: from,
            type: "challenge",
            text: evt.message as string,
            from: evt.from as string,
            to: evt.to as string,
          });
        } else if (eventName === "agent_rebuttal") {
          const from = evt.from as AgentName;
          addMessage({
            agent: from,
            type: "rebuttal",
            text: evt.message as string,
            from: evt.from as string,
            to: evt.to as string,
            action: evt.action as string,
          });
        } else if (eventName === "debate_resolved") {
          addMessage({
            agent: "analyst", // neutral
            type: "resolved",
            text: `${evt.topic}: ${evt.resolution}`,
            action: evt.action as string,
          });
        // ── Innovation: Devil's Advocate events ─────────
        } else if (eventName === "objection") {
          addMessage({
            agent: "devils_advocate",
            type: "objection",
            text: evt.question as string,
            area: evt.area as string,
            score: evt.vulnerability_score as number,
          });
        } else if (eventName === "counter_argument") {
          addMessage({
            agent: "devils_advocate",
            type: "counter_argument",
            text: evt.response as string,
            area: evt.area as string,
            recommendation: evt.recommendation as string,
          });
        // ── Feasibility: Ask-back & Infeasibility ────────
        } else if (eventName === "ask_back") {
          const q: AskBackQuestion = {
            question_id: evt.question_id as string,
            question_type: evt.question_type as AskBackQuestion["question_type"],
            question: evt.question as string,
            context: (evt.context as string) || "",
            options: (evt.options as AskBackOption[]) || [],
          };
          setAskBackQuestions((prev) => [...prev, q]);
        } else if (eventName === "infeasible_alert") {
          const alerts = (evt.alerts as string[]) || [];
          addMessage({
            agent: "analyst",
            type: "flag",
            text: alerts.join(" | "),
            severity: "critical",
          });
        // ── Innovation: Win Probability ─────────────────
        } else if (eventName === "win_probability") {
          setWinProbability({
            score: evt.score as number,
            factors: evt.factors as Record<string, number>,
          });
        // ── Innovation: Evolution Trail ─────────────────
        } else if (eventName === "evolution_trail") {
          setEvolutionTrail(evt.trail as EvolutionStep[]);
        } else if (eventName === "confidence_update") {
          setConfidence(evt.scores as ConfidenceScores);
        } else if (eventName === "phase_complete") {
          isTerminal.current = true;
          setPhaseComplete(true);
          es.close();
        } else if (eventName === "error") {
          isTerminal.current = true;
          addMessage({
            agent: "analyst",
            type: "flag",
            text: `Error: ${evt.message}`,
            severity: "high",
          });
          es.close();
        }
      },
      () => {
        // If we already received a terminal event, close cleanly — no error
        if (isTerminal.current) {
          es.close();
          return;
        }

        sseErrorCount.current++;
        console.warn(`[WarRoom] SSE error #${sseErrorCount.current}`);

        // If all agents are done, the stream closed because analysis
        // finished — treat as phase_complete, not a connection failure.
        setAgentStatuses((prev) => {
          const allDone =
            prev.analyst === "done" &&
            prev.architect === "done" &&
            prev.estimator === "done";
          if (allDone) {
            setPhaseComplete(true);
            setSseStatus("connected");
            es.close();
          }
          return prev;
        });

        if (sseErrorCount.current >= 5 && !sseHadSuccess.current) {
          // Never got a successful event — give up
          setSseStatus("failed");
          es.close();
        } else if (sseErrorCount.current >= 5) {
          setSseStatus("failed");
          es.close();
        } else {
          setSseStatus("reconnecting");
        }
      }
    );
    esRef.current = es;

    return () => {
      es.close();
      esRef.current = null;
    };
  }, [sessionId, started]);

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
    [sessionId]
  );

  const submitAskBack = useCallback(
    async (questionId: string, answer: unknown) => {
      await apiFetch(`/api/session/${sessionId}/ask-back`, {
        method: "POST",
        body: JSON.stringify({ question_id: questionId, answer }),
      });
      setAskBackQuestions((prev) => prev.filter((q) => q.question_id !== questionId));
    },
    [sessionId]
  );

  // ─── Message renderer ─────────────────────────────────
  function renderMessage(msg: AgentMessage) {
    const meta = AGENT_META[msg.agent] || AGENT_META.analyst;
    const Icon = meta.icon;

    // ── Challenge message (orange) ──
    if (msg.type === "challenge") {
      const fromMeta = AGENT_META[(msg.from as AgentName) || msg.agent];
      const toMeta = AGENT_META[(msg.to as AgentName) || "analyst"];
      return (
        <motion.div
          key={msg.id}
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          className="rounded-md border border-orange-500/40 bg-orange-50 dark:bg-orange-500/10 p-3"
        >
          <div className="flex items-center gap-2 mb-1.5">
            <Swords className="size-3.5 text-orange-500 dark:text-orange-400" />
            <Badge className="bg-orange-500/20 text-orange-600 dark:text-orange-400 border-orange-500/30 text-[10px] px-1.5 py-0">
              CHALLENGE
            </Badge>
            <span className="text-[10px] text-slate-500 dark:text-slate-400">
              {fromMeta.label} &rarr; {toMeta.label}
            </span>
          </div>
          <p className="text-xs text-orange-700 dark:text-orange-200 leading-relaxed pl-5.5">{msg.text}</p>
        </motion.div>
      );
    }

    // ── Rebuttal message (blue/green depending on action) ──
    if (msg.type === "rebuttal") {
      const isConcede = msg.action === "concede";
      const borderColor = isConcede ? "border-emerald-500/40" : "border-blue-500/40";
      const bgColor = isConcede ? "bg-emerald-50 dark:bg-emerald-500/10" : "bg-blue-50 dark:bg-blue-500/10";
      const textColor = isConcede ? "text-emerald-700 dark:text-emerald-200" : "text-blue-700 dark:text-blue-200";
      const badgeColor = isConcede ? "bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border-emerald-500/30" : "bg-blue-500/20 text-blue-600 dark:text-blue-400 border-blue-500/30";
      const fromMeta = AGENT_META[(msg.from as AgentName) || msg.agent];
      return (
        <motion.div
          key={msg.id}
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          className={`rounded-md border ${borderColor} ${bgColor} p-3`}
        >
          <div className="flex items-center gap-2 mb-1.5">
            <Shield className={`size-3.5 ${isConcede ? "text-emerald-500 dark:text-emerald-400" : "text-blue-500 dark:text-blue-400"}`} />
            <Badge className={`${badgeColor} text-[10px] px-1.5 py-0`}>
              {isConcede ? "CONCEDE" : "REBUTTAL"}
            </Badge>
            <span className="text-[10px] text-slate-500 dark:text-slate-400">{fromMeta.label}</span>
          </div>
          <p className={`text-xs ${textColor} leading-relaxed pl-5.5`}>{msg.text}</p>
        </motion.div>
      );
    }

    // ── Debate resolved ──
    if (msg.type === "resolved") {
      return (
        <motion.div
          key={msg.id}
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          className="rounded-md border border-emerald-500/30 bg-emerald-50 dark:bg-emerald-500/5 p-3"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="size-3.5 text-emerald-500 dark:text-emerald-400" />
            <Badge className="bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 text-[10px] px-1.5 py-0">
              RESOLVED
            </Badge>
          </div>
          <p className="text-xs text-emerald-700 dark:text-emerald-300 leading-relaxed mt-1.5 pl-5.5">{msg.text}</p>
        </motion.div>
      );
    }

    // ── Devil's Advocate: Objection ──
    if (msg.type === "objection") {
      return (
        <motion.div
          key={msg.id}
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          className="rounded-md border border-red-500/40 bg-red-50 dark:bg-red-500/10 p-3"
        >
          <div className="flex items-center gap-2 mb-1.5">
            <MessageSquareWarning className="size-3.5 text-red-500 dark:text-red-400" />
            <Badge className="bg-red-500/20 text-red-600 dark:text-red-400 border-red-500/30 text-[10px] px-1.5 py-0">
              OBJECTION
            </Badge>
            {msg.area && (
              <Badge variant="outline" className="text-[10px] px-1.5 py-0 border-red-500/30 text-red-500 dark:text-red-300 uppercase">
                {msg.area}
              </Badge>
            )}
            {msg.score !== undefined && (
              <span className="text-[10px] text-red-500 dark:text-red-400 ml-auto">
                Vulnerability: {msg.score}/10
              </span>
            )}
          </div>
          <p className="text-xs text-red-700 dark:text-red-200 leading-relaxed pl-5.5 italic">&ldquo;{msg.text}&rdquo;</p>
        </motion.div>
      );
    }

    // ── Devil's Advocate: Counter-argument ──
    if (msg.type === "counter_argument") {
      return (
        <motion.div
          key={msg.id}
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          className="rounded-md border border-emerald-500/30 bg-emerald-50 dark:bg-emerald-500/5 p-3 ml-4"
        >
          <div className="flex items-center gap-2 mb-1.5">
            <ShieldCheck className="size-3.5 text-emerald-500 dark:text-emerald-400" />
            <Badge className="bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 text-[10px] px-1.5 py-0">
              COUNTER-ARGUMENT
            </Badge>
          </div>
          <p className="text-xs text-emerald-700 dark:text-emerald-200 leading-relaxed pl-5.5">{msg.text}</p>
          {msg.recommendation && (
            <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-1.5 pl-5.5">
              Prepare: {msg.recommendation}
            </p>
          )}
        </motion.div>
      );
    }

    // ── Risk flag ──
    if (msg.type === "flag") {
      return (
        <motion.div
          key={msg.id}
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          className="rounded-md border border-red-500/40 bg-red-50 dark:bg-red-500/10 p-3"
        >
          <div className="flex items-start gap-2">
            <AlertTriangle className="mt-0.5 size-4 shrink-0 text-red-500 dark:text-red-400" />
            <div className="min-w-0 flex-1">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-red-500 dark:text-red-400">
                Risk {msg.severity === "high" ? "— High" : msg.severity === "medium" ? "— Medium" : ""}
              </span>
              <p className="text-xs text-red-700 dark:text-red-200 leading-relaxed mt-0.5">{msg.text}</p>
            </div>
          </div>
        </motion.div>
      );
    }

    // ── Done marker ──
    if (msg.type === "done") {
      return (
        <motion.div
          key={msg.id}
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          className={`rounded-md border-l-2 ${meta.msgBorder} bg-emerald-50 dark:bg-emerald-500/5 border border-emerald-500/20 p-3`}
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="size-3.5 text-emerald-500 dark:text-emerald-400" />
            <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
              {meta.label} — {msg.text}
            </span>
          </div>
        </motion.div>
      );
    }

    // ── Thinking ──
    if (msg.type === "thinking") {
      return (
        <motion.div
          key={msg.id}
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          className={`rounded-md border-l-2 ${meta.msgBorder} bg-slate-100 dark:bg-[#1e293b] p-3`}
        >
          <div className="flex items-center gap-2">
            <Icon className={`size-3.5 shrink-0 ${meta.color}`} />
            <span className={`text-[10px] font-semibold uppercase tracking-wider ${meta.textColor}`}>
              {meta.label}
            </span>
          </div>
          <div className="mt-1.5 flex items-center gap-2">
            <Loader2 className="size-3 animate-spin text-slate-500 dark:text-slate-400" />
            <p className="text-xs text-slate-500 dark:text-slate-400 italic">{msg.text}</p>
          </div>
        </motion.div>
      );
    }

    // ── Insight (default) ──
    return (
      <motion.div
        key={msg.id}
        initial={{ opacity: 0, x: -10 }}
        animate={{ opacity: 1, x: 0 }}
        className={`rounded-md border-l-2 ${meta.msgBorder} bg-slate-100 dark:bg-[#1e293b] p-3`}
      >
        <div className="flex items-center gap-2 mb-1.5">
          <Icon className={`size-3.5 shrink-0 ${meta.color}`} />
          <span className={`text-[10px] font-semibold uppercase tracking-wider ${meta.textColor}`}>
            {meta.label}
          </span>
        </div>
        <p className="whitespace-pre-wrap text-xs text-slate-700 dark:text-slate-300 leading-relaxed pl-5.5">
          {msg.text}
        </p>
      </motion.div>
    );
  }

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

      <div className="relative z-10 mx-auto flex h-[calc(100vh-3.5rem)] max-w-7xl flex-col gap-4 p-4">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">War Room</h1>
            {isReplay && (
              <Badge className="bg-blue-500/20 text-blue-400 border-blue-500/30 text-[10px]">
                Cached Analysis
              </Badge>
            )}
            {sseStatus === "failed" && (
              <>
                <Badge className="bg-red-100 dark:bg-red-500/10 text-red-600 dark:text-red-400 border-red-300 dark:border-red-500/20">
                  <WifiOff className="size-3 mr-1" />
                  Connection lost
                </Badge>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 px-2 text-xs text-red-600 dark:text-red-400 hover:text-white hover:bg-red-100 dark:hover:bg-red-500/20"
                  onClick={() => {
                    sseErrorCount.current = 0;
                    sseHadSuccess.current = false;
                    isTerminal.current = false;
                    if (esRef.current) esRef.current.close();
                    setSseStatus("connected");
                    setStarted(false);
                    seenMessages.current.clear();
                    setTimeout(() => startAnalysis(), 0);
                  }}
                >
                  <RotateCcw className="size-3 mr-1" />
                  Retry
                </Button>
              </>

            )}
            <Badge variant="outline" className="border-slate-300 dark:border-slate-600 text-slate-500 dark:text-slate-400">
              Session {sessionId.slice(0, 8)}...
            </Badge>
          </div>
        </div>

        {/* Main layout */}
        <div className="flex flex-1 gap-4 min-h-0">
          {/* ── Left column ──────────────────────────── */}
          <div className="flex flex-1 flex-col gap-4 min-h-0">
            {/* Agent cards — now 4 agents */}
            <div className="grid grid-cols-4 gap-3">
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
                  {messages.map((msg) => renderMessage(msg))}
                </AnimatePresence>

                {/* Ask-back cards (feasibility gateway) */}
                <AnimatePresence>
                  {askBackQuestions.map((q) => (
                    <motion.div
                      key={q.question_id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      className={`rounded-lg border-2 p-4 ${
                        q.question_type === "feasibility_decision"
                          ? "border-red-500/40 bg-red-50 dark:bg-red-500/10"
                          : "border-amber-500/40 bg-amber-50 dark:bg-amber-500/10"
                      }`}
                    >
                      <div className="flex items-center gap-2 mb-2">
                        <AlertTriangle
                          className={`size-4 ${
                            q.question_type === "feasibility_decision"
                              ? "text-red-500 dark:text-red-400"
                              : "text-amber-500 dark:text-amber-400"
                          }`}
                        />
                        <Badge
                          className={`text-[10px] px-1.5 py-0 ${
                            q.question_type === "feasibility_decision"
                              ? "bg-red-500/20 text-red-600 dark:text-red-400 border-red-500/30"
                              : "bg-amber-500/20 text-amber-600 dark:text-amber-400 border-amber-500/30"
                          }`}
                        >
                          {q.question_type === "feasibility_decision"
                            ? "DECISION REQUIRED"
                            : "INPUT NEEDED"}
                        </Badge>
                      </div>
                      <p className="text-sm font-medium text-slate-700 dark:text-slate-200 mb-1">
                        {q.question}
                      </p>
                      {q.context && (
                        <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">
                          {q.context}
                        </p>
                      )}
                      <div className="flex flex-wrap gap-2">
                        {q.options.map((opt) => (
                          <Button
                            key={opt.id}
                            variant="outline"
                            size="sm"
                            className={`transition-colors ${
                              q.question_type === "feasibility_decision"
                                ? opt.id === "reduce_scope"
                                  ? "border-amber-500/50 text-amber-700 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-500/20"
                                  : opt.id === "ignore_constraints"
                                  ? "border-slate-400/50 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700"
                                  : "border-blue-500/50 text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-500/20"
                                : "border-amber-500/30 text-amber-700 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-500/20"
                            }`}
                            onClick={() =>
                              submitAskBack(q.question_id, opt.value ?? opt.id)
                            }
                          >
                            {opt.label}
                          </Button>
                        ))}
                      </div>
                      {q.question_type === "feasibility_decision" && (
                        <div className="mt-2 flex flex-col gap-1">
                          {q.options
                            .filter((o) => o.description)
                            .map((o) => (
                              <p
                                key={o.id}
                                className="text-[10px] text-slate-400 dark:text-slate-500"
                              >
                                <span className="font-medium">{o.label}:</span>{" "}
                                {o.description}
                              </p>
                            ))}
                        </div>
                      )}
                    </motion.div>
                  ))}
                </AnimatePresence>

                <div ref={streamEndRef} />
              </div>
            </ScrollArea>

            {/* Intervention buttons */}
            {/* <div className="flex flex-wrap gap-2">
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
            </div> */}
          </div>

          {/* ── Right sidebar ──────────────────────────── */}
          <div className="flex w-72 shrink-0 flex-col gap-4 min-h-0 overflow-y-auto">
            {/* Win Probability */}
            <AnimatePresence>
              {winProbability && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                >
                  <Card className="bg-white dark:bg-[#1e293b] border-slate-200 dark:border-slate-700 overflow-hidden">
                    <div className="bg-gradient-to-r from-emerald-500/20 to-blue-500/20 px-4 py-3">
                      <div className="flex items-center gap-2">
                        <Trophy className="size-4 text-amber-400" />
                        <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">Win Probability</span>
                      </div>
                      <motion.p
                        className="text-3xl font-bold text-slate-900 dark:text-white mt-1"
                        initial={{ scale: 0.5 }}
                        animate={{ scale: 1 }}
                        transition={{ type: "spring", stiffness: 200 }}
                      >
                        {Math.round(winProbability.score * 100)}%
                      </motion.p>
                    </div>
                    <CardContent className="py-3 px-4">
                      <div className="flex flex-col gap-1.5">
                        {Object.entries(winProbability.factors).map(([key, val]) => (
                          <div key={key} className="flex items-center justify-between">
                            <span className="text-[10px] text-slate-500 dark:text-slate-400 capitalize">{key.replace(/_/g, " ")}</span>
                            <span className={`text-[10px] font-mono ${val >= 0.7 ? "text-emerald-600 dark:text-emerald-400" : val >= 0.5 ? "text-yellow-600 dark:text-yellow-400" : "text-red-600 dark:text-red-400"}`}>
                              {Math.round(val * 100)}%
                            </span>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Confidence Scores */}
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
              </CardContent>
            </Card>

            {/* Evolution Trail */}
            {evolutionTrail.length > 0 && (
              <Card className="bg-white dark:bg-[#1e293b] border-slate-200 dark:border-slate-700">
                <CardContent className="py-3 px-4">
                  <button
                    onClick={() => setShowEvolution(!showEvolution)}
                    className="flex items-center gap-2 w-full text-left"
                  >
                    <GitBranch className="size-4 text-cyan-500 dark:text-cyan-400" />
                    <span className="text-sm font-semibold text-slate-700 dark:text-slate-200 flex-1">Evolution Trail</span>
                    {showEvolution ? <ChevronDown className="size-4 text-slate-400" /> : <ChevronRight className="size-4 text-slate-400" />}
                  </button>
                  <AnimatePresence>
                    {showEvolution && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="overflow-hidden"
                      >
                        <div className="mt-3 flex flex-col gap-0 relative pr-1">
                          <div className="absolute left-[7px] top-2 bottom-2 w-px bg-slate-300 dark:bg-slate-600" />
                          {evolutionTrail.map((step, i) => {
                            const agentName = step.agent as AgentName;
                            const meta = AGENT_META[agentName] || AGENT_META.analyst;
                            return (
                              <div key={i} className="flex gap-3 relative py-2">
                                <div className={`size-3.5 rounded-full border-2 ${meta.border.replace("border-t-", "border-")} bg-white dark:bg-[#0f172a] z-10 mt-0.5 shrink-0`} />
                                <div className="min-w-0">
                                  <p className={`text-[10px] font-semibold uppercase tracking-wider ${meta.textColor}`}>
                                    {step.phase === "debate" ? "Debate" : meta.label || step.phase}
                                  </p>
                                  {step.key_changes.map((ch, j) => (
                                    <p key={j} className="text-[10px] text-slate-500 dark:text-slate-400 break-words">
                                      {ch.field}: {ch.value || ch.change}
                                    </p>
                                  ))}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </CardContent>
              </Card>
            )}

            {/* Strategy CTA — early access after estimator, full after phase complete */}
            <AnimatePresence>
              {strategiesReady && !phaseComplete && (
                <motion.div
                  key="early-cta"
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="flex flex-col gap-2"
                >
                  <Button
                    variant="outline"
                    onClick={() => router.push(`/strategies/${sessionId}`)}
                    className="w-full border-emerald-500/50 py-5 text-sm font-semibold text-emerald-400 hover:bg-emerald-500/10 hover:border-emerald-400"
                    size="lg"
                  >
                    View Strategies
                    <span className="ml-1 text-xs font-normal text-slate-400">(analysis continuing...)</span>
                    <ArrowRight className="size-4" />
                  </Button>
                </motion.div>
              )}
              {phaseComplete && (
                <motion.div
                  key="full-cta"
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
                    onClick={() => router.push(`/proposals/${sessionId}/analytics`)}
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
