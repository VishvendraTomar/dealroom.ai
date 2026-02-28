"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "motion/react";
import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  ChevronRight,
  FileText,
  FileSpreadsheet,
  FileImage,
  Link2,
  MessageSquareText,
  Plus,
  Trash2,
  Upload,
  CheckCircle2,
  AlertCircle,
  Loader2,
  RotateCcw,
  Sparkles,
  Eye,
  FileUp,
  ClipboardPaste,
  Globe,
  AlertTriangle,
  DollarSign,
  Clock,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { apiFetch, apiUpload } from "@/lib/api";

// ─── Types ────────────────────────────────────────────────

interface DealSource {
  id: string;
  source_type: "file" | "text" | "link";
  file_type: string | null;
  original_name: string;
  display_name: string;
  status: "uploading" | "processing" | "ready" | "error";
  error_message: string | null;
  preview: string;
  char_count: number;
  sort_order: number;
  created_at: string | null;
}

interface DealInfo {
  deal_id: string;
  deal_stage: string;
  client_name: string;
  project_name: string;
  sources: DealSource[];
}

interface PreCheckResult {
  budget_detected: boolean;
  budget_amount_low: number | null;
  budget_amount_high: number | null;
  budget_text: string | null;
  timeline_detected: boolean;
  timeline_weeks_low: number | null;
  timeline_weeks_high: number | null;
  timeline_text: string | null;
}

type InputTab = "file" | "text" | "link";

// ─── Source Icon ──────────────────────────────────────────

function SourceIcon({ source }: { source: DealSource }) {
  const cls = "size-4 shrink-0";
  if (source.source_type === "text") return <MessageSquareText className={`${cls} text-violet-500`} />;
  if (source.source_type === "link") return <Link2 className={`${cls} text-sky-500`} />;
  switch (source.file_type) {
    case "pdf":
      return <FileText className={`${cls} text-red-500`} />;
    case "docx":
      return <FileText className={`${cls} text-blue-500`} />;
    case "xlsx":
      return <FileSpreadsheet className={`${cls} text-green-500`} />;
    case "image":
      return <FileImage className={`${cls} text-amber-500`} />;
    default:
      return <FileText className={`${cls} text-slate-400`} />;
  }
}

function sourceTypeLabel(s: DealSource): string {
  if (s.source_type === "text") return "Text";
  if (s.source_type === "link") return "Link";
  switch (s.file_type) {
    case "pdf": return "PDF";
    case "docx": return "Word";
    case "xlsx": return "Excel";
    case "image": return "Image";
    default: return "File";
  }
}

