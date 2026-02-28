"use client";

import { useMemo, useState } from "react";
import { motion } from "motion/react";
import { Smartphone, Monitor } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { PrototypeRenderer } from "@/components/prototype/PrototypeRenderer";
import { WebPrototypeRenderer } from "@/components/prototype/WebPrototypeRenderer";
import type { PrototypeScreen, Module } from "@/hooks/useLiveProposal";

interface LivePrototypeProps {
  prototypeScreens: PrototypeScreen[];
  prototypeConfig: Record<string, unknown>;
  featureTree: Module[];
  clientName: string;
}

export function LivePrototype({
  prototypeScreens,
  prototypeConfig,
  featureTree,
  clientName,
}: LivePrototypeProps) {
  const [mode, setMode] = useState<"mobile" | "web">("mobile");

  const enabledFeatureIds = useMemo(() => {
    const ids = new Set<string>();
    for (const mod of featureTree) {
      for (const feat of mod.features) {
        if (feat.enabled) ids.add(feat.feature_id);
      }
    }
    return ids;
  }, [featureTree]);

  return (
    <section id="prototype" className="mb-12 scroll-mt-8">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.4 }}
      >
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white flex items-center gap-2 mb-4">
          <Smartphone className="size-5 text-rose-500" />
          Live Prototype
        </h2>

        <Card className="border-gray-200 dark:border-slate-700 bg-white dark:bg-[#1e293b] shadow-sm">
          <CardContent className="flex flex-col items-center py-6 px-5">
            {/* Mode toggle */}
            <div className="flex items-center gap-2 mb-4">
              <div className="flex items-center rounded-lg border border-gray-200 dark:border-slate-700 p-0.5">
                <button
                  onClick={() => setMode("mobile")}
                  className={`flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                    mode === "mobile"
                      ? "bg-blue-600 text-white"
                      : "text-gray-500 dark:text-slate-400 hover:text-gray-700 dark:hover:text-slate-300"
                  }`}
                >
                  <Smartphone className="size-3.5" />
                  Mobile
                </button>
                <button
                  onClick={() => setMode("web")}
                  className={`flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                    mode === "web"
                      ? "bg-blue-600 text-white"
                      : "text-gray-500 dark:text-slate-400 hover:text-gray-700 dark:hover:text-slate-300"
                  }`}
                >
                  <Monitor className="size-3.5" />
                  Web
                </button>
              </div>
            </div>

            {mode === "mobile" ? (
              <PrototypeRenderer
                config={{
                  screens: prototypeScreens,
                  ...prototypeConfig,
                }}
                enabledFeatureIds={enabledFeatureIds}
                variant="mobile"
              />
            ) : (
              <div className="w-full">
                <WebPrototypeRenderer
                  config={{
                    screens: prototypeScreens,
                    ...prototypeConfig,
                  }}
                  enabledFeatureIds={enabledFeatureIds}
                  appName={clientName}
                />
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>
    </section>
  );
}
