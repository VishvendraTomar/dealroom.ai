"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { apiFetch } from "@/lib/api";
import { ArrowRight, Briefcase } from "lucide-react";

const INDUSTRIES = [
  "Healthcare",
  "Fintech/Banking",
  "E-commerce",
  "Education",
  "Recruiting",
  "Logistics",
  "Food/Restaurant",
  "Travel",
  "Real Estate",
  "HR",
  "General",
] as const;

interface NewDealDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function NewDealDialog({ open, onOpenChange }: NewDealDialogProps) {
  const router = useRouter();
  const [clientName, setClientName] = useState("");
  const [projectName, setProjectName] = useState("");
  const [industry, setIndustry] = useState("");
  const [creating, setCreating] = useState(false);

  async function handleCreate() {
    if (!clientName.trim()) return;
    setCreating(true);
    try {
      const res = await apiFetch<{ deal_id: string }>("/api/deals", {
        method: "POST",
        body: JSON.stringify({
          client_name: clientName.trim(),
          project_name: projectName.trim(),
          industry: industry || "",
        }),
      });
      onOpenChange(false);
      setClientName("");
      setProjectName("");
      setIndustry("");
      router.push(`/deals/${res.deal_id}`);
    } catch {
      // silent for hackathon
    } finally {
      setCreating(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md bg-white dark:bg-[#1e293b] border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-slate-900 dark:text-white">
            <Briefcase className="size-4 text-emerald-500" />
            New Deal
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 pt-2">
          {/* Client Name */}
          <div>
            <label className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5 block">
              Client Name <span className="text-red-400">*</span>
            </label>
            <Input
              placeholder="e.g., Banting Healthcare"
              value={clientName}
              onChange={(e) => setClientName(e.target.value)}
              className="bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-600 text-slate-900 dark:text-white placeholder:text-slate-400"
              onKeyDown={(e) => e.key === "Enter" && handleCreate()}
              autoFocus
            />
          </div>

          {/* Project Name */}
          <div>
            <label className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5 block">
              Project Name <span className="text-slate-400 dark:text-slate-600 font-normal">(optional)</span>
            </label>
            <Input
              placeholder="e.g., HMS Platform"
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
              className="bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-600 text-slate-900 dark:text-white placeholder:text-slate-400"
            />
          </div>

          {/* Industry */}
          <div>
            <label className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5 block">
              Industry <span className="text-slate-400 dark:text-slate-600 font-normal">(optional)</span>
            </label>
            <select
              value={industry}
              onChange={(e) => setIndustry(e.target.value)}
              className="w-full h-9 rounded-md border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
            >
              <option value="">Select industry...</option>
              {INDUSTRIES.map((ind) => (
                <option key={ind} value={ind.toLowerCase()}>
                  {ind}
                </option>
              ))}
            </select>
          </div>

          {/* Create button */}
          <Button
            onClick={handleCreate}
            disabled={!clientName.trim() || creating}
            className="w-full bg-emerald-600 text-white hover:bg-emerald-500 disabled:opacity-50 mt-2"
          >
            {creating ? (
              <span className="flex items-center gap-2">
                <span className="size-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Creating...
              </span>
            ) : (
              <span className="flex items-center gap-2">
                Create Deal
                <ArrowRight className="size-3.5" />
              </span>
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
