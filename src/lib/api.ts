const BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, '');

async function request(path: string, method: 'GET' | 'POST' | 'PATCH', body?: unknown, timeoutMs = 15000): Promise<unknown> {
  if (!BASE) throw new Error('API base URL is not set');
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`${BASE}${path}`, {
      method,
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        // Authorization: `Bearer ${token}`, // add once the engineer confirms how login works
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (!res.ok) throw new Error(`Request failed (${res.status})`);
    return await res.json();
  } finally {
    window.clearTimeout(timer);
  }
}

// Finds the reply text, whatever name the engineer gave the field.
function pickText(data: unknown): string | null {
  if (typeof data === 'string') return data;
  if (data && typeof data === 'object') {
    const obj = data as Record<string, unknown>;
    for (const key of ['reply', 'message', 'response', 'answer', 'text', 'content']) {
      if (typeof obj[key] === 'string') return obj[key] as string;
    }
    if (obj.data) return pickText(obj.data);
  }
  return null;
}

/** Returns Sabi's reply, or null if no backend is configured. */
export async function chatWithSabi(message: string): Promise<string | null> {
  if (!BASE) return null;
  const data = await request('/api/v1/assistant/chat', 'POST', { message }); // "message" is a guess
  return pickText(data);
}

export const profileBuilder = {
  generate: (body: unknown) => request('/api/v1/profile-builder/generate', 'POST', body),
  updateDraft: (body: unknown) => request('/api/v1/profile-builder/draft', 'PATCH', body),
  approve: (body: unknown) => request('/api/v1/profile-builder/approve', 'POST', body),
  getApproved: () => request('/api/v1/profile-builder/approved', 'GET'),
};