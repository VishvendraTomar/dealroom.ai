"use client";

import { useState } from "react";
import { CreatorNavbar } from "@/components/CreatorNavbar";
import { UploadDialog } from "@/components/UploadDialog";

export default function CreatorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [uploadOpen, setUploadOpen] = useState(false);

  return (
    <div className="flex min-h-screen flex-col">
      <CreatorNavbar onNewProposal={() => setUploadOpen(true)} />
      <div className="flex-1">{children}</div>
      <UploadDialog open={uploadOpen} onOpenChange={setUploadOpen} />
    </div>
  );
}
