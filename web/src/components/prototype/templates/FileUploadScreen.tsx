"use client";

import { Upload, File, FileText, Image, X, Check } from "lucide-react";

interface FileUploadScreenProps {
  title?: string;
  primaryColor?: string;
  items?: unknown[];
  variant?: "mobile" | "desktop";
}

const FILES = [
  { name: "Project_Brief.pdf", size: "2.4 MB", progress: 100, icon: FileText, type: "pdf" },
  { name: "Design_Mockups.png", size: "8.1 MB", progress: 100, icon: Image, type: "image" },
  { name: "Requirements.docx", size: "1.2 MB", progress: 72, icon: File, type: "doc" },
];

export function FileUploadScreen({
  title = "Upload Files",
  primaryColor = "#3b82f6",
  variant = "mobile",
}: FileUploadScreenProps) {
  const desktop = variant === "desktop";

  return (
    <div className={`flex h-full flex-col overflow-y-auto ${desktop ? "px-8 pt-6 pb-4" : "px-5 pt-4 pb-4"}`}>
      <p className={`font-bold text-gray-900 ${desktop ? "text-xl" : "text-lg"}`}>{title}</p>
      <p className="text-xs text-gray-500 mt-1">Upload documents, images, and files</p>

      {/* Drop zone */}
      <div
        className="mt-4 flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-6 text-center"
        style={{ borderColor: `${primaryColor}50` }}
      >
        <div
          className="flex size-12 items-center justify-center rounded-xl mb-3"
          style={{ backgroundColor: `${primaryColor}12` }}
        >
          <Upload className="size-6" style={{ color: primaryColor }} />
        </div>
        <p className="text-sm font-medium text-gray-700">
          Drag & drop files here
        </p>
        <p className="text-xs text-gray-400 mt-1">or click to browse</p>
        <button
          className="mt-3 rounded-lg px-4 py-2 text-xs font-semibold text-white"
          style={{ backgroundColor: primaryColor }}
        >
          Browse Files
        </button>
        <p className="text-[10px] text-gray-400 mt-2">
          PDF, DOCX, PNG, JPG up to 25MB
        </p>
      </div>

      {/* File list */}
      <p className="text-sm font-semibold text-gray-900 mt-5 mb-2">Uploaded Files</p>
      <div className="space-y-2">
        {FILES.map((file) => {
          const Icon = file.icon;
          const done = file.progress === 100;
          return (
            <div
              key={file.name}
              className="rounded-xl border border-gray-100 bg-white p-3"
            >
              <div className="flex items-center gap-3">
                <div
                  className="flex size-9 shrink-0 items-center justify-center rounded-lg"
                  style={{ backgroundColor: `${primaryColor}12` }}
                >
                  <Icon className="size-4" style={{ color: primaryColor }} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 truncate">{file.name}</p>
                  <p className="text-[10px] text-gray-400">{file.size}</p>
                </div>
                {done ? (
                  <div className="flex size-6 items-center justify-center rounded-full bg-emerald-100">
                    <Check className="size-3 text-emerald-600" />
                  </div>
                ) : (
                  <button className="p-1">
                    <X className="size-4 text-gray-400" />
                  </button>
                )}
              </div>
              {/* Progress bar */}
              {!done && (
                <div className="mt-2 h-1.5 rounded-full bg-gray-100 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${file.progress}%`,
                      backgroundColor: primaryColor,
                    }}
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
