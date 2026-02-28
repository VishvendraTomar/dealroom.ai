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
  enabled: boolean;
  locked: boolean;
  impact_if_removed: string;
  impact_if_added: string;
}

export interface Module {
  module_id: string;
  module_name: string;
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
}

export interface Totals {
  total_cost: number;
  timeline_weeks: number;
  team_size: number;
  dev_hours: number;
  cost_breakdown: CostBreakdown;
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
  props?: Record<string, unknown>;
}

export interface WinProbability {
  score: number;
  factors: Record<string, number>;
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
  budget_scenarios?: BudgetScenario[];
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

  // Toggle feature
  const toggleFeature = useCallback(
    async (featureId: string, enabled: boolean) => {
      setTogglingFeature(featureId);
      setLastImpactNote(null);
      setLastToggledId(null);
      if (impactTimer.current) clearTimeout(impactTimer.current);

      try {
        const result = await apiFetch<{
          totals: Totals;
          feature_tree: Module[];
          impact_note: string;
          prototype_screens: PrototypeScreen[];
        }>(`/api/p/${slug}/toggle`, {
          method: "POST",
          body: JSON.stringify({ feature_id: featureId, enabled }),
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
      } finally {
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
