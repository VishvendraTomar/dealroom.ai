const WS_BASE = process.env.NEXT_PUBLIC_WS_URL || "ws://localhost:8000";

// Ngrok free tier may require skipping browser warning via query param
// (WebSocket API doesn't support custom headers)
const wsUrl = (path: string) => {
  const base = `${WS_BASE}${path}`;
  if (WS_BASE.includes("ngrok")) {
    const sep = base.includes("?") ? "&" : "?";
    return `${base}${sep}ngrok-skip-browser-warning=1`;
  }
  return base;
};

type MessageHandler = (data: Record<string, unknown>) => void;

/**
 * Create a WebSocket connection with auto-reconnect.
 * Returns a cleanup function.
 */
export function createReconnectingWS(
  path: string,
  onMessage: MessageHandler,
  onOpen?: () => void,
  onClose?: () => void
): { close: () => void; send: (data: Record<string, unknown>) => void } {
  let ws: WebSocket | null = null;
  let closed = false;
  let reconnectTimer: ReturnType<typeof setTimeout> | null = null;

  function connect() {
    if (closed) return;
    ws = new WebSocket(wsUrl(path));

    ws.onopen = () => {
      onOpen?.();
    };

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        onMessage(data);
      } catch {
        // ignore non-JSON
      }
    };

    ws.onclose = () => {
      onClose?.();
      if (!closed) {
        reconnectTimer = setTimeout(connect, 3000);
      }
    };

    ws.onerror = () => {
      // onclose will fire after this
    };
  }

  connect();

  return {
    close() {
      closed = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      ws?.close();
    },
    send(data: Record<string, unknown>) {
      if (ws?.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify(data));
      }
    },
  };
}

// Legacy export for backward compatibility
type LegacyHandler = (data: unknown) => void;

export function createWebSocket(
  path: string,
  onMessage: LegacyHandler,
  onOpen?: () => void,
  onClose?: () => void
): WebSocket {
  const ws = new WebSocket(wsUrl(path));

  ws.onopen = () => {
    onOpen?.();
  };

  ws.onmessage = (event) => {
    try {
      const data = JSON.parse(event.data);
      onMessage(data);
    } catch {
      onMessage(event.data);
    }
  };

  ws.onclose = () => {
    onClose?.();
  };

  return ws;
}
