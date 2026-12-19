import { getAccessToken } from './auth';

// Set VITE_API_BASE_URL to https://whosabi.onrender.com (without /api/v1).
const BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, '');

/** The first request can be slow if the server was asleep, so allow a generous wait. */
const TIMEOUT_MS = 30000;

export class ApiError extends Error {
  status: number;
  body: unknown;

  constructor(status: number, body: unknown) {
    super(`Request failed (${status})`);
    this.status = status;
    this.body = body;
  }
}

async function request(path: string, method: 'GET' | 'POST' | 'PATCH', body?: unknown): Promise<unknown> {
  if (!BASE) throw new Error('API base URL is not set');

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), TIMEOUT_MS);
  const token = getAccessToken();

  try {
    const res = await fetch(`${BASE}${path}`, {
      method,
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });

    const text = await res.text();
    let parsed: unknown = null;
    try {
      parsed = text ? JSON.parse(text) : null;
    } catch {
      parsed = text;
    }

    // Local testing only: shows the real server answer so its exact shape can be copied.
    if (import.meta.env.DEV) console.debug(`[api] ${method} ${path} → ${res.status}`, parsed);

    if (!res.ok) throw new ApiError(res.status, parsed);
    return parsed;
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

export interface ChatFilters {
  location?: string;
  category?: 'artisan' | 'digital' | string;
}

/** Returns Sabi's reply text, or null if no backend is configured. Throws if the call fails. */
export async function chatWithSabi(message: string, filters?: ChatFilters): Promise<string | null> {
  if (!BASE) return null;
  const data = await request('/api/v1/assistant/chat', 'POST', filters ? { message, filters } : { message });
  return pickText(data);
}

export interface GenerateProfileInput {
  profession: string;
  specialization: string;
  rough_notes: string;
  tone: 'professional' | string;
}

/** Send only the fields being changed. */
export interface ProfileDraftPatch {
  headline?: string;
  summary?: string;
  skillTags?: string[];
  serviceDescriptions?: Array<{ serviceId: string; description: string }>;
  portfolioCaptions?: Array<{ portfolioItemId: string; caption: string }>;
}

// Response shapes are not known yet, so these return the raw server answer.
export const profileBuilder = {
  generate: (body: GenerateProfileInput) => request('/api/v1/profile-builder/generate', 'POST', body),
  updateDraft: (body: ProfileDraftPatch) => request('/api/v1/profile-builder/draft', 'PATCH', body),
  approve: () => request('/api/v1/profile-builder/approve', 'POST', {}),
  getApproved: () => request('/api/v1/profile-builder/approved', 'GET'),
};

// Local testing only: lets you call the endpoints from the browser console.
if (import.meta.env.DEV) {
  (window as unknown as Record<string, unknown>).whosabiApi = { chatWithSabi, profileBuilder };
}
