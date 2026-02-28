"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { Briefcase, Brain, Share2, ArrowRight } from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";

const STEPS = [
  {
    icon: Briefcase,
    color: "bg-blue-100 dark:bg-blue-500/15 text-blue-600 dark:text-blue-400",
    title: "Create a Deal",
    description: "Add your client info and gather all your documents",
  },
  {
    icon: Brain,
    color: "bg-purple-100 dark:bg-purple-500/15 text-purple-600 dark:text-purple-400",
    title: "AI War Room",
    description: "Watch 3 agents analyze everything",
  },
  {
    icon: Share2,
    color: "bg-emerald-100 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400",
    title: "Share & Track",
    description: "Send an interactive proposal, track engagement",
  },
];

export default function Home() {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center bg-slate-50 dark:bg-[#0f172a] text-slate-900 dark:text-white overflow-hidden transition-colors">
      {/* Grid background (dark only) */}
      <div
        className="pointer-events-none absolute inset-0 opacity-0 dark:opacity-[0.04]"
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,255,255,.3) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.3) 1px, transparent 1px)",
          backgroundSize: "60px 60px",
        }}
      />

      {/* Theme toggle */}
      <div className="absolute top-4 right-4 z-20">
        <ThemeToggle />
      </div>

      <div className="relative z-10 flex flex-col items-center px-6">
        {/* Headline */}
        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="text-5xl font-bold tracking-tight"
        >
          dealroom.ai
        </motion.h1>
        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="mt-3 text-lg text-slate-500 dark:text-gray-400"
        >
          Stop sending PDFs. Start closing deals.
        </motion.p>

        {/* 3-step cards */}
        <div className="mt-14 flex items-center gap-4">
          {STEPS.map((step, idx) => {
            const Icon = step.icon;
            return (
              <div key={step.title} className="flex items-center gap-4">
                {idx > 0 && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.3 + idx * 0.15 }}
                  >
                    <ArrowRight className="size-5 text-slate-300 dark:text-slate-600" />
                  </motion.div>
                )}
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.25 + idx * 0.15 }}
                  className="flex w-48 flex-col items-center gap-3 rounded-xl border border-slate-200 dark:border-slate-700/60 bg-white dark:bg-[#1e293b] px-5 py-6 text-center transition-colors"
                >
                  <div className={`rounded-full p-3 ${step.color}`}>
                    <Icon className="size-6" />
                  </div>
                  <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                    {step.title}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    {step.description}
                  </p>
                </motion.div>
              </div>
            );
          })}
        </div>

        {/* CTA */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7 }}
          className="mt-12"
        >
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 rounded-full bg-emerald-600 px-8 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-500"
          >
            Get Started
            <ArrowRight className="size-4" />
          </Link>
        </motion.div>
      </div>
    </div>
  );
}
