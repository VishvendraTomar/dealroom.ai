"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "motion/react";
import {
  Upload,
  FileText,
  FileSpreadsheet,
  File,
  Rocket,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { apiUpload } from "@/lib/api";
import { createSSEConnection } from "@/lib/sse";

const ACCEPTED_TYPES: Record<string, string[]> = {
  "application/pdf": [".pdf"],
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [
    ".docx",
  ],
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": [
    ".xlsx",
  ],
  "application/vnd.ms-excel": [".xls"],
};

const ACCEPT_STRING = Object.entries(ACCEPTED_TYPES)
  .flatMap(([mime, exts]) => [mime, ...exts])
  .join(",");

function getFileIcon(name: string) {
  const ext = name.split(".").pop()?.toLowerCase();
  if (ext === "pdf") return <FileText className="size-8 text-red-500 dark:text-red-400" />;
  if (ext === "xlsx" || ext === "xls")
    return <FileSpreadsheet className="size-8 text-green-500 dark:text-green-400" />;
  return <File className="size-8 text-blue-500 dark:text-blue-400" />;
}

function getFileTypeLabel(name: string) {
  const ext = name.split(".").pop()?.toLowerCase();
  if (ext === "pdf") return "PDF Document";
  if (ext === "xlsx" || ext === "xls") return "Excel Spreadsheet";
  if (ext === "docx") return "Word Document";
  return "Document";
}

function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

type Phase = "idle" | "selected" | "uploading" | "parsing" | "done" | "error";

