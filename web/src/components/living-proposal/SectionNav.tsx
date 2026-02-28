"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  FileText,
  Lightbulb,
  Building2,
  ClipboardList,
  Package,
  Cpu,
  DollarSign,
  PiggyBank,
  AlertTriangle,
  CalendarDays,
  BookOpen,
  Smartphone,
} from "lucide-react";

const SECTIONS = [
  { id: "cover", label: "Overview", icon: FileText },
  { id: "executive-summary", label: "Executive Summary", icon: Lightbulb },
  { id: "about-us", label: "About Us", icon: Building2 },
  { id: "understanding", label: "Project Understanding", icon: ClipboardList },
  { id: "scope", label: "Scope & Features", icon: Package },
  { id: "technical", label: "Technical Approach", icon: Cpu },
  { id: "investment", label: "Investment", icon: DollarSign },
  { id: "budget", label: "Budget Options", icon: PiggyBank },
  { id: "key-factors", label: "Key Factors", icon: AlertTriangle },
  { id: "timeline", label: "Timeline", icon: CalendarDays },
  { id: "case-studies", label: "Case Studies", icon: BookOpen },
  { id: "prototype", label: "Live Prototype", icon: Smartphone },
] as const;

export function SectionNav() {
  const [activeId, setActiveId] = useState<string>("cover");
  const observerRef = useRef<IntersectionObserver | null>(null);

  useEffect(() => {
    observerRef.current = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveId(entry.target.id);
          }
        }
      },
      { rootMargin: "-20% 0px -60% 0px", threshold: 0 },
    );

    // Observe all sections
    for (const section of SECTIONS) {
      const el = document.getElementById(section.id);
      if (el) observerRef.current.observe(el);
    }

    return () => observerRef.current?.disconnect();
  }, []);

  const scrollTo = useCallback((id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, []);

  return (
    <nav className="hidden lg:flex flex-col fixed left-0 top-0 h-screen w-56 border-r bg-white/80 dark:bg-[#0f172a]/80 backdrop-blur-sm border-gray-200 dark:border-slate-800 z-40 py-8 px-3 overflow-y-auto">
      <div className="mb-6 px-3">
        <p className="text-[10px] font-semibold uppercase tracking-widest text-gray-400 dark:text-slate-500">
          Proposal
        </p>
      </div>

      <div className="flex flex-col gap-0.5">
        {SECTIONS.map((section) => {
          const Icon = section.icon;
          const isActive = activeId === section.id;
          return (
            <button
              key={section.id}
              onClick={() => scrollTo(section.id)}
              className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-left text-sm transition-all duration-200 ${
                isActive
                  ? "bg-blue-50 dark:bg-blue-500/10 text-blue-700 dark:text-blue-400 font-medium"
                  : "text-gray-500 dark:text-slate-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-50 dark:hover:bg-slate-800"
              }`}
            >
              <Icon
                className={`size-4 shrink-0 ${isActive ? "text-blue-600 dark:text-blue-400" : ""}`}
              />
              <span className="truncate">{section.label}</span>
              {isActive && (
                <div className="ml-auto w-1.5 h-1.5 rounded-full bg-blue-600 dark:bg-blue-400" />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
