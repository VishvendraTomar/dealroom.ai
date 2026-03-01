"use client";

import { motion } from "motion/react";
import { Building2, Award, Zap } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

const COMPANY = {
  name: "GeekyAnts",
  tagline: "Design-Driven Product Development",
  description:
    "GeekyAnts is a product development studio that builds web and mobile applications for startups and enterprises. With deep expertise in React Native, Next.js, and cloud-native architectures, we transform ideas into production-grade digital products with a focus on design quality and engineering excellence.",
  specialties: [
    "React Native & Cross-Platform Mobile",
    "Next.js & React Web Applications",
    "Cloud Architecture (AWS/GCP)",
    "AI/ML Integration",
    "Enterprise Solutions",
    "UI/UX Design Systems",
  ],
  tech_capabilities: [
    "React / Next.js",
    "React Native / Flutter",
    "Node.js / Python / Go",
    "AWS / GCP / Azure",
    "PostgreSQL / MongoDB / Redis",
    "AI/ML / LangChain",
  ],
  key_stats: [
    { label: "Projects Delivered", value: "500+" },
    { label: "Years in Business", value: "18+" },
    { label: "Team Members", value: "400+" },
    { label: "Countries Served", value: "20+" },
  ],
  certifications: ["ISO 27001", "SOC 2 Type II", "AWS Advanced Partner", "Google Cloud Partner"],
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
