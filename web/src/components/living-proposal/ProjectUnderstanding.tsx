"use client";

import { motion } from "motion/react";
import { ClipboardList, ShieldCheck, AlertTriangle } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { ProjectUnderstanding as ProjectUnderstandingType } from "@/hooks/useLiveProposal";

interface ProjectUnderstandingProps {
  data?: ProjectUnderstandingType;
}

const PRIORITY_DOT: Record<string, string> = {
  must: "bg-emerald-500",
  should: "bg-blue-500",
  could: "bg-gray-400",
  wont: "bg-red-400",
};

const SEVERITY_STYLE: Record<string, string> = {
  high: "border-red-200 dark:border-red-500/30 bg-red-50 dark:bg-red-500/10 text-red-700 dark:text-red-400",
  medium:
    "border-amber-200 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-400",
  low: "border-gray-200 dark:border-slate-600 bg-gray-50 dark:bg-slate-800 text-gray-600 dark:text-slate-400",
};

function getReqText(req: { description?: string; text?: string; name?: string }): string {
  return req?.description || req?.text || req?.name || String(req ?? "");
}

function getRiskText(risk: { message?: string; description?: string; text?: string; name?: string }): string {
  return risk?.description || risk?.text || risk?.message || String(risk ?? "");
}

export function ProjectUnderstanding({ data }: ProjectUnderstandingProps) {
  const requirements_summary = data?.requirements_summary ?? [];
  const compliance_needs = data?.compliance_needs ?? [];
  const risks = data?.risks ?? [];

  const hasContent =
    requirements_summary.length > 0 ||
    compliance_needs.length > 0 ||
    risks.length > 0;

  return (
    <section id="understanding" className="mb-12 scroll-mt-8">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.4 }}
      >
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white flex items-center gap-2 mb-4">
          <ClipboardList className="size-5 text-blue-500" />
          Project Understanding
        </h2>

        {!hasContent && (
          <Card className="border-gray-200 dark:border-slate-700 bg-white dark:bg-[#1e293b] shadow-sm">
            <CardContent className="p-5">
              <p className="text-sm text-gray-400 dark:text-slate-500">
                Requirements and compliance details will appear here once the
                analysis is complete.
              </p>
            </CardContent>
          </Card>
        )}

        <div className="space-y-4">
          {/* Requirements */}
          {requirements_summary.length > 0 && (
            <Card className="border-gray-200 dark:border-slate-700 bg-white dark:bg-[#1e293b] shadow-sm">
              <CardContent className="p-5">
                <p className="text-xs font-medium uppercase tracking-wide text-gray-400 dark:text-slate-500 mb-3">
                  Key Requirements
                  {data?.requirements_count
                    ? ` (${data.requirements_count} total)`
                    : ""}
                </p>
                <div className="space-y-2">
                  {requirements_summary.map((req, i) => (
                    <div key={i} className="flex items-start gap-2.5">
                      <div
                        className={`mt-1.5 size-2 rounded-full shrink-0 ${PRIORITY_DOT[req.priority ?? "should"] ?? "bg-gray-400"}`}
                      />
                      <p className="text-sm text-gray-700 dark:text-slate-300 leading-relaxed">
                        {getReqText(req)}
                      </p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Compliance + Risks row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Compliance */}
            {compliance_needs.length > 0 && (
              <Card className="border-gray-200 dark:border-slate-700 bg-white dark:bg-[#1e293b] shadow-sm">
                <CardContent className="p-5">
                  <p className="text-xs font-medium uppercase tracking-wide text-gray-400 dark:text-slate-500 mb-3 flex items-center gap-1.5">
                    <ShieldCheck className="size-3.5" />
                    Compliance
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {compliance_needs.map((c, i) => {
                      const label = typeof c === "string" ? c : c.standard;
                      return (
                        <Badge
                          key={i}
                          variant="outline"
                          className="text-xs border-blue-200 dark:border-blue-500/30 bg-blue-50 dark:bg-blue-500/10 text-blue-700 dark:text-blue-400"
                        >
                          {label}
                        </Badge>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Risks */}
            {risks.length > 0 && (
              <Card className="border-gray-200 dark:border-slate-700 bg-white dark:bg-[#1e293b] shadow-sm">
                <CardContent className="p-5">
                  <p className="text-xs font-medium uppercase tracking-wide text-gray-400 dark:text-slate-500 mb-3 flex items-center gap-1.5">
                    <AlertTriangle className="size-3.5" />
                    Identified Risks
                  </p>
                  <div className="space-y-2">
                    {risks.slice(0, 4).map((risk, i) => (
                      <div
                        key={i}
                        className={`rounded-md border px-3 py-2 text-xs ${SEVERITY_STYLE[risk.severity] ?? SEVERITY_STYLE.low}`}
                      >
                        {getRiskText(risk)}
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </motion.div>
    </section>
  );
}
