"use client";

import { use, useMemo } from "react";
import { Loader2, AlertTriangle } from "lucide-react";

import { useLiveProposal } from "@/hooks/useLiveProposal";
import { WebPrototypeRenderer } from "@/components/prototype/WebPrototypeRenderer";

export default function PrototypeWebPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = use(params);
  const { proposal, loading, error } = useLiveProposal(slug);

  const enabledFeatureIds = useMemo(() => {
    if (!proposal?.feature_tree) return new Set<string>();
    const ids = new Set<string>();
    for (const mod of proposal.feature_tree) {
      for (const feat of mod.features) {
        if (feat.enabled) ids.add(feat.feature_id);
      }
    }
    return ids;
  }, [proposal?.feature_tree]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <Loader2 className="size-8 animate-spin text-blue-600" />
      </div>
    );
  }

  if (error && !proposal) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <div className="flex flex-col items-center gap-3 text-center">
          <AlertTriangle className="size-8 text-amber-500" />
          <p className="text-sm text-gray-500">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100 p-8">
      <div className="mx-auto max-w-6xl">
        <WebPrototypeRenderer
          config={{
            screens: proposal?.prototype_screens ?? [],
            ...(proposal?.prototype_config as Record<string, unknown>),
          }}
          enabledFeatureIds={enabledFeatureIds}
          appName={proposal?.client_name ?? "App Preview"}
        />
      </div>
    </div>
  );
}
