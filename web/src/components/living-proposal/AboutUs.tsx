"use client";

import { motion } from "motion/react";
import { Building2, Award, Zap } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

const COMPANY = {
  name: "dealroom.ai",
  tagline: "AI-Powered Presales Automation",
  description:
    "We transform static RFP-to-proposal workflows into interactive, intelligent experiences. Our AI-driven platform analyzes requirements, generates proposals, and delivers interactive deliverables that clients can explore and customize in real-time.",
  specialties: [
    "AI/ML Solutions",
    "Full-Stack Development",
    "Cloud Architecture",
    "Mobile Applications",
    "Enterprise Integration",
  ],
  tech_capabilities: [
    "React / Next.js",
    "Python / FastAPI",
    "AWS / GCP / Azure",
    "PostgreSQL / MongoDB",
    "React Native / Flutter",
  ],
  key_stats: [
    { label: "Projects Delivered", value: "200+" },
    { label: "Client Retention", value: "95%" },
    { label: "Avg. Delivery Speed", value: "30% faster" },
    { label: "Team Members", value: "50+" },
  ],
  certifications: ["ISO 27001", "SOC 2 Type II", "AWS Advanced Partner"],
};

export function AboutUs() {
  return (
    <section id="about-us" className="mb-12 scroll-mt-8">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.4 }}
      >
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white flex items-center gap-2 mb-4">
          <Building2 className="size-5 text-indigo-500" />
          About Us
        </h2>

        <Card className="border-gray-200 dark:border-slate-700 bg-white dark:bg-[#1e293b] shadow-sm">
          <CardContent className="p-6 space-y-6">
            {/* Description */}
            <p className="text-sm leading-relaxed text-gray-600 dark:text-slate-300">
              {COMPANY.description}
            </p>

            {/* Stats */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {COMPANY.key_stats.map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-lg border border-gray-100 dark:border-slate-700 bg-gray-50 dark:bg-slate-800/50 p-3 text-center"
                >
                  <p className="text-lg font-bold text-gray-900 dark:text-white">
                    {stat.value}
                  </p>
                  <p className="text-[11px] text-gray-500 dark:text-slate-400">
                    {stat.label}
                  </p>
                </div>
              ))}
            </div>

            {/* Specialties + Tech */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-gray-400 dark:text-slate-500 flex items-center gap-1.5 mb-2">
                  <Zap className="size-3.5" />
                  Specialties
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {COMPANY.specialties.map((s) => (
                    <Badge
                      key={s}
                      variant="outline"
                      className="text-[11px] border-gray-200 dark:border-slate-600 text-gray-600 dark:text-slate-300"
                    >
                      {s}
                    </Badge>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-gray-400 dark:text-slate-500 flex items-center gap-1.5 mb-2">
                  <Award className="size-3.5" />
                  Certifications
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {COMPANY.certifications.map((c) => (
                    <Badge
                      key={c}
                      variant="outline"
                      className="text-[11px] border-emerald-200 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/10"
                    >
                      {c}
                    </Badge>
                  ))}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </section>
  );
}
