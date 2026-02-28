const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

// Skip ngrok free-tier browser interstitial page
const NGROK_HEADER: Record<string, string> = API_BASE.includes("ngrok")
  ? { "ngrok-skip-browser-warning": "1" }
  : {};

export async function apiFetch<T>(
  path: string,
  options?: RequestInit
): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...NGROK_HEADER,
      ...options?.headers,
    },
    ...options,
  });

  if (!res.ok) {
    throw new Error(`API error: ${res.status} ${res.statusText}`);
  }

  return res.json() as Promise<T>;
}

export async function apiUpload<T>(
  path: string,
  formData: FormData
): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    method: "POST",
    body: formData,
    headers: { ...NGROK_HEADER },
  });

  if (!res.ok) {
    throw new Error(`Upload error: ${res.status} ${res.statusText}`);
  }

  return res.json() as Promise<T>;
}
