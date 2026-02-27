"use client";

import { useState } from "react";
import {
  CheckCircle2,
  Copy,
  Check,
  ClipboardCopy,
  ExternalLink,
  ArrowRight,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";

// ─── Helpers ──────────────────────────────────────────────

function buildEmailDraft(projectName: string, clientName: string, link: string) {
  return `Subject: Your Interactive Proposal — ${projectName}

Hi ${clientName},

We've prepared an interactive proposal for the ${projectName} project.
Unlike a traditional PDF, this is a living proposal where you can:

✅ Toggle features ON/OFF and see costs update in real-time
📱 Preview a clickable prototype of your application
💬 Ask questions directly — our AI responds instantly

View Your Proposal: ${link}

This link is private and doesn't require login.

Looking forward to your thoughts.
Best regards`;
}

function buildGmailUrl(projectName: string, clientName: string, link: string) {
  const subject = `Your Interactive Proposal — ${projectName}`;
  const body = `Hi ${clientName},

We've prepared an interactive proposal for the ${projectName} project.
Unlike a traditional PDF, this is a living proposal where you can:

- Toggle features ON/OFF and see costs update in real-time
- Preview a clickable prototype of your application
- Ask questions directly — our AI responds instantly

View Your Proposal: ${link}

This link is private and doesn't require login.

Looking forward to your thoughts.
Best regards`;

  return `https://mail.google.com/mail/?view=cm&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

function buildOutlookUrl(projectName: string, clientName: string, link: string) {
  const subject = `Your Interactive Proposal — ${projectName}`;
  const body = `Hi ${clientName},

We've prepared an interactive proposal for the ${projectName} project.
Unlike a traditional PDF, this is a living proposal where you can:

- Toggle features ON/OFF and see costs update in real-time
- Preview a clickable prototype of your application
- Ask questions directly — our AI responds instantly

View Your Proposal: ${link}

This link is private and doesn't require login.

Looking forward to your thoughts.
Best regards`;

  return `https://outlook.office.com/mail/deeplink/compose?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

// ─── Gmail SVG Icon ──────────────────────────────────────

function GmailIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none">
      <path d="M22 6.5V17.5C22 18.88 20.88 20 19.5 20H17V9.95L12 13.45L7 9.95V20H4.5C3.12 20 2 18.88 2 17.5V6.5C2 5.12 3.12 4 4.5 4C5.06 4 5.58 4.18 6 4.5L12 9L18 4.5C18.42 4.18 18.94 4 19.5 4C20.88 4 22 5.12 22 6.5Z" fill="currentColor"/>
    </svg>
  );
}

// ─── Outlook SVG Icon ────────────────────────────────────

function OutlookIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none">
      <path d="M21.5 5H14V8.5L17.25 10.75L21.5 8V5Z" fill="currentColor" opacity="0.7"/>
      <path d="M21.5 9.5L17.25 12L14 9.75V19H21.5C22.33 19 23 18.33 23 17.5V7C23 6.45 22.78 5.95 22.42 5.58L21.5 9.5Z" fill="currentColor" opacity="0.85"/>
      <path d="M2 6L8.5 3L14 6V19L8.5 21L2 19V6Z" fill="currentColor"/>
      <ellipse cx="8" cy="12.5" rx="3" ry="3.5" fill="white" opacity="0.9"/>
    </svg>
  );
}

// ─── Component ────────────────────────────────────────────

export interface ShareDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  proposalUrl: string;
  projectName?: string;
  clientName?: string;
  onNavigate?: () => void;
  showNavigateButton?: boolean;
}

export function ShareDialog({
  open,
  onOpenChange,
  proposalUrl,
  projectName = "Your Project",
  clientName = "there",
  onNavigate,
  showNavigateButton = false,
}: ShareDialogProps) {
  const [linkCopied, setLinkCopied] = useState(false);
  const [draftCopied, setDraftCopied] = useState(false);

  const fullUrl = typeof window !== "undefined" && !proposalUrl.startsWith("http")
    ? `${window.location.origin}${proposalUrl}`
    : proposalUrl;

  const handleCopyLink = () => {
    navigator.clipboard.writeText(fullUrl);
    setLinkCopied(true);
    toast.success("Link copied ✓");
    setTimeout(() => setLinkCopied(false), 2000);
  };

  const handleCopyDraft = () => {
    const draft = buildEmailDraft(projectName, clientName, fullUrl);
    navigator.clipboard.writeText(draft);
    setDraftCopied(true);
    toast.success("Email draft copied ✓");
    setTimeout(() => setDraftCopied(false), 2000);
  };

  const handleGmail = () => {
    toast.info("Opening Gmail...");
    window.open(buildGmailUrl(projectName, clientName, fullUrl), "_blank");
  };

  const handleOutlook = () => {
    toast.info("Opening Outlook...");
    window.open(buildOutlookUrl(projectName, clientName, fullUrl), "_blank");
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md bg-white dark:bg-[#1e293b] border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-slate-900 dark:text-white">
            <CheckCircle2 className="size-5 text-emerald-500" />
            Proposal Ready!
          </DialogTitle>
        </DialogHeader>

        <div className="flex flex-col gap-4 pt-2">
          {/* Copy link row */}
          <div className="flex gap-2">
            <Input
              readOnly
              value={fullUrl}
              className="flex-1 font-mono text-xs dark:bg-slate-800 dark:border-slate-600 dark:text-slate-300"
            />
            <Button
              variant="outline"
              size="icon"
              onClick={handleCopyLink}
              className="shrink-0 border-slate-300 dark:border-slate-600 hover:bg-slate-100 dark:hover:bg-slate-700"
            >
              {linkCopied ? (
                <Check className="size-4 text-emerald-500" />
              ) : (
                <Copy className="size-4" />
              )}
            </Button>
          </div>

          {/* Divider */}
          <div className="flex items-center gap-3">
            <Separator className="flex-1 dark:bg-slate-700" />
            <span className="text-xs text-slate-400 dark:text-slate-500 whitespace-nowrap">
              or send via email
            </span>
            <Separator className="flex-1 dark:bg-slate-700" />
          </div>

          {/* Email actions */}
          <div className="flex flex-col gap-2">
            <Button
              variant="outline"
              onClick={handleCopyDraft}
              className="justify-start border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-slate-900 dark:hover:text-white"
            >
              {draftCopied ? (
                <Check className="size-4 text-emerald-500" />
              ) : (
                <ClipboardCopy className="size-4" />
              )}
              {draftCopied ? "Copied ✓" : "Copy Email Draft"}
            </Button>

            <Button
              variant="outline"
              onClick={handleGmail}
              className="justify-start border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-slate-900 dark:hover:text-white"
            >
              <GmailIcon className="size-4" />
              Open in Gmail
            </Button>

            <Button
              variant="outline"
              onClick={handleOutlook}
              className="justify-start border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-slate-900 dark:hover:text-white"
            >
              <OutlookIcon className="size-4" />
              Open in Outlook
            </Button>
          </div>

          {/* Navigate button (only shown after generation) */}
          {showNavigateButton && onNavigate && (
            <>
              <Separator className="dark:bg-slate-700" />
              <Button
                variant="outline"
                onClick={onNavigate}
                className="border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-slate-900 dark:hover:text-white"
              >
                <ExternalLink className="size-4" />
                View Proposal
                <ArrowRight className="size-4" />
              </Button>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
