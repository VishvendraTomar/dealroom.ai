"use client";

import { useState } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Button } from "@/components/ui/button";
import { UploadDialog } from "@/components/UploadDialog";

export default function CreatorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [uploadOpen, setUploadOpen] = useState(false);

  return (
    <div className="flex min-h-screen flex-col">
      <nav className="flex h-12 shrink-0 items-center justify-between border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] px-5 transition-colors">
        <Link
          href="/dashboard"
          className="text-sm font-bold tracking-tight text-slate-900 dark:text-white hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
        >
          dealroom.ai
        </Link>
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            className="h-7 bg-emerald-600 text-white hover:bg-emerald-500 text-xs"
            onClick={() => setUploadOpen(true)}
          >
            <Plus className="size-3.5 mr-1" /> New Proposal
          </Button>
          <ThemeToggle />
        </div>
      </nav>
      <div className="flex-1">{children}</div>
      <UploadDialog open={uploadOpen} onOpenChange={setUploadOpen} />
    </div>
  );
}
