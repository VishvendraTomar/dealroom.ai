"use client";

import { useCallback, useRef, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Upload,
  FileText,
  FileSpreadsheet,
  File,
  Rocket,
  AlertCircle,
  Loader2,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { apiUpload } from "@/lib/api";

// ─── File type helpers ────────────────────────────────────

const ACCEPTED_TYPES: Record<string, string[]> = {
  "application/pdf": [".pdf"],
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [".docx"],
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": [".xlsx"],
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

// ─── Component ────────────────────────────────────────────

interface UploadZoneProps {
  onFileUploaded: (sessionId: string) => void;
  /** Inline mode shows a larger drop zone for the dashboard empty state */
  inline?: boolean;
}

export function UploadZone({ onFileUploaded, inline }: UploadZoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [dragOver, setDragOver] = useState(false);

  const handleFile = useCallback((f: File) => {
    setFile(f);
    setErrorMsg("");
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

  const startUpload = useCallback(async () => {
    if (!file || uploading) return;
    setUploading(true);
    setErrorMsg("");

    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await apiUpload<{ session_id: string }>("/api/upload", formData);
      onFileUploaded(res.session_id);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Upload failed");
      setUploading(false);
    }
  }, [file, uploading, onFileUploaded]);

  return (
    <div>
      <Card
        className={`cursor-pointer border-dashed border-2 bg-white dark:bg-[#1e293b] transition-colors ${
          dragOver
            ? "border-blue-400 bg-blue-50 dark:bg-blue-500/10"
            : "border-slate-300 dark:border-slate-600 hover:border-slate-400 dark:hover:border-slate-500"
        }`}
        onClick={() => !file && !uploading && inputRef.current?.click()}
        onDrop={onDrop}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
      >
        <CardContent className={`flex flex-col items-center ${inline ? "py-12" : "py-8"}`}>
          <AnimatePresence mode="wait">
            {!file ? (
              <motion.div
                key="dropzone"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex flex-col items-center gap-3"
              >
                <div className="rounded-full bg-blue-100 dark:bg-blue-500/10 p-4">
                  <Upload className={`${inline ? "size-10" : "size-7"} text-blue-600 dark:text-blue-400`} />
                </div>
                <p className={`${inline ? "text-base" : "text-sm"} font-medium text-slate-600 dark:text-slate-300`}>
                  {inline ? "Drop your first RFP here" : "Drag & drop your RFP"}
                </p>
                <p className="text-xs text-slate-400 dark:text-slate-500">
                  PDF, DOCX, or XLSX — up to 50 MB
                </p>
              </motion.div>
            ) : (
              <motion.div
                key="file-info"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="flex w-full flex-col gap-4"
              >
                <div className="flex items-center gap-4">
                  <div className="flex shrink-0 items-center justify-center rounded-lg bg-slate-100 dark:bg-slate-700/60 p-3">
                    {getFileIcon(file.name)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-slate-700 dark:text-slate-200">
                      {file.name}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-400 dark:text-slate-500">
                      {getFileTypeLabel(file.name)} &middot; {formatSize(file.size)}
                    </p>
                  </div>
                  {!uploading && (
                    <button
                      className="text-xs text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300"
                      onClick={(e) => {
                        e.stopPropagation();
                        setFile(null);
                      }}
                    >
                      Remove
                    </button>
                  )}
                </div>

                {errorMsg && (
                  <div className="flex items-center gap-2 rounded-md bg-red-50 dark:bg-red-500/10 px-3 py-2 text-xs text-red-600 dark:text-red-400">
                    <AlertCircle className="size-4 shrink-0" />
                    {errorMsg}
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </CardContent>
      </Card>

      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT_STRING}
        className="hidden"
        onChange={onFileSelect}
      />

      <AnimatePresence>
        {file && !uploading && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            className="mt-4"
          >
            <Button
              onClick={(e) => {
                e.stopPropagation();
                startUpload();
              }}
              className="w-full bg-blue-600 py-5 text-sm font-semibold text-white hover:bg-blue-500"
              size="lg"
            >
              <Rocket className="size-4" />
              Start Analysis
            </Button>
          </motion.div>
        )}
        {uploading && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            className="mt-4"
          >
            <Button
              disabled
              className="w-full bg-blue-600 py-5 text-sm font-semibold text-white"
              size="lg"
            >
              <Loader2 className="size-4 animate-spin" />
              Uploading...
            </Button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
