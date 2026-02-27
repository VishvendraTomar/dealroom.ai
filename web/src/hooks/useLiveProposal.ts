"use client";

import { useState } from "react";

export function useLiveProposal(_slug: string) {
  const [proposal, setProposal] = useState<unknown>(null);
  const [isConnected, setIsConnected] = useState(false);

  // TODO: Fetch proposal data from /api/p/{slug}
  // TODO: Connect to WebSocket /ws/proposal/{slug}/client

  return { proposal, isConnected, setProposal, setIsConnected };
}
