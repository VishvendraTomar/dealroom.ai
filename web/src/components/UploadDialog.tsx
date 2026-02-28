"use client";

import { useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { UploadZone } from "@/components/UploadZone";

interface UploadDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function UploadDialog({ open, onOpenChange }: UploadDialogProps) {
  const router = useRouter();

  const handleUploaded = useCallback(
    (sessionId: string) => {
      onOpenChange(false);
      router.push(`/war-room/${sessionId}`);
    },
    [onOpenChange, router]
  );

  const handleViewExisting = useCallback(
    (id: string, slug: string) => {
      onOpenChange(false);
      router.push(`/p/${slug}`);
    },
    [onOpenChange, router]
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg bg-white dark:bg-[#1e293b] border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white">
        <DialogHeader>
          <DialogTitle className="text-slate-900 dark:text-white">
            New Proposal
          </DialogTitle>
        </DialogHeader>
        <UploadZone onFileUploaded={handleUploaded} onViewExisting={handleViewExisting} />
      </DialogContent>
    </Dialog>
  );
}
