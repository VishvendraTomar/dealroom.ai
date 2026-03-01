"use client";

import { use, useCallback, useEffect, useRef } from "react";
import { Loader2, AlertTriangle } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useLiveProposal } from "@/hooks/useLiveProposal";
import { apiFetch } from "@/lib/api";
import { ShareDialog } from "@/components/ShareDialog";
import { useState } from "react";

import {
  SectionNav,
  CoverHeader,
  ExecutiveSummary,
  AboutUs,
  ProjectUnderstanding,
  ScopeMindmap,
  ScopeConfigurator,
  TechnicalApproach,
  InvestmentSummary,
  InvestmentMobileSummary,
  TimelinePhases,
  CaseStudies,
  LivePrototype,
  DiscussionPanel,
} from "@/components/living-proposal";

// ─── Analytics Tracker ──────────────────────────────────

function useAnalyticsTracker(
  slug: string,
  wsSendSectionView?: (section: string) => void,
) {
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

  useEffect(() => {
    return () => {
      sectionTimers.current.forEach((start, id) => {
        const duration = Math.round((Date.now() - start) / 1000);
        if (duration >= 2) {
          const trackUrl = `${process.env.NEXT_PUBLIC_API_URL ?? ""}/api/p/${slug}/track`;
          const body = JSON.stringify({
            event_type: "section_view",
            event_data: { module_id: id, duration_seconds: duration },
          });
          navigator.sendBeacon(
            trackUrl,
            new Blob([body], { type: "application/json" }),
          );
        }
      });

      const totalTime = Math.round((Date.now() - pageLoadTime.current) / 1000);
      const url = `${process.env.NEXT_PUBLIC_API_URL ?? ""}/api/p/${slug}/track`;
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

// ─── Page Component ─────────────────────────────────────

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

  const [shareOpen, setShareOpen] = useState(false);
  const { observeSection } = useAnalyticsTracker(slug, sendSectionView);

  // Error state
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

  if (!proposal) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white dark:bg-[#0f172a]">
        <p className="text-gray-500 dark:text-slate-400">
          Proposal not found.
        </p>
      </div>
    );
  }

  const data = proposal;
  const originalCost = data.strategy?.total_cost ?? 0;
  const totals = data.totals ?? {
    total_cost: 0,
    timeline_weeks: 0,
    team_size: 0,
    dev_hours: 0,
    cost_breakdown: { frontend: 0, backend: 0, qa: 0, pm: 0, buffer: 0 },
  };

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

      {/* Sidebar Navigation */}
      <SectionNav />

      {/* Main Content */}
      <main className="relative z-10 ml-0 lg:ml-56 py-8 px-4 sm:px-6 lg:px-10 2xl:px-16">
        <CoverHeader
          clientName={data.client_name}
          strategy={data.strategy}
          onShareClick={() => setShareOpen(true)}
        />

        <ExecutiveSummary summary={data.executive_summary} />

        <AboutUs />

        <ProjectUnderstanding data={data.project_understanding} />

        <ScopeMindmap
          featureTree={data.feature_tree ?? []}
          projectName={data.client_name}
          totalCost={totals.total_cost}
          onFeatureClick={(featureId) => {
            const el = document.getElementById(`feature-${featureId}`);
            if (el) {
              el.scrollIntoView({ behavior: "smooth", block: "center" });
              el.classList.add("ring-2", "ring-yellow-400", "rounded-lg");
              setTimeout(() => {
                el.classList.remove("ring-2", "ring-yellow-400", "rounded-lg");
              }, 1500);
            }
          }}
        />

        {/* ── Scope + Investment: Side by Side ──────── */}
        <section id="scope" className="mb-12 scroll-mt-8">
          {/* Mobile: sticky cost summary bar */}
          <div className="md:hidden sticky top-0 z-20 mb-4">
            <InvestmentMobileSummary
              totals={totals}
              originalCost={originalCost}
            />
          </div>

          <div className="flex flex-col md:flex-row gap-6 min-w-0">
            {/* LEFT: Scope Configurator */}
            <div className="min-w-0 flex-1">
              <ScopeConfigurator
                featureTree={data.feature_tree ?? []}
                togglingFeature={togglingFeature}
                lastToggledId={lastToggledId}
                lastImpactNote={lastImpactNote}
                lastToggleEnabled={lastToggleEnabled}
                onToggle={toggleFeature}
                observeSection={observeSection}
              />
            </div>

            {/* RIGHT: Investment Summary — sticky */}
            <div className="hidden md:block w-[380px] shrink-0">
              <div id="investment" className="sticky top-20 scroll-mt-8">
                <InvestmentSummary
                  totals={totals}
                  originalCost={originalCost}
                />
              </div>
            </div>
          </div>
        </section>

        <TechnicalApproach data={data.technical_approach} />

        <TimelinePhases
          phases={data.timeline_phases}
          totalWeeks={totals.timeline_weeks}
        />

        <LivePrototype
          prototypeScreens={data.prototype_screens ?? []}
          prototypeConfig={data.prototype_config ?? {}}
          featureTree={data.feature_tree ?? []}
          clientName={data.client_name}
        />

        <CaseStudies studies={data.case_studies} />

        {/* Footer spacing */}
        <div className="h-24" />
      </main>

      {/* Discussion FAB + slide-out panel */}
      <DiscussionPanel
        discussions={discussions}
        discussing={discussing}
        onSend={sendMessage}
      />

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