export default function UploadPage() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [phase, setPhase] = useState<Phase>("idle");
  const [progress, setProgress] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [statusText, setStatusText] = useState("");
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [dragOver, setDragOver] = useState(false);

  const handleFile = useCallback((f: File) => {
    setFile(f);
    setPhase("selected");
    setProgress(0);
    setErrorMsg("");
    setSessionId(null);
  }, []);

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragOver(false);
      const f = e.dataTransfer.files[0];
      if (f) handleFile(f);
    },
    [handleFile]
  );

  const onDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(true);
  }, []);

  const onDragLeave = useCallback(() => setDragOver(false), []);

  const onFileSelect = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const f = e.target.files?.[0];
      if (f) handleFile(f);
    },
    [handleFile]
  );

  const startAnalysis = useCallback(async () => {
    if (!file) return;

    setPhase("uploading");
    setStatusText("Uploading file...");
    setProgress(0);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await apiUpload<{
        session_id: string;
        filename: string;
        status: string;
      }>("/api/upload", formData);

      const sid = res.session_id;
      setSessionId(sid);
      setPhase("parsing");
      setStatusText("Starting document parser...");

      const es = createSSEConnection(
        `/api/session/${sid}/parse-status`,
        (_eventType, data) => {
          const evt = data as Record<string, unknown>;
          const eventName = evt.event as string;

          if (eventName === "parse_start") {
            setStatusText(evt.status as string);
          } else if (eventName === "page_parsed") {
            const parsed = evt.pages_parsed as number;
            const total = evt.total_pages as number;
            setTotalPages(total);
            setProgress(Math.round((parsed / total) * 100));
            setStatusText(evt.status as string);
          } else if (eventName === "parse_complete") {
            setProgress(100);
            setStatusText("Parsing complete");
            setTotalPages(evt.total_pages as number);
            setPhase("done");
            es.close();
          } else if (eventName === "parse_error") {
            setErrorMsg((evt.error as string) || "Unknown error");
            setPhase("error");
            es.close();
          }
        },
        () => {
          setPhase((prev) => {
            if (prev === "parsing") {
              setErrorMsg("Lost connection to server");
              return "error";
            }
            return prev;
          });
        }
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Upload failed");
      setPhase("error");
    }
  }, [file]);

  const [autoNavCountdown, setAutoNavCountdown] = useState<number | null>(null);

  const goToWarRoom = useCallback(() => {
    if (sessionId) {
      router.push(`/war-room/${sessionId}`);
    }
  }, [router, sessionId]);

  // Auto-navigate to war room 2s after parsing completes
  useEffect(() => {
    if (phase !== "done" || !sessionId) return;
    setAutoNavCountdown(2);
    const t1 = setTimeout(() => setAutoNavCountdown(1), 1000);
    const t2 = setTimeout(() => {
      setAutoNavCountdown(0);
      router.push(`/war-room/${sessionId}`);
    }, 2000);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [phase, sessionId, router]);

  return (
    <div className="relative min-h-screen bg-slate-50 dark:bg-[#0f172a] text-slate-900 dark:text-white overflow-hidden transition-colors">
      {/* Grid background */}
      <div
        className="pointer-events-none absolute inset-0 opacity-0 dark:opacity-[0.04]"
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,255,255,.3) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.3) 1px, transparent 1px)",
          backgroundSize: "60px 60px",
        }}
      />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="relative z-10 mx-auto flex min-h-screen max-w-[600px] flex-col items-center justify-center px-6"
      >
        {/* Title */}
        <h1 className="text-4xl font-bold tracking-tight">dealroom.ai</h1>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">Drop your RFP to begin</p>

        {/* Drop zone */}
        <Card
          className={`mt-10 w-full cursor-pointer border-dashed border-2 bg-white dark:bg-[#1e293b] transition-colors ${
            dragOver
              ? "border-blue-400 bg-blue-50 dark:bg-blue-500/10"
              : "border-slate-300 dark:border-slate-600 hover:border-slate-400 dark:hover:border-slate-500"
          }`}
          onClick={() => phase === "idle" && inputRef.current?.click()}
          onDrop={onDrop}
          onDragOver={onDragOver}
          onDragLeave={onDragLeave}
        >
          <CardContent className="flex flex-col items-center py-10">
            <AnimatePresence mode="wait">
              {phase === "idle" && (
                <motion.div
                  key="dropzone"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="flex flex-col items-center gap-3"
                >
                  <div className="rounded-full bg-blue-100 dark:bg-blue-500/10 p-4">
                    <Upload className="size-8 text-blue-600 dark:text-blue-400" />
                  </div>
                  <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
                    Drag & drop your RFP here
                  </p>
                  <p className="text-xs text-slate-400 dark:text-slate-500">
                    PDF, DOCX, or XLSX — up to 50 MB
                  </p>
                </motion.div>
              )}

              {phase !== "idle" && file && (
                <motion.div
                  key="file-info"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="flex w-full flex-col gap-5"
                >
                  {/* File details row */}
                  <div className="flex items-center gap-4">
                    <div className="flex shrink-0 items-center justify-center rounded-lg bg-slate-100 dark:bg-slate-700/60 p-3">
                      {getFileIcon(file.name)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-slate-700 dark:text-slate-200">
                        {file.name}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-400 dark:text-slate-500">
                        {getFileTypeLabel(file.name)} &middot;{" "}
                        {formatSize(file.size)}
                      </p>
                    </div>
                    {phase === "selected" && (
                      <button
                        className="text-xs text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300"
                        onClick={(e) => {
                          e.stopPropagation();
                          setFile(null);
                          setPhase("idle");
                        }}
                      >
                        Remove
                      </button>
                    )}
                  </div>

                  {/* Progress bar */}
                  {(phase === "uploading" ||
                    phase === "parsing" ||
                    phase === "done") && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      className="flex flex-col gap-2"
                    >
                      <Progress
                        value={progress}
                        className="h-2 bg-slate-200 dark:bg-slate-700 [&>[data-slot=progress-indicator]]:bg-blue-500"
                      />
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {phase === "done" ? (
                          <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                            <CheckCircle2 className="size-3" />
                            {totalPages} page{totalPages !== 1 ? "s" : ""}{" "}
                            parsed successfully
                          </span>
                        ) : (
                          statusText
                        )}
                      </p>
                    </motion.div>
                  )}

                  {/* Error state */}
                  {phase === "error" && (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="flex items-center gap-2 rounded-md bg-red-50 dark:bg-red-500/10 px-3 py-2 text-xs text-red-600 dark:text-red-400"
                    >
                      <AlertCircle className="size-4 shrink-0" />
                      {errorMsg}
                    </motion.div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </CardContent>
        </Card>

        {/* Hidden file input */}
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPT_STRING}
          className="hidden"
          onChange={onFileSelect}
        />

        {/* Action buttons */}
        <AnimatePresence mode="wait">
          {phase === "selected" && (
            <motion.div
              key="start-btn"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              className="mt-6 w-full"
            >
              <Button
                onClick={startAnalysis}
                className="w-full bg-blue-600 py-5 text-sm font-semibold text-white hover:bg-blue-500"
                size="lg"
              >
                <Rocket className="size-4" />
                Start Analysis
              </Button>
            </motion.div>
          )}

          {phase === "done" && (
            <motion.div
              key="warroom-btn"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              className="mt-6 w-full"
            >
              <Button
                onClick={goToWarRoom}
                className="w-full bg-emerald-600 py-5 text-sm font-semibold text-white hover:bg-emerald-500"
                size="lg"
              >
                {autoNavCountdown !== null && autoNavCountdown > 0
                  ? `Entering War Room in ${autoNavCountdown}s...`
                  : autoNavCountdown === 0
                    ? "Entering War Room..."
                    : "Enter War Room"}
                <ArrowRight className="size-4" />
              </Button>
            </motion.div>
          )}

          {phase === "error" && (
            <motion.div
              key="retry-btn"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              className="mt-6 w-full"
            >
              <Button
                onClick={() => {
                  setPhase("selected");
                  setProgress(0);
                  setErrorMsg("");
                }}
                variant="outline"
                className="w-full border-slate-300 dark:border-slate-600 py-5 text-sm text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                size="lg"
              >
                Try Again
              </Button>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
