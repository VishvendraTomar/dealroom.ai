const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

const isNgrok = API_BASE.includes("ngrok");

type SSEHandler = (event: string, data: unknown) => void;

interface SSEConnection {
  close: () => void;
}

/**
 * Create an SSE connection. Uses fetch-based streaming when going through
 * ngrok (free tier blocks native EventSource with an interstitial page),
 * and native EventSource otherwise.
 */
export function createSSEConnection(
  path: string,
  onEvent: SSEHandler,
  onError?: (error: Event | Error) => void
): SSEConnection {
  if (isNgrok) {
    return createFetchSSE(path, onEvent, onError);
  }

  const eventSource = new EventSource(`${API_BASE}${path}`);

  eventSource.onmessage = (event) => {
    try {
      const data = JSON.parse(event.data);
      onEvent(event.type, data);
    } catch {
      onEvent(event.type, event.data);
    }
  };

  eventSource.onerror = (error) => {
    onError?.(error);
  };

  return { close: () => eventSource.close() };
}

/** Fetch-based SSE that supports custom headers (for ngrok). */
function createFetchSSE(
  path: string,
  onEvent: SSEHandler,
  onError?: (error: Event | Error) => void
): SSEConnection {
  const controller = new AbortController();

  (async () => {
    try {
      const res = await fetch(`${API_BASE}${path}`, {
        headers: {
          Accept: "text/event-stream",
          "ngrok-skip-browser-warning": "1",
        },
        signal: controller.signal,
      });

      if (!res.ok || !res.body) {
        onError?.(new Error(`SSE fetch failed: ${res.status}`));
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          if (line.startsWith("data:")) {
            const raw = line.slice(5).trim();
            if (!raw) continue;
            try {
              const data = JSON.parse(raw);
              onEvent("message", data);
            } catch {
              onEvent("message", raw);
            }
          }
        }
      }
    } catch (err) {
      if ((err as Error).name !== "AbortError") {
        onError?.(err as Error);
      }
    }
  })();

  return { close: () => controller.abort() };
}
