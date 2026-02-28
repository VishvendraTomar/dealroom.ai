"use client";

import { motion } from "motion/react";
import { Lightbulb } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

interface ExecutiveSummaryProps {
  summary?: string;
}

export function ExecutiveSummary({ summary }: ExecutiveSummaryProps) {
  const paragraphs = summary ? summary.split("\n\n").filter(Boolean) : [];

  if (paragraphs.length === 0) {
    return <section id="executive-summary" className="scroll-mt-8" />;
  }

  return (
    <section id="executive-summary" className="mb-12 scroll-mt-8">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.4 }}
      >
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white flex items-center gap-2 mb-4">
          <Lightbulb className="size-5 text-amber-500" />
          Executive Summary
        </h2>

        <Card className="border-gray-200 dark:border-slate-700 bg-white dark:bg-[#1e293b] shadow-sm">
          <CardContent className="p-6">
            <div className="space-y-4">
              {paragraphs.map((p, i) => (
                <p
                  key={i}
                  className="text-sm leading-relaxed text-gray-600 dark:text-slate-300"
                >
                  {p}
                </p>
              ))}
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </section>
  );
}
