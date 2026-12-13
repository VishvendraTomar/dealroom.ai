"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeft, ChevronRight, Plus } from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Button } from "@/components/ui/button";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

interface CreatorNavbarProps {
  onNewDeal: () => void;
}

export function CreatorNavbar({ onNewDeal }: CreatorNavbarProps) {
  const pathname = usePathname();
  const isDashboard = pathname === "/dashboard";

  // Extract session/proposal ID from pathname
  const segments = pathname.split("/");
  const sessionId =
    segments.find(
      (_, i) =>
        segments[i - 1] === "deals" ||
        segments[i - 1] === "war-room" ||
        segments[i - 1] === "strategies" ||
        (segments[i - 2] === "proposals" && segments[i] !== "analytics" && segments[i] !== "edit")
    ) || null;

  // Page label for breadcrumb — static for most pages, dynamic for deals
  const [dynamicPageLabel, setDynamicPageLabel] = useState("");

  let pageLabel = "";
  if (pathname === "/prospects") pageLabel = "Prospects";
  else if (pathname.includes("/deals/")) pageLabel = dynamicPageLabel || "Gathering Sources";
  else if (pathname.includes("/war-room/")) pageLabel = "War Room";
  else if (pathname.includes("/strategies/")) pageLabel = "Strategies";
  else if (pathname.includes("/analytics")) pageLabel = "Analytics";
  else if (pathname.includes("/proposals/") && pathname.includes("/edit"))
    pageLabel = "Living Proposal";

  // Fetch project name for breadcrumb
  const [projectName, setProjectName] = useState("");
  const idForFetch = sessionId || segments[2]; // fallback to the param segment

  useEffect(() => {
    if (isDashboard || !idForFetch) return;

    const proposalId =
      segments.find(
        (_, i) =>
          segments[i - 1] === "deals" ||
          segments[i - 1] === "war-room" ||
          segments[i - 1] === "strategies" ||
          segments[i - 1] === "proposals"
      ) || null;

    if (!proposalId) return;

    // Try deal sources endpoint first (for deal workspace)
    if (pathname.includes("/deals/")) {
      fetch(`${API}/api/deals/${proposalId}/sources`, {
        headers: { "ngrok-skip-browser-warning": "1" },
      })
        .then((r) => r.json())
        .then((data) => {
          if (data.client_name) setProjectName(data.client_name);
          // Set dynamic breadcrumb based on deal stage
          const stageLabels: Record<string, string> = {
            gathering: "Gathering Sources",
            analyzing: "Analyzing",
            ready: "Ready",
            shared: "Shared",
          };
          if (data.deal_stage) {
            setDynamicPageLabel(stageLabels[data.deal_stage] || "Gathering Sources");
          }
        })
        .catch(() => {});
      return;
    }

    // Fallback: get from analysis state
    fetch(`${API}/api/session/${proposalId}/state`, {
      headers: { "ngrok-skip-browser-warning": "1" },
    })
      .then((r) => r.json())
      .then((data) => {
        const msgs = data.agent_messages || [];
        for (const msg of msgs) {
          if (msg.agent === "analyst") {
            const name =
              msg.result?.project_name || msg.result?.client_name || "";
            if (name) {
              setProjectName(name);
              return;
            }
          }
        }
      })
      .catch(() => {});
  }, [idForFetch, isDashboard, pathname]);

  return (
    <nav className="sticky top-0 z-50 flex h-14 shrink-0 items-center justify-between border-b border-gray-200 dark:border-gray-800 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md px-6 transition-colors duration-200">
      {/* Left: Logo */}
      <div className="flex items-center gap-4">
        <Link
          href="/dashboard"
          className="flex items-center gap-2.5 hover:opacity-80 transition-opacity"
        >
          <div className="flex size-7 items-center justify-center rounded-full bg-emerald-600 text-white font-bold text-sm">
            d.
          </div>
          <span className="text-lg font-semibold tracking-tight text-slate-900 dark:text-white">
            DealRoom
            <span className="text-emerald-500">.ai</span>
          </span>
        </Link>

        {/* Breadcrumb (non-dashboard pages) */}
        {!isDashboard && pageLabel && (
          <div className="hidden sm:flex items-center gap-1.5 text-sm text-gray-400 dark:text-slate-500">
            <ChevronRight className="size-3.5" />
            {projectName ? (
              <>
                <Link
                  href="/dashboard"
                  className="hover:text-gray-600 dark:hover:text-slate-300 transition-colors truncate max-w-[200px]"
                >
                  {projectName}
                </Link>
                <ChevronRight className="size-3.5" />
              </>
            ) : null}
            <span className="text-gray-600 dark:text-slate-300 font-medium">
              {pageLabel}
            </span>
          </div>
        )}
      </div>

      {/* Right: Actions */}
      <div className="flex items-center gap-2">
        {isDashboard && <Link href="/prospects" className="text-sm font-medium hover:text-emerald-600 sm:mr-3">Prospects</Link>}
        {isDashboard ? (
          <Button
            size="sm"
            className="h-8 bg-emerald-600 text-white hover:bg-emerald-500 text-sm px-3"
            onClick={onNewDeal}
          >
            <Plus className="size-3.5 mr-1.5" />
            New Deal
          </Button>
        ) : (
          <Link
            href="/dashboard"
            className="hidden sm:flex items-center gap-1.5 text-sm text-gray-500 dark:text-slate-400 hover:text-gray-700 dark:hover:text-slate-200 transition-colors mr-1"
          >
            <ArrowLeft className="size-3.5" />
            Dashboard
          </Link>
        )}
        <ThemeToggle />
      </div>
    </nav>
  );
}
