"use client";

import { useMemo } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Package,
  Lock,
  CheckCircle2,
  AlertTriangle,
  Smartphone,
  Monitor,
  Shield,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Switch } from "@/components/ui/switch";
import type { Module, Feature } from "@/hooks/useLiveProposal";

interface ScopeConfiguratorProps {
  featureTree: Module[];
  togglingFeature: string | null;
  lastToggledId: string | null;
  lastImpactNote: string | null;
  lastToggleEnabled: boolean;
  onToggle: (featureId: string, enabled: boolean) => void;
  observeSection?: (
    el: HTMLElement | null,
    moduleId: string,
    moduleName: string,
  ) => void;
}

const PRIORITY_STYLE: Record<string, string> = {
  must: "bg-emerald-100 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/30",
  should:
    "bg-blue-100 dark:bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-200 dark:border-blue-500/30",
  could:
    "bg-gray-100 dark:bg-slate-700 text-gray-600 dark:text-slate-400 border-gray-200 dark:border-slate-600",
  wont: "bg-red-100 dark:bg-red-500/10 text-red-600 dark:text-red-400 border-red-200 dark:border-red-500/30",
};

const APP_TYPE_ICON: Record<string, typeof Smartphone> = {
  mobile: Smartphone,
  web: Monitor,
  admin: Shield,
};

function featureCost(f: Feature): number {
  const totalHours = f.hours_frontend + f.hours_backend + (f.hours_integration ?? 0);
  return totalHours * 20;
}

function moduleCost(mod: Module): number {
  return mod.features
    .filter((f) => f.enabled)
    .reduce((sum, f) => sum + featureCost(f), 0);
}

function enabledCount(mod: Module): number {
  return mod.features.filter((f) => f.enabled).length;
}

interface AppGroup {
  app_id: string;
  app_name: string;
  app_type: string;
  modules: Module[];
  totalCost: number;
}

export function ScopeConfigurator({
  featureTree,
  togglingFeature,
  lastToggledId,
  lastImpactNote,
  lastToggleEnabled,
  onToggle,
  observeSection,
}: ScopeConfiguratorProps) {
  // Group modules by app_id
  const appGroups = useMemo<AppGroup[]>(() => {
    const groupMap = new Map<string, AppGroup>();

    for (const mod of featureTree) {
      const appId = mod.app_id || "main";
      const existing = groupMap.get(appId);
      if (existing) {
        existing.modules.push(mod);
        existing.totalCost += moduleCost(mod);
      } else {
        groupMap.set(appId, {
          app_id: appId,
          app_name: mod.app_name || "Main App",
          app_type: mod.app_type || "mobile",
          modules: [mod],
          totalCost: moduleCost(mod),
        });
      }
    }

    return Array.from(groupMap.values());
  }, [featureTree]);

  const isMultiApp = appGroups.length > 1;

  return (
    <div>
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.4 }}
      >
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white flex items-center gap-2 mb-1">
          <Package className="size-5 text-violet-500" />
          Scope & Features
        </h2>
        <p className="text-sm text-gray-400 dark:text-slate-500 mb-4">
          Toggle features on/off to see cost updates in real-time.
        </p>

        <Card className="border-gray-200 dark:border-slate-700 bg-white dark:bg-[#1e293b] shadow-sm">
          <CardContent className="p-5">
            {isMultiApp ? (
              <div className="space-y-5">
                {appGroups.map((group) => {
                  const AppIcon = APP_TYPE_ICON[group.app_type] || Smartphone;
                  return (
                    <div key={group.app_id}>
                      {/* App header */}
                      <div className="flex items-center justify-between mb-2.5">
                        <div className="flex items-center gap-2">
                          <AppIcon className="size-4 text-gray-500 dark:text-slate-400" />
                          <span className="text-sm font-semibold text-gray-900 dark:text-white">
                            {group.app_name}
                          </span>
                        </div>
                        <span className="text-xs font-mono text-gray-500 dark:text-slate-400">
                          ${group.totalCost.toLocaleString()}
                        </span>
                      </div>
                      <ModuleAccordion
                        modules={group.modules}
                        togglingFeature={togglingFeature}
                        lastToggledId={lastToggledId}
                        lastImpactNote={lastImpactNote}
                        lastToggleEnabled={lastToggleEnabled}
                        onToggle={onToggle}
                        observeSection={observeSection}
                      />
                    </div>
                  );
                })}
              </div>
            ) : (
              <ModuleAccordion
                modules={featureTree}
                togglingFeature={togglingFeature}
                lastToggledId={lastToggledId}
                lastImpactNote={lastImpactNote}
                lastToggleEnabled={lastToggleEnabled}
                onToggle={onToggle}
                observeSection={observeSection}
              />
            )}
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}

function ModuleAccordion({
  modules,
  togglingFeature,
  lastToggledId,
  lastImpactNote,
  lastToggleEnabled,
  onToggle,
  observeSection,
}: {
  modules: Module[];
  togglingFeature: string | null;
  lastToggledId: string | null;
  lastImpactNote: string | null;
  lastToggleEnabled: boolean;
  onToggle: (featureId: string, enabled: boolean) => void;
  observeSection?: (
    el: HTMLElement | null,
    moduleId: string,
    moduleName: string,
  ) => void;
}) {
  return (
    <Accordion
      type="multiple"
      defaultValue={
        [modules[0]?.module_id].filter(Boolean) as string[]
      }
      className="space-y-2"
    >
      {modules.map((mod) => (
        <AccordionItem
          key={mod.module_id}
          value={mod.module_id}
          className="rounded-lg overflow-hidden border border-gray-200 dark:border-slate-700"
          ref={(el: HTMLDivElement | null) =>
            observeSection?.(el, mod.module_id, mod.module_name)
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
                  isToggling={togglingFeature !== null}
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
                    onToggle(feat.feature_id, enabled)
                  }
                />
              ))}
            </div>
          </AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  );
}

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
    <div id={`feature-${feature.feature_id}`} className="transition-all duration-300">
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
