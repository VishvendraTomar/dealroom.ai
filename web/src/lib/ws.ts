const WS_BASE = process.env.NEXT_PUBLIC_WS_URL || "ws://localhost:8000";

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
    ws = new WebSocket(`${WS_BASE}${path}`);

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
  const ws = new WebSocket(`${WS_BASE}${path}`);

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
