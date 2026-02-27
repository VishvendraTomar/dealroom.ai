const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

type SSEHandler = (event: string, data: unknown) => void;

export function createSSEConnection(
  path: string,
  onEvent: SSEHandler,
  onError?: (error: Event) => void
): EventSource {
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

  return eventSource;
}