function statusBorder(status: string): string {
  switch (status) {
    case "processing":
    case "uploading":
      return "border-l-blue-500";
    case "ready":
      return "border-l-emerald-500";
    case "error":
      return "border-l-red-500";
    default:
      return "border-l-slate-300 dark:border-l-slate-600";
  }
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

// ─── Component ────────────────────────────────────────────

export default function DealWorkspacePage() {
  const params = useParams();
  const router = useRouter();
  const dealId = params.id as string;

  const [deal, setDeal] = useState<DealInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<InputTab>("file");
  const [showPreview, setShowPreview] = useState(false);

  // File upload state
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);
  const [uploadingFiles, setUploadingFiles] = useState<Set<string>>(new Set());

  // Text input state
  const [textContent, setTextContent] = useState("");
  const [textLabel, setTextLabel] = useState("");
  const [addingText, setAddingText] = useState(false);

  // Link input state
  const [linkUrl, setLinkUrl] = useState("");
  const [linkLabel, setLinkLabel] = useState("");
  const [addingLink, setAddingLink] = useState(false);

  // Analysis state
  const [startingAnalysis, setStartingAnalysis] = useState(false);
  const [reanalyzing, setReanalyzing] = useState(false);

  // Pre-check & constraint form state
  const [preChecking, setPreChecking] = useState(false);
  const [preCheckResult, setPreCheckResult] = useState<PreCheckResult | null>(null);
  const [showConstraintForm, setShowConstraintForm] = useState(false);
  const [budgetLow, setBudgetLow] = useState("");
  const [budgetHigh, setBudgetHigh] = useState("");
  const [timelineLow, setTimelineLow] = useState("");
  const [timelineHigh, setTimelineHigh] = useState("");
  const [savingConstraints, setSavingConstraints] = useState(false);

  // ── Fetch deal sources ─────────────────────────────────
  const fetchDeal = useCallback(async () => {
    try {
      const data = await apiFetch<DealInfo>(`/api/deals/${dealId}/sources`);
      setDeal(data);
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  }, [dealId]);

  useEffect(() => {
    fetchDeal();
  }, [fetchDeal]);

  // Poll for processing sources
  useEffect(() => {
    if (!deal) return;
    const hasProcessing = deal.sources.some(
      (s) => s.status === "processing" || s.status === "uploading"
    );
    if (!hasProcessing) return;

    const interval = setInterval(fetchDeal, 2000);
    return () => clearInterval(interval);
  }, [deal, fetchDeal]);

  // ── File Upload Handlers ───────────────────────────────

  async function uploadFile(file: File) {
    const tempId = `uploading-${Date.now()}-${file.name}`;
    setUploadingFiles((prev) => new Set(prev).add(tempId));

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("display_name", "");

      await apiUpload(`/api/deals/${dealId}/sources/file`, formData);
      await fetchDeal();
    } catch {
      // silent
    } finally {
      setUploadingFiles((prev) => {
        const next = new Set(prev);
        next.delete(tempId);
        return next;
      });
    }
  }

  function handleFileDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragOver(false);
    const files = Array.from(e.dataTransfer.files);
    files.forEach(uploadFile);
  }

  function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || []);
    files.forEach(uploadFile);
    e.target.value = "";
  }

  // ── Text Source Handler ────────────────────────────────

  async function handleAddText() {
    if (!textContent.trim()) return;
    setAddingText(true);
    try {
      await apiFetch(`/api/deals/${dealId}/sources/text`, {
        method: "POST",
        body: JSON.stringify({
          content: textContent.trim(),
          display_name: textLabel.trim() || "Pasted text",
        }),
      });
      setTextContent("");
      setTextLabel("");
      await fetchDeal();
    } catch {
      // silent
    } finally {
      setAddingText(false);
    }
  }

  // ── Link Source Handler ────────────────────────────────

  async function handleAddLink() {
    if (!linkUrl.trim()) return;
    setAddingLink(true);
    try {
      await apiFetch(`/api/deals/${dealId}/sources/link`, {
        method: "POST",
        body: JSON.stringify({
          url: linkUrl.trim(),
          display_name: linkLabel.trim() || "",
        }),
      });
      setLinkUrl("");
      setLinkLabel("");
      await fetchDeal();
    } catch {
      // silent
    } finally {
      setAddingLink(false);
    }
  }

  // ── Delete Source ──────────────────────────────────────

  async function handleDelete(sourceId: string) {
    try {
      await apiFetch(`/api/deals/${dealId}/sources/${sourceId}`, {
        method: "DELETE",
      });
      await fetchDeal();
    } catch {
      // silent
    }
  }

  // ── Start Analysis (with pre-check gate) ─────────────

  async function proceedToAnalysis() {
    setStartingAnalysis(true);
    try {
      const res = await apiFetch<{ session_id: string }>(
        `/api/deals/${dealId}/analyze`,
        { method: "POST" }
      );
      router.push(`/war-room/${res.session_id}`);
    } catch {
      setStartingAnalysis(false);
    }
  }

  async function handleStartAnalysis() {
    if (!deal) return;
    const rdyCount = deal.sources.filter((s) => s.status === "ready").length;
    const procCount = deal.sources.filter(
      (s) => s.status === "processing"
    ).length;

    if (rdyCount === 0) return;

    if (procCount > 0) {
      const proceed = confirm(
        `${procCount} source${procCount > 1 ? "s" : ""} still processing. Start analysis with ${rdyCount} ready source${rdyCount > 1 ? "s" : ""}?`
      );
      if (!proceed) return;
    }

    // Run pre-check to detect budget/timeline
    setPreChecking(true);
    try {
      const result = await apiFetch<PreCheckResult>(
        `/api/deals/${dealId}/pre-check`,
        { method: "POST" }
      );
      setPreCheckResult(result);

      if (result.budget_detected && result.timeline_detected) {
        // Both found — save detected values as constraints and proceed
        await apiFetch(`/api/deals/${dealId}/set-constraints`, {
          method: "POST",
          body: JSON.stringify({
            budget_low: result.budget_amount_low,
            budget_high: result.budget_amount_high,
            timeline_weeks_low: result.timeline_weeks_low,
            timeline_weeks_high: result.timeline_weeks_high,
          }),
        });
        await proceedToAnalysis();
      } else {
        // Missing info — show constraint form
        // Pre-fill detected values
        if (result.budget_detected) {
          setBudgetLow(result.budget_amount_low?.toString() || "");
          setBudgetHigh(result.budget_amount_high?.toString() || "");
        }
        if (result.timeline_detected) {
          setTimelineLow(result.timeline_weeks_low?.toString() || "");
          setTimelineHigh(result.timeline_weeks_high?.toString() || "");
        }
        setShowConstraintForm(true);
      }
    } catch {
      // If pre-check fails, just proceed to analysis without constraints
      await proceedToAnalysis();
    } finally {
      setPreChecking(false);
    }
  }

  async function handleSaveAndAnalyze() {
    setSavingConstraints(true);
    try {
      const constraints: Record<string, number | undefined> = {};
      if (budgetLow) constraints.budget_low = parseInt(budgetLow, 10);
      if (budgetHigh) constraints.budget_high = parseInt(budgetHigh, 10);
      if (timelineLow) constraints.timeline_weeks_low = parseInt(timelineLow, 10);
      if (timelineHigh) constraints.timeline_weeks_high = parseInt(timelineHigh, 10);

      await apiFetch(`/api/deals/${dealId}/set-constraints`, {
        method: "POST",
        body: JSON.stringify(constraints),
      });

      setShowConstraintForm(false);
      await proceedToAnalysis();
    } catch {
      setSavingConstraints(false);
    }
  }

  function applyBudgetPreset(low: number, high: number) {
    setBudgetLow(low.toString());
    setBudgetHigh(high.toString());
  }

  function applyTimelinePreset(low: number, high: number) {
    setTimelineLow(low.toString());
    setTimelineHigh(high.toString());
  }

  // ── Re-analyze (after already analyzed) ─────────────

  async function handleReanalyze() {
    if (!deal) return;
    setReanalyzing(true);
    try {
      const res = await apiFetch<{ session_id: string }>(
        `/api/deals/${dealId}/analyze`,
        { method: "POST" }
      );
      router.push(`/war-room/${res.session_id}`);
    } catch {
      setReanalyzing(false);
    }
  }

  // ── Derived state ─────────────────────────────────────

  const sources = deal?.sources || [];
  const readyCount = sources.filter((s) => s.status === "ready").length;
  const processingCount = sources.filter(
    (s) => s.status === "processing" || s.status === "uploading"
  ).length;
  const canAnalyze = readyCount > 0 && !startingAnalysis && !preChecking;
  const hasSources = sources.length > 0 || uploadingFiles.size > 0;
  const isPostAnalysis = deal?.deal_stage !== "gathering";

  // ── Loading state ─────────────────────────────────────

  if (loading) {
    return (
      <div className="min-h-[calc(100vh-3.5rem)] bg-slate-50 dark:bg-[#0f172a] flex items-center justify-center">
        <Loader2 className="size-6 text-slate-400 animate-spin" />
      </div>
    );
  }

  // ── Tab config ────────────────────────────────────────

  const tabs: { id: InputTab; label: string; icon: React.ReactNode }[] = [
    { id: "file", label: "Upload Files", icon: <FileUp className="size-3.5" /> },
    { id: "text", label: "Paste Text", icon: <ClipboardPaste className="size-3.5" /> },
    { id: "link", label: "Add Link", icon: <Globe className="size-3.5" /> },
  ];

  return (
    <div className="min-h-[calc(100vh-3.5rem)] bg-slate-50 dark:bg-[#0f172a] text-slate-900 dark:text-white transition-colors">
      {/* Subtle background */}
      <div
        className="pointer-events-none fixed inset-0"
        style={{
          background:
            "radial-gradient(ellipse at top center, rgba(59,130,246,0.04) 0%, transparent 60%)",
        }}
      />
      <div
        className="pointer-events-none fixed inset-0 opacity-0 dark:opacity-[0.03]"
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,255,255,.3) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.3) 1px, transparent 1px)",
          backgroundSize: "60px 60px",
        }}
      />

      <div className="relative z-10 mx-auto max-w-6xl px-6 py-6">
        {/* ── Header ─────────────────────────────────────── */}
        <motion.div
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-between mb-6"
        >
          <div className="flex items-center gap-4">
            <button
              onClick={() => router.push("/dashboard")}
              className="flex items-center gap-1 text-sm text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors"
            >
              <ArrowLeft className="size-3.5" />
              Dashboard
            </button>
            <div className="h-5 w-px bg-slate-200 dark:bg-slate-700" />
            <div>
              <h1 className="text-xl font-bold tracking-tight">
                {deal?.client_name || "Untitled Deal"}
                {deal?.project_name ? (
                  <span className="text-slate-400 dark:text-slate-500 font-normal ml-2 text-base">
                    {deal.project_name}
                  </span>
                ) : null}
              </h1>
            </div>
            {isPostAnalysis ? (
              <Badge
                variant="outline"
                className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/30 text-xs"
              >
                {deal?.deal_stage === "shared" ? "Shared" : deal?.deal_stage === "ready" ? "Ready" : "Analyzed"}
              </Badge>
            ) : (
              <Badge
                variant="outline"
                className="bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-200 dark:border-blue-500/30 text-xs"
              >
                Gathering Sources
              </Badge>
            )}
          </div>

          <div className="flex items-center gap-2">
            {isPostAnalysis ? (
              <>
                <Button
                  variant="outline"
                  onClick={() => router.push(`/war-room/${dealId}`)}
                  className="border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 gap-1.5"
                >
                  <Eye className="size-4" />
                  View War Room
                </Button>
                <Button
                  onClick={handleReanalyze}
                  disabled={readyCount === 0 || reanalyzing}
                  className="bg-emerald-600 text-white hover:bg-emerald-500 disabled:opacity-40 gap-2"
                >
                  {reanalyzing ? (
                    <>
                      <Loader2 className="size-4 animate-spin" />
                      Re-analyzing...
                    </>
                  ) : (
                    <>
                      <RotateCcw className="size-4" />
                      Re-analyze
                    </>
                  )}
                </Button>
              </>
            ) : (
              <Button
                onClick={handleStartAnalysis}
                disabled={!canAnalyze || showConstraintForm}
                className="bg-emerald-600 text-white hover:bg-emerald-500 disabled:opacity-40 disabled:cursor-not-allowed gap-2"
              >
                {preChecking ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    Checking...
                  </>
                ) : startingAnalysis ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    Starting...
                  </>
                ) : (
                  <>
                    <Sparkles className="size-4" />
                    Start Analysis
                    <ArrowRight className="size-3.5" />
                  </>
                )}
              </Button>
            )}
          </div>
        </motion.div>

        {/* ── Main Content — Two Columns ─────────────────── */}
        <div className="flex gap-6">
          {/* LEFT — Source Input Zone (60%) */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="flex-[3] min-w-0"
          >
            {isPostAnalysis ? (
              /* ── Read-only info banner when post-analysis ── */
              <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/40 p-5 mb-4">
                <div className="flex items-center gap-2 text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  <CheckCircle2 className="size-4 text-emerald-500" />
                  Sources used for analysis
                </div>
                <p className="text-xs text-slate-400 dark:text-slate-500 leading-relaxed">
                  This deal has been analyzed. To add more sources and re-run analysis, click Re-analyze above.
                </p>
              </div>
            ) : (
              <>
                {/* Input method tabs */}
                <div className="flex gap-1 mb-4">
                  {tabs.map((tab) => (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id)}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                        activeTab === tab.id
                          ? "bg-emerald-600 text-white"
                          : "bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-300 dark:hover:bg-slate-700"
                      }`}
                    >
                      {tab.icon}
                      {tab.label}
                    </button>
                  ))}
                </div>

                <AnimatePresence mode="wait">
                  {/* ── File Upload Tab ─────────────────────────── */}
                  {activeTab === "file" && (
                    <motion.div
                      key="file"
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.15 }}
                    >
                      <div
                        onDragOver={(e) => {
                          e.preventDefault();
                          setDragOver(true);
                        }}
                        onDragLeave={() => setDragOver(false)}
                        onDrop={handleFileDrop}
                        onClick={() => fileInputRef.current?.click()}
                        className={`relative cursor-pointer rounded-xl border-2 border-dashed transition-all p-10 text-center ${
                          dragOver
                            ? "border-emerald-500 bg-emerald-50 dark:bg-emerald-500/10"
                            : "border-slate-300 dark:border-slate-600 hover:border-emerald-400 dark:hover:border-emerald-500 bg-white dark:bg-slate-800/50 hover:bg-slate-50 dark:hover:bg-slate-800"
                        }`}
                      >
                        <input
                          ref={fileInputRef}
                          type="file"
                          multiple
                          accept=".pdf,.docx,.xlsx,.xls,.png,.jpg,.jpeg,.webp"
                          onChange={handleFileSelect}
                          className="hidden"
                        />
                        <Upload
                          className={`size-8 mx-auto mb-3 ${
                            dragOver
                              ? "text-emerald-500"
                              : "text-slate-400 dark:text-slate-500"
                          }`}
                        />
                        <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                          Drop files here or click to browse
                        </p>
                        <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
                          PDF, Word, Excel, or screenshots (PNG, JPG, WebP)
                        </p>
                      </div>
                    </motion.div>
                  )}

                  {/* ── Paste Text Tab ──────────────────────────── */}
                  {activeTab === "text" && (
                    <motion.div
                      key="text"
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.15 }}
                      className="space-y-3"
                    >
                      <Textarea
                        placeholder="Paste an email, chat message, or meeting notes..."
                        value={textContent}
                        onChange={(e) => setTextContent(e.target.value)}
                        rows={6}
                        className="bg-white dark:bg-slate-800/50 border-slate-200 dark:border-slate-600 text-slate-900 dark:text-white placeholder:text-slate-400 resize-none"
                      />
                      <div className="flex gap-3 items-end">
                        <div className="flex-1">
                          <label className="text-xs text-slate-500 dark:text-slate-400 mb-1 block">
                            What is this?
                          </label>
                          <Input
                            placeholder="e.g., Client email, Slack thread"
                            value={textLabel}
                            onChange={(e) => setTextLabel(e.target.value)}
                            className="bg-white dark:bg-slate-800/50 border-slate-200 dark:border-slate-600 text-slate-900 dark:text-white placeholder:text-slate-400"
                          />
                        </div>
                        <Button
                          onClick={handleAddText}
                          disabled={!textContent.trim() || addingText}
                          className="bg-emerald-600 text-white hover:bg-emerald-500 disabled:opacity-50 shrink-0"
                        >
                          {addingText ? (
                            <Loader2 className="size-3.5 animate-spin" />
                          ) : (
                            <>
                              <Plus className="size-3.5 mr-1" /> Add Source
                            </>
                          )}
                        </Button>
                      </div>
                    </motion.div>
                  )}

                  {/* ── Link Tab ────────────────────────────────── */}
                  {activeTab === "link" && (
                    <motion.div
                      key="link"
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.15 }}
                      className="space-y-3"
                    >
                      <div>
                        <label className="text-xs text-slate-500 dark:text-slate-400 mb-1 block">
                          URL
                        </label>
                        <Input
                          placeholder="https://docs.google.com/..."
                          value={linkUrl}
                          onChange={(e) => setLinkUrl(e.target.value)}
                          className="bg-white dark:bg-slate-800/50 border-slate-200 dark:border-slate-600 text-slate-900 dark:text-white placeholder:text-slate-400"
                        />
                      </div>
                      <div className="flex gap-3 items-end">
                        <div className="flex-1">
                          <label className="text-xs text-slate-500 dark:text-slate-400 mb-1 block">
                            Label <span className="text-slate-400 dark:text-slate-600">(optional)</span>
                          </label>
                          <Input
                            placeholder="e.g., Meeting notes doc"
                            value={linkLabel}
                            onChange={(e) => setLinkLabel(e.target.value)}
                            className="bg-white dark:bg-slate-800/50 border-slate-200 dark:border-slate-600 text-slate-900 dark:text-white placeholder:text-slate-400"
                          />
                        </div>
                        <Button
                          onClick={handleAddLink}
                          disabled={!linkUrl.trim() || addingLink}
                          className="bg-emerald-600 text-white hover:bg-emerald-500 disabled:opacity-50 shrink-0"
                        >
                          {addingLink ? (
                            <Loader2 className="size-3.5 animate-spin" />
                          ) : (
                            <>
                              <Globe className="size-3.5 mr-1" /> Fetch & Add
                            </>
                          )}
                        </Button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </>
            )}

            {/* ── Constraint Form (pre-check gate) ──────────── */}
            <AnimatePresence>
              {showConstraintForm && preCheckResult && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.3 }}
                  className="overflow-hidden mt-4"
                >
                  <Card className="border-amber-300 dark:border-amber-500/40 bg-amber-50/50 dark:bg-amber-500/5 p-5">
                    <div className="flex items-center gap-2 mb-3">
                      <AlertTriangle className="size-4 text-amber-500" />
                      <h3 className="text-sm font-semibold text-slate-800 dark:text-white">
                        Missing Information
                      </h3>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mb-4 leading-relaxed">
                      {!preCheckResult.budget_detected && !preCheckResult.timeline_detected
                        ? "Budget and timeline weren't found in your sources. Please provide them for accurate estimation."
                        : !preCheckResult.budget_detected
                        ? "No budget information was found in your sources. Please provide it for accurate estimation."
                        : "No timeline information was found in your sources. Please provide it for accurate estimation."}
                    </p>

                    <div className="space-y-5">
                      {/* Budget Section */}
                      {!preCheckResult.budget_detected && (
                        <div>
                          <div className="flex items-center gap-1.5 mb-2">
                            <DollarSign className="size-3.5 text-emerald-500" />
                            <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                              Budget Range (USD)
                            </label>
                          </div>
                          <div className="flex gap-2 mb-2">
                            <div className="flex-1">
                              <div className="relative">
                                <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-slate-400">$</span>
                                <Input
                                  type="number"
                                  placeholder="Min"
                                  value={budgetLow}
                                  onChange={(e) => setBudgetLow(e.target.value)}
                                  className="pl-6 bg-white dark:bg-slate-800/50 border-slate-200 dark:border-slate-600 text-sm"
                                />
                              </div>
                            </div>
                            <span className="self-center text-xs text-slate-400">to</span>
                            <div className="flex-1">
                              <div className="relative">
                                <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-slate-400">$</span>
                                <Input
                                  type="number"
                                  placeholder="Max"
                                  value={budgetHigh}
                                  onChange={(e) => setBudgetHigh(e.target.value)}
                                  className="pl-6 bg-white dark:bg-slate-800/50 border-slate-200 dark:border-slate-600 text-sm"
                                />
                              </div>
                            </div>
                          </div>
                          <div className="flex gap-1.5 flex-wrap">
                            {[
                              { label: "$5K–15K", low: 5000, high: 15000 },
                              { label: "$15K–50K", low: 15000, high: 50000 },
                              { label: "$50K–150K", low: 50000, high: 150000 },
                              { label: "$150K–500K", low: 150000, high: 500000 },
                            ].map((p) => (
                              <button
                                key={p.label}
                                onClick={() => applyBudgetPreset(p.low, p.high)}
                                className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors ${
                                  budgetLow === p.low.toString() && budgetHigh === p.high.toString()
                                    ? "bg-emerald-600 text-white"
                                    : "bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-300 dark:hover:bg-slate-600"
                                }`}
                              >
                                {p.label}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Timeline Section */}
                      {!preCheckResult.timeline_detected && (
                        <div>
                          <div className="flex items-center gap-1.5 mb-2">
                            <Clock className="size-3.5 text-blue-500" />
                            <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                              Timeline (weeks)
                            </label>
                          </div>
                          <div className="flex gap-2 mb-2">
                            <div className="flex-1">
                              <Input
                                type="number"
                                placeholder="Min weeks"
                                value={timelineLow}
                                onChange={(e) => setTimelineLow(e.target.value)}
                                className="bg-white dark:bg-slate-800/50 border-slate-200 dark:border-slate-600 text-sm"
                              />
                            </div>
                            <span className="self-center text-xs text-slate-400">to</span>
                            <div className="flex-1">
                              <Input
                                type="number"
                                placeholder="Max weeks"
                                value={timelineHigh}
                                onChange={(e) => setTimelineHigh(e.target.value)}
                                className="bg-white dark:bg-slate-800/50 border-slate-200 dark:border-slate-600 text-sm"
                              />
                            </div>
                          </div>
                          <div className="flex gap-1.5 flex-wrap">
                            {[
                              { label: "2–6 wks", low: 2, high: 6 },
                              { label: "6–12 wks", low: 6, high: 12 },
                              { label: "12–20 wks", low: 12, high: 20 },
                              { label: "20–36 wks", low: 20, high: 36 },
                            ].map((p) => (
                              <button
                                key={p.label}
                                onClick={() => applyTimelinePreset(p.low, p.high)}
                                className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors ${
                                  timelineLow === p.low.toString() && timelineHigh === p.high.toString()
                                    ? "bg-blue-600 text-white"
                                    : "bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-300 dark:hover:bg-slate-600"
                                }`}
                              >
                                {p.label}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Detected values info */}
                      {(preCheckResult.budget_detected || preCheckResult.timeline_detected) && (
                        <div className="rounded-lg bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 p-3">
                          <p className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400 mb-1">
                            Detected from sources:
                          </p>
                          {preCheckResult.budget_detected && preCheckResult.budget_text && (
                            <p className="text-[11px] text-emerald-600 dark:text-emerald-300">
                              Budget: {preCheckResult.budget_text}
                            </p>
                          )}
                          {preCheckResult.timeline_detected && preCheckResult.timeline_text && (
                            <p className="text-[11px] text-emerald-600 dark:text-emerald-300">
                              Timeline: {preCheckResult.timeline_text}
                            </p>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Action buttons */}
                    <div className="flex items-center gap-3 mt-5">
                      <Button
                        onClick={handleSaveAndAnalyze}
                        disabled={savingConstraints || startingAnalysis}
                        className="bg-emerald-600 text-white hover:bg-emerald-500 disabled:opacity-50 gap-2"
                      >
                        {savingConstraints || startingAnalysis ? (
                          <>
                            <Loader2 className="size-3.5 animate-spin" />
                            {savingConstraints ? "Saving..." : "Starting..."}
                          </>
                        ) : (
                          <>
                            <Sparkles className="size-3.5" />
                            Save & Start Analysis
                            <ArrowRight className="size-3.5" />
                          </>
                        )}
                      </Button>
                      <button
                        onClick={() => {
                          setShowConstraintForm(false);
                          proceedToAnalysis();
                        }}
                        disabled={startingAnalysis}
                        className="text-xs text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
                      >
                        Skip, analyze without constraints
                      </button>
                    </div>
                  </Card>
                </motion.div>
              )}
            </AnimatePresence>

            {/* ── Combined Preview (collapsible) ──────────── */}
            {sources.filter((s) => s.status === "ready").length > 1 && (
              <div className="mt-6">
                <button
                  onClick={() => setShowPreview(!showPreview)}
                  className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors"
                >
                  {showPreview ? (
                    <ChevronDown className="size-3.5" />
                  ) : (
                    <ChevronRight className="size-3.5" />
                  )}
                  Preview Combined Context
                </button>
                <AnimatePresence>
                  {showPreview && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.2 }}
                      className="overflow-hidden"
                    >
                      <pre className="mt-2 rounded-lg bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 p-4 text-xs text-slate-600 dark:text-slate-400 overflow-auto max-h-64 whitespace-pre-wrap font-mono">
                        {sources
                          .filter((s) => s.status === "ready")
                          .map(
                            (s, i) =>
                              `=== SOURCE ${i + 1}: ${s.display_name} (${s.original_name}) ===\n${s.preview}${s.char_count > 200 ? "\n..." : ""}`
                          )
                          .join("\n\n")}
                      </pre>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}
          </motion.div>

          {/* RIGHT — Sources Added (40%) */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="flex-[2] min-w-0"
          >
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                Sources
                {sources.length > 0 && (
                  <span className="ml-1.5 text-xs font-normal text-slate-400 dark:text-slate-500">
                    ({readyCount} ready{processingCount > 0 ? `, ${processingCount} processing` : ""})
                  </span>
                )}
              </h2>
            </div>

            {/* ── Empty State ──────────────────────────────── */}
            {!hasSources && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="rounded-xl border border-dashed border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/30 p-6"
              >
                <p className="text-sm font-medium text-slate-600 dark:text-slate-300 mb-4">
                  Add everything you have about this deal:
                </p>
                <div className="space-y-3">
                  {[
                    { icon: <FileText className="size-4 text-red-400" />, text: "RFP or project brief", detail: "PDF / Word" },
                    { icon: <FileSpreadsheet className="size-4 text-green-400" />, text: "Past estimation sheet", detail: "Excel" },
                    { icon: <FileImage className="size-4 text-amber-400" />, text: "Chat screenshots", detail: "Images" },
                    { icon: <MessageSquareText className="size-4 text-violet-400" />, text: "Email threads", detail: "Paste text" },
                  ].map((item) => (
                    <div
                      key={item.text}
                      className="flex items-center gap-3 text-sm text-slate-500 dark:text-slate-400"
                    >
                      {item.icon}
                      <span>{item.text}</span>
                      <span className="text-xs text-slate-400 dark:text-slate-600">
                        ({item.detail})
                      </span>
                    </div>
                  ))}
                </div>
                <p className="text-xs text-slate-400 dark:text-slate-500 mt-4 leading-relaxed">
                  The more context you provide, the better the analysis.
                </p>
              </motion.div>
            )}

            {/* ── Source Cards ─────────────────────────────── */}
            <div className="space-y-2">
              <AnimatePresence mode="popLayout">
                {/* Currently uploading files */}
                {Array.from(uploadingFiles).map((tempId) => (
                  <motion.div
                    key={tempId}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    layout
                  >
                    <Card className="flex items-center gap-3 p-3 border-l-4 border-l-blue-500 bg-white dark:bg-[#1e293b] border-y-slate-200 border-r-slate-200 dark:border-y-slate-700/60 dark:border-r-slate-700/60">
                      <Loader2 className="size-4 text-blue-500 animate-spin shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium text-slate-700 dark:text-slate-300 truncate">
                          Uploading...
                        </p>
                      </div>
                    </Card>
                  </motion.div>
                ))}

                {/* Actual sources */}
                {sources.map((source) => (
                  <motion.div
                    key={source.id}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    layout
                  >
                    <Card
                      className={`group relative flex gap-3 p-3 border-l-4 ${statusBorder(
                        source.status
                      )} bg-white dark:bg-[#1e293b] border-y-slate-200 border-r-slate-200 dark:border-y-slate-700/60 dark:border-r-slate-700/60 transition-shadow hover:shadow-md dark:hover:shadow-slate-900/40`}
                    >
                      <SourceIcon source={source} />

                      <div className="flex-1 min-w-0">
                        {/* Name + type label */}
                        <div className="flex items-center gap-2">
                          <p className="text-xs font-medium text-slate-800 dark:text-white truncate">
                            {source.display_name}
                          </p>
                          <Badge
                            variant="outline"
                            className="text-[9px] px-1.5 py-0 border-slate-200 dark:border-slate-600 text-slate-400 dark:text-slate-500 shrink-0"
                          >
                            {sourceTypeLabel(source)}
                          </Badge>
                        </div>

                        {/* Status line */}
                        <div className="flex items-center gap-2 mt-1">
                          {source.status === "processing" ||
                          source.status === "uploading" ? (
                            <span className="flex items-center gap-1 text-[10px] text-blue-500">
                              <Loader2 className="size-3 animate-spin" />
                              Extracting text...
                            </span>
                          ) : source.status === "ready" ? (
                            <span className="flex items-center gap-1 text-[10px] text-emerald-500">
                              <CheckCircle2 className="size-3" />
                              Ready
                              <span className="text-slate-400 dark:text-slate-500 ml-1">
                                {source.char_count > 0
                                  ? `${(source.char_count / 1000).toFixed(1)}K chars`
                                  : ""}
                              </span>
                            </span>
                          ) : source.status === "error" ? (
                            <span className="flex items-center gap-1 text-[10px] text-red-500">
                              <AlertCircle className="size-3" />
                              {source.error_message || "Processing failed"}
                            </span>
                          ) : null}
                        </div>

                        {/* Preview */}
                        {source.status === "ready" && source.preview && (
                          <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-1.5 line-clamp-2 leading-relaxed">
                            {source.preview}
                          </p>
                        )}
                      </div>

                      {/* Delete button (hidden in post-analysis) */}
                      {!isPostAnalysis && (
                        <button
                          onClick={() => handleDelete(source.id)}
                          className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded hover:bg-red-500/10 text-slate-400 hover:text-red-500 dark:text-slate-600 dark:hover:text-red-400"
                          title="Remove source"
                        >
                          <Trash2 className="size-3" />
                        </button>
                      )}
                    </Card>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
