"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { apiFetch } from "@/lib/api";
import { createReconnectingWS } from "@/lib/ws";

// ─── Types ──────────────────────────────────────────────

export interface Feature {
  feature_id: string;
  name: string;
  priority: "must" | "should" | "could" | "wont";
  hours_frontend: number;
  hours_backend: number;
  hours_integration?: number;
  enabled: boolean;
  locked: boolean;
  impact_if_removed: string;
  impact_if_added: string;
}

export interface Module {
  module_id: string;
  module_name: string;
  app_id?: string;
  app_name?: string;
  app_type?: "mobile" | "web" | "admin";
  features: Feature[];
}

export interface CostBreakdown {
  development: number;
  qa: number;
  ba: number;
  tech_lead: number;
  deployment: number;
  documentation: number;
  uat: number;
  devops: number;
  buffer: number;
  frontend?: number;
  backend?: number;
  pm?: number;
  [key: string]: number | undefined;
}

export interface TeamComposition {
  frontend: number;
  backend: number;
  qa: number;
  pm: number;
}

export interface Totals {
  total_cost: number;
  timeline_weeks: number;
  team_size: number;
  dev_hours: number;
  cost_breakdown: CostBreakdown;
  team_composition?: TeamComposition;
}

export interface Strategy {
  name: string;
  total_cost: number;
  timeline_weeks: number;
  team_size: number;
  [key: string]: unknown;
}

export interface DiscussionMessage {
  sender: "client" | "ai";
  message: string;
  ai_response?: string;
  created_at?: string;
}

export interface PrototypeScreen {
  id: string;
  template: string;
  feature_id?: string | null;
  enabled?: boolean;
  app_id?: string;
  props?: Record<string, unknown>;
}

export interface WinProbability {
  score: number;
  factors: Record<string, number>;
}

export interface CaseStudy {
  id: string;
  title: string;
  domain: string;
  relevance_summary?: string;
  key_features?: string[];
  tech_stack?: string[];
  budget_range?: string;
  timeline_weeks?: number;
}

export interface Requirement {
  description?: string;
  text?: string;
  name?: string;
  id?: string;
  priority?: string;
  category?: string;
  type?: string;
  [key: string]: unknown;
}

export interface ComplianceNeed {
  standard: string;
  requirements?: string[];
  details?: string;
  [key: string]: unknown;
}

export interface Risk {
  description?: string;
  text?: string;
  message?: string;
  severity: string;
  id?: string;
  page_ref?: number;
  [key: string]: unknown;
}

export interface ProjectUnderstanding {
  requirements_count?: number;
  requirements_summary?: Requirement[];
  compliance_needs?: ComplianceNeed[];
  risks?: Risk[];
  [key: string]: unknown;
}

export interface TechnicalApproach {
  tech_stack: Record<string, string>;
  architecture_notes: string | string[];
  modules_overview: { name: string; description: string }[];
}

export interface TimelinePhase {
  phase: string;
  weeks: number;
  features: string[];
}

export interface BudgetScenario {
  budget: number;
  removed_features: string[];
  removed_feature_names: string[];
  savings: number;
  pros: string[];
  cons: string[];
  risk_assessment: string;
}

export interface KeyFactor {
  category: string;
  factors: string[];
}


export interface ProposalData {
  client_name: string;
  slug: string;
  proposal_id?: string;
  strategy_key: string;
  strategy: Strategy;
  feature_tree: Module[];
  totals: Totals;
  prototype_config: Record<string, unknown>;
  prototype_screens: PrototypeScreen[];
  confidence_scores: Record<string, number>;
  discussions: DiscussionMessage[];
  win_probability?: WinProbability | null;
  devils_advocate?: Record<string, unknown> | null;
  case_studies?: CaseStudy[];
  executive_summary?: string;
  project_understanding?: ProjectUnderstanding;
  technical_approach?: TechnicalApproach;
  timeline_phases?: TimelinePhase[];
  budget_scenarios?: BudgetScenario[];
  key_factors?: KeyFactor[];
}

// ─── Hook ───────────────────────────────────────────────

