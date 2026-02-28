"use client";

import { motion } from "motion/react";
import { Cpu, Server, Layout, Database, Globe, Layers } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { TechnicalApproach as TechnicalApproachType } from "@/hooks/useLiveProposal";

interface TechnicalApproachProps {
  data?: TechnicalApproachType;
}

const TECH_ICONS: Record<string, typeof Server> = {
  frontend: Layout,
  backend: Server,
  database: Database,
  hosting: Globe,
  infrastructure: Layers,
};

export function TechnicalApproach({ data }: TechnicalApproachProps) {
  if (!data) return <section id="technical" className="scroll-mt-8" />;

  const tech_stack = data.tech_stack ?? {};
  const rawNotes = data.architecture_notes;
  const architecture_notes: string[] = Array.isArray(rawNotes)
    ? rawNotes
    : typeof rawNotes === "string" && rawNotes
      ? rawNotes.split(". ").filter(Boolean)
      : [];
  const modules_overview = data.modules_overview ?? [];
  const stackEntries = Object.entries(tech_stack).filter(
    ([, v]) => v && typeof v === "string",
  );

  return (
    <section id="technical" className="mb-12 scroll-mt-8">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.4 }}
      >
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white flex items-center gap-2 mb-4">
          <Cpu className="size-5 text-cyan-500" />
          Technical Approach
        </h2>

        <div className="space-y-4">
          {/* Tech Stack Grid */}
          {stackEntries.length > 0 && (
            <Card className="border-gray-200 dark:border-slate-700 bg-white dark:bg-[#1e293b] shadow-sm">
              <CardContent className="p-5">
                <p className="text-xs font-medium uppercase tracking-wide text-gray-400 dark:text-slate-500 mb-3">
                  Technology Stack
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {stackEntries.map(([key, value]) => {
                    const Icon = TECH_ICONS[key.toLowerCase()] ?? Cpu;
                    return (
                      <div
                        key={key}
                        className="rounded-lg border border-gray-100 dark:border-slate-700 bg-gray-50 dark:bg-slate-800/50 p-3"
                      >
                        <div className="flex items-center gap-2 mb-1">
                          <Icon className="size-3.5 text-gray-400 dark:text-slate-500" />
                          <p className="text-[10px] uppercase tracking-wide text-gray-400 dark:text-slate-500">
                            {key}
                          </p>
                        </div>
                        <p className="text-sm font-medium text-gray-800 dark:text-slate-200">
                          {value}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Architecture Notes */}
          {architecture_notes.length > 0 && (
            <Card className="border-gray-200 dark:border-slate-700 bg-white dark:bg-[#1e293b] shadow-sm">
              <CardContent className="p-5">
                <p className="text-xs font-medium uppercase tracking-wide text-gray-400 dark:text-slate-500 mb-3">
                  Architecture Decisions
                </p>
                <div className="space-y-2">
                  {architecture_notes.map((note, i) => (
                    <div
                      key={i}
                      className="flex items-start gap-2.5 text-sm text-gray-600 dark:text-slate-300"
                    >
                      <div className="mt-1.5 size-1.5 rounded-full bg-cyan-500 shrink-0" />
                      {note}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Modules Overview */}
          {modules_overview.length > 0 && (
            <Card className="border-gray-200 dark:border-slate-700 bg-white dark:bg-[#1e293b] shadow-sm">
              <CardContent className="p-5">
                <p className="text-xs font-medium uppercase tracking-wide text-gray-400 dark:text-slate-500 mb-3">
                  Module Architecture
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {modules_overview.map((mod, i) => (
                    <div
                      key={i}
                      className="rounded-lg border border-gray-100 dark:border-slate-700 p-3"
                    >
                      <Badge
                        variant="outline"
                        className="text-[10px] border-cyan-200 dark:border-cyan-500/30 text-cyan-700 dark:text-cyan-400 bg-cyan-50 dark:bg-cyan-500/10 mb-1.5"
                      >
                        Module {i + 1}
                      </Badge>
                      <p className="text-sm font-medium text-gray-800 dark:text-slate-200">
                        {mod.name}
                      </p>
                      {mod.description && (
                        <p className="text-xs text-gray-500 dark:text-slate-400 mt-0.5 line-clamp-2">
                          {mod.description}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </motion.div>
    </section>
  );
}
