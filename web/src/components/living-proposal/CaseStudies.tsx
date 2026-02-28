"use client";

import { motion } from "motion/react";
import {
  BookOpen,
  Building2,
  CheckCircle2,
  Clock,
  DollarSign,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { CaseStudy } from "@/hooks/useLiveProposal";

interface CaseStudiesProps {
  studies?: CaseStudy[];
}

export function CaseStudies({ studies }: CaseStudiesProps) {
  if (!studies || studies.length === 0) {
    return <section id="case-studies" className="scroll-mt-8" />;
  }

  return (
    <section id="case-studies" className="mb-12 scroll-mt-8">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.4 }}
      >
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white flex items-center gap-2 mb-4">
          <BookOpen className="size-5 text-teal-500" />
          Related Case Studies
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {studies.map((cs) => (
            <CaseStudyCard key={cs.id} caseStudy={cs} />
          ))}
        </div>
      </motion.div>
    </section>
  );
}

function CaseStudyCard({ caseStudy }: { caseStudy: CaseStudy }) {
  const displayFeatures = caseStudy.key_features?.slice(0, 3) ?? [];
  const displayTech = caseStudy.tech_stack?.slice(0, 5) ?? [];

  return (
    <Card className="border-gray-200 dark:border-slate-700 bg-white dark:bg-[#1e293b] shadow-sm hover:shadow-md transition-shadow">
      <CardContent className="p-4">
        <div className="flex items-start gap-3 mb-2">
          <div className="rounded-lg bg-teal-50 dark:bg-teal-500/10 p-2">
            <Building2 className="size-4 text-teal-600 dark:text-teal-400" />
          </div>
          <div className="flex-1 min-w-0">
            <h4 className="font-medium text-gray-900 dark:text-white text-sm leading-tight">
              {caseStudy.title}
            </h4>
            <Badge
              variant="outline"
              className="mt-1 text-[10px] border-gray-300 dark:border-slate-600 text-gray-500 dark:text-slate-400"
            >
              {caseStudy.domain}
            </Badge>
          </div>
        </div>

        {caseStudy.relevance_summary && (
          <p className="text-xs text-gray-500 dark:text-slate-400 mb-2">
            {caseStudy.relevance_summary}
          </p>
        )}

        {displayFeatures.length > 0 && (
          <ul className="space-y-0.5 mb-2">
            {displayFeatures.map((feature, idx) => (
              <li
                key={idx}
                className="text-[11px] text-gray-600 dark:text-slate-300 flex items-start gap-1.5"
              >
                <CheckCircle2 className="size-3 mt-0.5 shrink-0 text-emerald-500" />
                <span className="line-clamp-1">{feature}</span>
              </li>
            ))}
          </ul>
        )}

        {displayTech.length > 0 && (
          <div className="flex flex-wrap gap-1 mb-2">
            {displayTech.map((tech, idx) => (
              <Badge
                key={idx}
                variant="secondary"
                className="text-[9px] px-1.5 py-0 bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 border-0"
              >
                {tech}
              </Badge>
            ))}
          </div>
        )}

        <div className="flex items-center gap-3 pt-2 border-t border-gray-100 dark:border-slate-700 text-[10px] text-gray-500 dark:text-slate-400">
          {caseStudy.timeline_weeks && (
            <span className="flex items-center gap-1">
              <Clock className="size-3" />
              {caseStudy.timeline_weeks} wks
            </span>
          )}
          {caseStudy.budget_range && (
            <span className="flex items-center gap-1">
              <DollarSign className="size-3" />
              {caseStudy.budget_range}
            </span>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
