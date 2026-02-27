"use client";

import { useState } from "react";

export function useWarRoom(_sessionId: string) {
  const [messages, setMessages] = useState<unknown[]>([]);
  const [isConnected, setIsConnected] = useState(false);

  // TODO: Connect to SSE endpoint /api/session/{id}/stream
  // TODO: Handle all event types: agent_start, agent_stream, agent_flag, etc.

  return { messages, isConnected, setMessages, setIsConnected };
}
