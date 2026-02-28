"use client";

import { useState } from "react";
import { CreatorNavbar } from "@/components/CreatorNavbar";
import { NewDealDialog } from "@/components/NewDealDialog";

export default function CreatorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [newDealOpen, setNewDealOpen] = useState(false);

  return (
    <div className="flex min-h-screen flex-col">
      <CreatorNavbar onNewDeal={() => setNewDealOpen(true)} />
      <div className="flex-1">{children}</div>
      <NewDealDialog open={newDealOpen} onOpenChange={setNewDealOpen} />
    </div>
  );
}