export function useLiveProposal(slug: string) {
  const [proposal, setProposal] = useState<ProposalData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [togglingFeature, setTogglingFeature] = useState<string | null>(null);
  const [lastToggledId, setLastToggledId] = useState<string | null>(null);
  const [lastImpactNote, setLastImpactNote] = useState<string | null>(null);
  const [lastToggleEnabled, setLastToggleEnabled] = useState<boolean>(true);
  const [discussions, setDiscussions] = useState<DiscussionMessage[]>([]);
  const [discussing, setDiscussing] = useState(false);
  const [applyingScenario, setApplyingScenario] = useState(false);
  const [appliedScenarioIdx, setAppliedScenarioIdx] = useState<number | null>(null);
  const impactTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const wsRef = useRef<{ close: () => void; send: (d: Record<string, unknown>) => void } | null>(null);
  const togglingRef = useRef(false); // Serialization guard — prevents concurrent toggles

  // WebSocket connection + heartbeat
  useEffect(() => {
    const ws = createReconnectingWS(
      `/ws/proposal/${slug}/client`,
      () => {}, // Client doesn't need to handle incoming messages
    );
    wsRef.current = ws;

    // Heartbeat every 10 seconds
    const hb = setInterval(() => {
      ws.send({ event: "ping" });
    }, 10000);

    return () => {
      clearInterval(hb);
      ws.close();
      wsRef.current = null;
    };
  }, [slug]);

  // Send section_view via WebSocket (called by IntersectionObserver in the page)
  const sendSectionView = useCallback((sectionName: string) => {
    wsRef.current?.send({ event: "section_view", section: sectionName });
  }, []);

  // Fetch proposal on mount
  useEffect(() => {
    async function load() {
      try {
        const data = await apiFetch<ProposalData>(`/api/p/${slug}`);
        setProposal(data);
        setDiscussions(data.discussions || []);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load proposal");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [slug]);

  // Toggle feature — optimistic update + serialized to prevent race conditions
  const toggleFeature = useCallback(
    async (featureId: string, enabled: boolean) => {
      // Serialize: drop the request if another toggle is already in-flight.
      if (togglingRef.current) return;

      try {
        togglingRef.current = true;
        setTogglingFeature(featureId);
        setLastImpactNote(null);
        setLastToggledId(null);
        if (impactTimer.current) clearTimeout(impactTimer.current);

        // Optimistic update: flip the feature locally for instant UI feedback.
        setProposal((prev) => {
          if (!prev) return prev;
          return {
            ...prev,
            feature_tree: prev.feature_tree.map((mod) => ({
              ...mod,
              features: mod.features.map((f) =>
                f.feature_id === featureId ? { ...f, enabled } : f
              ),
            })),
          };
        });
        const result = await apiFetch<{
          totals: Totals;
          feature_tree: Module[];
          impact_note: string;
          prototype_screens: PrototypeScreen[];
        }>(`/api/p/${slug}/toggle`, {
          method: "POST",
          body: JSON.stringify({ feature_id: featureId, enabled }),
        });

        // Replace with authoritative backend state (includes cascades + recalculated totals)
        setProposal((prev) =>
          prev
            ? {
                ...prev,
                feature_tree: result.feature_tree,
                totals: result.totals,
                prototype_screens: result.prototype_screens ?? prev.prototype_screens,
              }
            : prev
        );

        if (result.impact_note) {
          setLastToggledId(featureId);
          setLastImpactNote(result.impact_note);
          setLastToggleEnabled(enabled);
          impactTimer.current = setTimeout(() => {
            setLastImpactNote(null);
            setLastToggledId(null);
          }, 5000);
        }
      } catch (err) {
        console.error("Toggle failed:", err);
        // Revert optimistic update on failure
        setProposal((prev) => {
          if (!prev) return prev;
          return {
            ...prev,
            feature_tree: prev.feature_tree.map((mod) => ({
              ...mod,
              features: mod.features.map((f) =>
                f.feature_id === featureId ? { ...f, enabled: !enabled } : f
              ),
            })),
          };
        });
      } finally {
        togglingRef.current = false;
        setTogglingFeature(null);
      }
    },
    [slug]
  );

  // Send discussion message
  const sendMessage = useCallback(
    async (message: string) => {
      setDiscussing(true);
      const clientMsg: DiscussionMessage = { sender: "client", message };
      setDiscussions((prev) => [...prev, clientMsg]);

      try {
        const result = await apiFetch<{ sender: string; message: string }>(
          `/api/p/${slug}/discuss`,
          { method: "POST", body: JSON.stringify({ message }) }
        );
        const aiMsg: DiscussionMessage = { sender: "ai", message: result.message };
        setDiscussions((prev) => [...prev, aiMsg]);
      } catch {
        const errMsg: DiscussionMessage = {
          sender: "ai",
          message: "Sorry, I could not process your question. Please try again.",
        };
        setDiscussions((prev) => [...prev, errMsg]);
      } finally {
        setDiscussing(false);
      }
    },
    [slug]
  );

  // Apply budget scenario
  const applyScenario = useCallback(
    async (index: number, disabledFeatureIds: string[]) => {
      setApplyingScenario(true);
      try {
        const result = await apiFetch<{
          totals: Totals;
          feature_tree: Module[];
          prototype_screens: PrototypeScreen[];
          applied_count: number;
        }>(`/api/p/${slug}/apply-scenario`, {
          method: "POST",
          body: JSON.stringify({ disabled_feature_ids: disabledFeatureIds }),
        });

        setProposal((prev) =>
          prev
            ? {
                ...prev,
                feature_tree: result.feature_tree,
                totals: result.totals,
                prototype_screens: result.prototype_screens ?? prev.prototype_screens,
              }
            : prev
        );
        setAppliedScenarioIdx(index);
      } catch (err) {
        console.error("Apply scenario failed:", err);
      } finally {
        setApplyingScenario(false);
      }
    },
    [slug]
  );

  // Clear impact note
  const clearImpactNote = useCallback(() => {
    setLastImpactNote(null);
    setLastToggledId(null);
    if (impactTimer.current) clearTimeout(impactTimer.current);
  }, []);

  // Cleanup timer
  useEffect(() => {
    return () => {
      if (impactTimer.current) clearTimeout(impactTimer.current);
    };
  }, []);

  return {
    proposal,
    loading,
    error,
    toggleFeature,
    togglingFeature,
    lastToggledId,
    lastImpactNote,
    lastToggleEnabled,
    clearImpactNote,
    discussions,
    sendMessage,
    discussing,
    sendSectionView,
    applyScenario,
    applyingScenario,
    appliedScenarioIdx,
  };
}
