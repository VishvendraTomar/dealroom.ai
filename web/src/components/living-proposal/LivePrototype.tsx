"use client";

import { useCallback, useMemo, useState } from "react";
import { motion } from "motion/react";
import { Smartphone, Monitor, Shield } from "lucide-react";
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

interface AppInfo {
  app_id: string;
  app_name: string;
  app_type: "mobile" | "web" | "admin";
}

const APP_TYPE_ICON: Record<string, typeof Smartphone> = {
  mobile: Smartphone,
  web: Monitor,
  admin: Shield,
};

export function LivePrototype({
  prototypeScreens,
  prototypeConfig,
  featureTree,
  clientName,
}: LivePrototypeProps) {
  // Detect distinct apps from the feature tree
  const apps = useMemo<AppInfo[]>(() => {
    const seen = new Map<string, AppInfo>();
    for (const mod of featureTree) {
      const appId = mod.app_id || "main";
      if (!seen.has(appId)) {
        seen.set(appId, {
          app_id: appId,
          app_name: mod.app_name || "Main App",
          app_type: mod.app_type || "mobile",
        });
      }
    }
    return Array.from(seen.values());
  }, [featureTree]);

  const isMultiApp = apps.length > 1;

  const [selectedAppId, setSelectedAppId] = useState<string>(apps[0]?.app_id || "main");
  // Fallback mode for single-app: mobile/web toggle
  const [mode, setMode] = useState<"mobile" | "web">("mobile");
  const [hasInteracted, setHasInteracted] = useState(false);
  const handleFirstInteraction = useCallback(() => setHasInteracted(true), []);

  const enabledFeatureIds = useMemo(() => {
    const ids = new Set<string>();
    for (const mod of featureTree) {
      for (const feat of mod.features) {
        if (feat.enabled) ids.add(feat.feature_id);
      }
    }
    return ids;
  }, [featureTree]);

  // Filter screens for the selected app
  const filteredScreens = useMemo(() => {
    if (!isMultiApp) return prototypeScreens;
    return prototypeScreens.filter(
      (s) => (s.app_id || "main") === selectedAppId,
    );
  }, [prototypeScreens, selectedAppId, isMultiApp]);

  // Get current app info
  const currentApp = apps.find((a) => a.app_id === selectedAppId) || apps[0];
  const usePhoneFrame = isMultiApp
    ? currentApp?.app_type === "mobile"
    : mode === "mobile";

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
            {isMultiApp ? (
              /* Multi-app selector tabs */
              <div className="flex items-center gap-2 mb-4">
                <div className="flex items-center rounded-lg border border-gray-200 dark:border-slate-700 p-0.5">
                  {apps.map((app) => {
                    const Icon = APP_TYPE_ICON[app.app_type] || Smartphone;
                    const isActive = app.app_id === selectedAppId;
                    return (
                      <button
                        key={app.app_id}
                        onClick={() => setSelectedAppId(app.app_id)}
                        className={`flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                          isActive
                            ? "bg-blue-600 text-white"
                            : "text-gray-500 dark:text-slate-400 hover:text-gray-700 dark:hover:text-slate-300"
                        }`}
                      >
                        <Icon className="size-3.5" />
                        {app.app_name}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              /* Single-app: mobile/web toggle */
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
            )}

            {usePhoneFrame ? (
              <PrototypeRenderer
                config={{
                  screens: filteredScreens,
                  ...prototypeConfig,
                }}
                enabledFeatureIds={enabledFeatureIds}
                variant="mobile"
                onFirstInteraction={handleFirstInteraction}
              />
            ) : (
              <div className="w-full">
                <WebPrototypeRenderer
                  config={{
                    screens: filteredScreens,
                    ...prototypeConfig,
                  }}
                  enabledFeatureIds={enabledFeatureIds}
                  appName={isMultiApp ? currentApp?.app_name || clientName : clientName}
                />
              </div>
            )}

            {!hasInteracted && (
              <p className="text-center text-xs text-gray-400 dark:text-slate-500 mt-3 animate-pulse">
                Tap elements to navigate through the app
              </p>
            )}
          </CardContent>
        </Card>
      </motion.div>
    </section>
  );
}
