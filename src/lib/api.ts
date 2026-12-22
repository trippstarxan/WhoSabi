import { clearTokens, getAccessToken, getRefreshToken, readAuthResponse, setAccessToken, setRefreshToken } from './auth';

/**
 * WhoSabi backend client. Every endpoint in the engineer's API document is listed here with its exact path.
 *
 * Settings (in .env.local, or Vercel's environment variables):
 *   VITE_API_BASE_URL     https://whosabi.onrender.com      (without /api/v1). Without it the app runs in demo mode.
 *   VITE_LIVE_AUTH        1 turns on real sign-up, OTP and login. Leave unset for the safe demo.
 *   VITE_OTP_CHANNEL      email (default) or phone: where the sign-up OTP goes. The backend verifies by email.
 *   VITE_OTP_VERIFY_PATH  Optional. Path that verifies the OTP. Defaults to the documented /api/v1/auth/verify-email.
 *   VITE_OTP_RESEND_PATH  Optional. Path that resends the OTP. Defaults to the documented /api/v1/auth/resend-verification.
 *   VITE_API_CREDENTIALS  1 lets the browser send the refresh cookie. Only works if the backend allows credentials in CORS.
 *
 * The document lists paths but not request bodies, so the field names the backend expects for sign-up, OTP and
 * password reset are collected in AUTH_FIELDS below. Change them there once the engineer confirms.
 */
const BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, '');
export const API_ENABLED = Boolean(BASE);
export const LIVE_AUTH = API_ENABLED && import.meta.env.VITE_LIVE_AUTH === '1';

const CREDENTIALS: RequestCredentials = import.meta.env.VITE_API_CREDENTIALS === '1' ? 'include' : 'same-origin';

/** The first request can be slow if the server was asleep, so allow a generous wait. */
const TIMEOUT_MS = 30000;

/** ASSUMPTIONS: the JSON field names the auth endpoints expect. Confirm with the backend engineer. */
export const AUTH_FIELDS = {
  firstName: 'firstName',
  lastName: 'lastName',
  email: 'email',
  phone: 'phone',
  password: 'password',
  role: 'role',
  otp: 'otp',
  token: 'token',
  newPassword: 'password',
} as const;

export const ROLE_VALUES = { client: 'client', provider: 'provider' } as const;

/** Where the sign-up OTP is sent. The backend's verify-email endpoint takes an email address and a 6-digit otp. */
export const OTP_CHANNEL: 'phone' | 'email' = import.meta.env.VITE_OTP_CHANNEL === 'phone' ? 'phone' : 'email';

/**
 * The document only lists verify-email and resend-verification. If the phone OTP has its own endpoints,
 * set VITE_OTP_VERIFY_PATH and VITE_OTP_RESEND_PATH instead of editing code.
 */
export const AUTH_PATHS = {
  verify: (import.meta.env.VITE_OTP_VERIFY_PATH as string | undefined) || '/api/v1/auth/verify-email',
  resend: (import.meta.env.VITE_OTP_RESEND_PATH as string | undefined) || '/api/v1/auth/resend-verification',
};

/** "Ada Obi Eze" -> { firstName: "Ada", lastName: "Obi Eze" }. Null if only one name was given. */
export function splitName(full: string): { firstName: string; lastName: string } | null {
  const parts = full.trim().split(/\s+/).filter(Boolean);
  return parts.length >= 2 ? { firstName: parts[0], lastName: parts.slice(1).join(' ') } : null;
}

/** "8012345678" -> "+2348012345678" */
export const formatPhone = (national: string) => `+234${national.replace(/\D/g, '').replace(/^0/, '')}`;

/** Who an OTP or a password belongs to: an email address or a Nigerian phone number. */
export type Identity = { email: string } | { phone: string };

/** Email if the text contains "@", otherwise a phone number in +234 form. Null if it looks like neither. */
export function identityFrom(input: string): Identity | null {
  const text = input.trim();
  if (text.includes('@')) return { email: text };
  const digits = text.replace(/\D/g, '');
  return digits.length >= 10 && digits.length <= 13 ? { phone: formatPhone(digits.replace(/^234/, '')) } : null;
}

const identityBody = (identity: Identity) =>
  'email' in identity ? { [AUTH_FIELDS.email]: identity.email } : { [AUTH_FIELDS.phone]: identity.phone };

export class ApiError extends Error {
  status: number;
  body: unknown;

  constructor(status: number, body: unknown) {
    super(messageOf(body) ?? `Request failed (${status})`);
    this.status = status;
    this.body = body;
  }
}

function messageOf(body: unknown): string | undefined {
  if (typeof body === 'string' && body.length < 200) return body;
  if (body && typeof body === 'object') {
    const obj = body as Record<string, unknown>;
    if (Array.isArray(obj.errors)) {
      const messages = (obj.errors as unknown[])
        .map((item) => (typeof item === 'string' ? item : item && typeof item === 'object' ? (item as Record<string, unknown>).message ?? (item as Record<string, unknown>).msg : undefined))
        .filter((text): text is string => typeof text === 'string');
      if (messages.length) return messages.slice(0, 3).join('. ');
    }
    for (const key of ['message', 'error', 'msg']) {
      if (typeof obj[key] === 'string') return obj[key] as string;
    }
    const list = obj.errors;
    if (Array.isArray(list) && list.length) {
      const first = list[0] as unknown;
      if (typeof first === 'string') return first;
      if (first && typeof first === 'object') {
        const item = first as Record<string, unknown>;
        for (const key of ['message', 'msg']) if (typeof item[key] === 'string') return item[key] as string;
      }
    }
  }
  return undefined;
}

/** A message that is safe to show to a person. */
export function friendlyError(error: unknown, fallback: string): string {
  if (error instanceof ApiError) {
    if (error.status === 429) return 'Too many attempts. Please wait a few minutes and try again.';
    return error.status >= 500 ? fallback : error.message;
  }
  if (error instanceof DOMException && error.name === 'AbortError') return 'The server took too long to respond. Try again.';
  if (error instanceof TypeError) return 'Couldn’t reach the server. Check your connection and try again.';
  return fallback;
}

type Method = 'GET' | 'POST' | 'PATCH' | 'DELETE';
interface Options {
  body?: unknown;
  /** For uploads (portfolio images, identity documents). */
  form?: FormData;
  /** Set false for calls made before login. */
  auth?: boolean;
}

let refreshing: Promise<boolean> | null = null;

/** Trades the refresh token (or cookie) for a new access token. Returns false if it can't. */
async function refreshSession(): Promise<boolean> {
  if (!refreshing) {
    refreshing = (async () => {
      try {
        const token = getRefreshToken();
        const data = await send('/api/v1/auth/refresh-token', 'POST', { body: token ? { refreshToken: token } : {}, auth: false }, false);
        const next = readAuthResponse(data);
        if (!next.accessToken) return false;
        setAccessToken(next.accessToken);
        if (next.refreshToken) setRefreshToken(next.refreshToken);
        return true;
      } catch {
        return false;
      } finally {
        refreshing = null;
      }
    })();
  }
  return refreshing;
}

async function send(path: string, method: Method, options: Options = {}, retry = true): Promise<unknown> {
  if (!BASE) throw new Error('API base URL is not set');

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), TIMEOUT_MS);
  const token = options.auth === false ? null : getAccessToken();

  const headers: Record<string, string> = {};
  if (!options.form) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  try {
    const res = await fetch(`${BASE}${path}`, {
      method,
      signal: controller.signal,
      credentials: CREDENTIALS,
      headers,
      body: options.form ?? (options.body === undefined ? undefined : JSON.stringify(options.body)),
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

    if (res.status === 401 && retry && options.auth !== false && !path.includes('/auth/')) {
      if (await refreshSession()) return send(path, method, options, false);
    }
    if (!res.ok) throw new ApiError(res.status, parsed);
    if (typeof parsed === 'string' && parsed.trim().startsWith('<')) throw new ApiError(502, 'The server did not return JSON');
    return parsed;
  } finally {
    window.clearTimeout(timer);
  }
}

const id = (value: string) => encodeURIComponent(value);
const get = (path: string) => send(path, 'GET');
const post = (path: string, body?: unknown, auth = true) => send(path, 'POST', { body, auth });
const patch = (path: string, body?: unknown) => send(path, 'PATCH', { body });
const del = (path: string) => send(path, 'DELETE');
const form = (path: string, method: 'POST' | 'PATCH', data: FormData) => send(path, method, { form: data });

type Body = Record<string, unknown>;

/* -------------------------------------------------------------------------- */
/* 1. /api/v1/auth                                                            */
/* -------------------------------------------------------------------------- */

export const auth = {
  /** POST /register */
  register: (input: { firstName: string; lastName: string; email: string; phone: string; password: string; role: 'client' | 'provider' }) =>
    post(
      '/api/v1/auth/register',
      {
        [AUTH_FIELDS.firstName]: input.firstName,
        [AUTH_FIELDS.lastName]: input.lastName,
        [AUTH_FIELDS.email]: input.email,
        [AUTH_FIELDS.phone]: input.phone,
        [AUTH_FIELDS.password]: input.password,
        [AUTH_FIELDS.role]: ROLE_VALUES[input.role],
      },
      false,
    ),
  /** POST /verify-email by default: the OTP sent to the person's phone (or email). See AUTH_PATHS. */
  verifyOtp: (input: { identity: Identity; otp: string }) =>
    post(AUTH_PATHS.verify, { ...identityBody(input.identity), [AUTH_FIELDS.otp]: input.otp }, false),
  /** POST /resend-verification by default. See AUTH_PATHS. */
  resendOtp: (identity: Identity) => post(AUTH_PATHS.resend, identityBody(identity), false),
  /** POST /login: email and password (the endpoint does not accept a phone number) */
  login: (input: { email: string; password: string }) =>
    post('/api/v1/auth/login', { [AUTH_FIELDS.email]: input.email, [AUTH_FIELDS.password]: input.password }, false),
  /** POST /refresh-token (called automatically when a request returns 401) */
  refreshToken: () => post('/api/v1/auth/refresh-token', getRefreshToken() ? { refreshToken: getRefreshToken() } : {}, false),
  /** POST /logout */
  logout: async () => {
    try {
      await post('/api/v1/auth/logout', getRefreshToken() ? { refreshToken: getRefreshToken() } : {});
    } finally {
      clearTokens();
    }
  },
  /** POST /forgot-password */
  forgotPassword: (identity: Identity) => post('/api/v1/auth/forgot-password', identityBody(identity), false),
  /** POST /reset-password: the token from the emailed reset link, plus the new password */
  resetPassword: (input: { token: string; password: string }) =>
    post('/api/v1/auth/reset-password', { [AUTH_FIELDS.token]: input.token, [AUTH_FIELDS.newPassword]: input.password }, false),
};

/* 2. /api/v1/users */
export const users = {
  /** GET /me */
  me: () => get('/api/v1/users/me'),
};

/* 3. /api/v1/providers */
export const providers = {
  /** POST /profile */
  createProfile: (body: Body) => post('/api/v1/providers/profile', body),
  /** GET /profile */
  getProfile: () => get('/api/v1/providers/profile'),
  /** PATCH /profile */
  updateProfile: (body: Body) => patch('/api/v1/providers/profile', body),
  /** GET /payout/banks */
  payoutBanks: () => get('/api/v1/providers/payout/banks'),
  /** POST /payout/account */
  setPayoutAccount: (body: Body) => post('/api/v1/providers/payout/account', body),
  /** GET /demo (added by the AI team; response shape unknown) */
  demo: () => get('/api/v1/providers/demo'),
};

/* 4. /api/v1/services */
export const services = {
  /** POST / */
  create: (body: Body) => post('/api/v1/services', body),
  /** GET /my-services */
  mine: () => get('/api/v1/services/my-services'),
  /** PATCH /:serviceId */
  update: (serviceId: string, body: Body) => patch(`/api/v1/services/${id(serviceId)}`, body),
  /** DELETE /:serviceId */
  remove: (serviceId: string) => del(`/api/v1/services/${id(serviceId)}`),
  /** GET / (public). Filters, if the backend supports them, go in the query string. */
  list: (query = '') => get(`/api/v1/services${query ? `?${query}` : ''}`),
  /** GET /:serviceId (public) */
  get: (serviceId: string) => get(`/api/v1/services/${id(serviceId)}`),
};

/* 5. /api/v1/bookings */
export const bookings = {
  /** POST / */
  create: (body: Body) => post('/api/v1/bookings', body),
  /** GET /my-bookings */
  mine: () => get('/api/v1/bookings/my-bookings'),
  /** GET /provider-bookings */
  forProvider: () => get('/api/v1/bookings/provider-bookings'),
  /** PATCH /:bookingId/respond */
  respond: (bookingId: string, body: Body) => patch(`/api/v1/bookings/${id(bookingId)}/respond`, body),
  /** PATCH /:bookingId/confirm-price */
  confirmPrice: (bookingId: string, body: Body = {}) => patch(`/api/v1/bookings/${id(bookingId)}/confirm-price`, body),
  /** PATCH /:bookingId/cancel */
  cancel: (bookingId: string, body: Body = {}) => patch(`/api/v1/bookings/${id(bookingId)}/cancel`, body),
  /** PATCH /:bookingId/start */
  start: (bookingId: string) => patch(`/api/v1/bookings/${id(bookingId)}/start`, {}),
  /** PATCH /:bookingId/complete */
  complete: (bookingId: string) => patch(`/api/v1/bookings/${id(bookingId)}/complete`, {}),
  /** PATCH /:bookingId/confirm-completion */
  confirmCompletion: (bookingId: string) => patch(`/api/v1/bookings/${id(bookingId)}/confirm-completion`, {}),
  /** PATCH /:bookingId/dispute */
  dispute: (bookingId: string, body: Body) => patch(`/api/v1/bookings/${id(bookingId)}/dispute`, body),
};

/* 6. /api/v1/admin */
export const admin = {
  /** GET /disputes */
  disputes: () => get('/api/v1/admin/disputes'),
  /** PATCH /disputes/:bookingId/resolve */
  resolveDispute: (bookingId: string, body: Body) => patch(`/api/v1/admin/disputes/${id(bookingId)}/resolve`, body),
  /** GET /verifications/pending */
  pendingVerifications: () => get('/api/v1/admin/verifications/pending'),
  /** PATCH /verifications/:providerId/approve */
  approveProvider: (providerId: string) => patch(`/api/v1/admin/verifications/${id(providerId)}/approve`, {}),
  /** PATCH /verifications/:providerId/reject */
  rejectProvider: (providerId: string, body: Body = {}) => patch(`/api/v1/admin/verifications/${id(providerId)}/reject`, body),
  /** GET /users */
  users: () => get('/api/v1/admin/users'),
  /** GET /users/:userId */
  user: (userId: string) => get(`/api/v1/admin/users/${id(userId)}`),
  /** PATCH /users/:userId/deactivate */
  deactivateUser: (userId: string) => patch(`/api/v1/admin/users/${id(userId)}/deactivate`, {}),
  /** PATCH /users/:userId/reactivate */
  reactivateUser: (userId: string) => patch(`/api/v1/admin/users/${id(userId)}/reactivate`, {}),
  /** GET /reports */
  reports: () => get('/api/v1/admin/reports'),
  /** PATCH /reports/:reportId/status */
  setReportStatus: (reportId: string, body: Body) => patch(`/api/v1/admin/reports/${id(reportId)}/status`, body),
  /** GET /identity-verifications/pending */
  pendingIdentity: () => get('/api/v1/admin/identity-verifications/pending'),
  /** GET /identity-verifications/:verificationId/document (a short-lived link to the document) */
  identityDocument: (verificationId: string) => get(`/api/v1/admin/identity-verifications/${id(verificationId)}/document`),
  /** PATCH /identity-verifications/:verificationId/approve */
  approveIdentity: (verificationId: string) => patch(`/api/v1/admin/identity-verifications/${id(verificationId)}/approve`, {}),
  /** PATCH /identity-verifications/:verificationId/reject */
  rejectIdentity: (verificationId: string, body: Body = {}) =>
    patch(`/api/v1/admin/identity-verifications/${id(verificationId)}/reject`, body),
  /** PATCH /payments/:paymentId/refund (simulated) */
  refund: (paymentId: string) => patch(`/api/v1/admin/payments/${id(paymentId)}/refund`, {}),
  /** PATCH /payments/:paymentId/refund-paystack-test */
  refundPaystackTest: (paymentId: string) => patch(`/api/v1/admin/payments/${id(paymentId)}/refund-paystack-test`, {}),
};

/* 7. /api/v1/reports */
export const reports = {
  /** POST / */
  submit: (body: Body) => post('/api/v1/reports', body),
};

/* 8. /api/v1/portfolios */
export const portfolios = {
  /** POST / (multipart, image upload) */
  create: (data: FormData) => form('/api/v1/portfolios', 'POST', data),
  /** GET /my-portfolio */
  mine: () => get('/api/v1/portfolios/my-portfolio'),
  /** GET /provider/:providerId */
  ofProvider: (providerId: string) => get(`/api/v1/portfolios/provider/${id(providerId)}`),
  /** PATCH /:portfolioId (multipart, image optional) */
  update: (portfolioId: string, data: FormData) => form(`/api/v1/portfolios/${id(portfolioId)}`, 'PATCH', data),
  /** DELETE /:portfolioId */
  remove: (portfolioId: string) => del(`/api/v1/portfolios/${id(portfolioId)}`),
};

/* 9. /api/v1/verifications */
export const verifications = {
  /** POST /submit (multipart, identity document) */
  submit: (data: FormData) => form('/api/v1/verifications/submit', 'POST', data),
  /** GET /my-status */
  myStatus: () => get('/api/v1/verifications/my-status'),
};

/* 10. /api/v1/notifications */
export const notifications = {
  /** GET / */
  list: () => get('/api/v1/notifications'),
  /** PATCH /read-all */
  readAll: () => patch('/api/v1/notifications/read-all', {}),
  /** PATCH /:notificationId/read */
  read: (notificationId: string) => patch(`/api/v1/notifications/${id(notificationId)}/read`, {}),
};

/* 11. /api/v1/reviews */
export const reviews = {
  /** POST / */
  submit: (body: Body) => post('/api/v1/reviews', body),
  /** GET /provider/:providerId */
  ofProvider: (providerId: string) => get(`/api/v1/reviews/provider/${id(providerId)}`),
};

/* 12. /api/v1/payments (POST /paystack/webhook is called by Paystack's servers, never by the app) */
export const payments = {
  /** GET /my-payments */
  mine: () => get('/api/v1/payments/my-payments'),
  /** GET /provider-payments */
  forProvider: () => get('/api/v1/payments/provider-payments'),
  /** POST /paystack/initialize/:bookingId */
  paystackInitialize: (bookingId: string) => post(`/api/v1/payments/paystack/initialize/${id(bookingId)}`, {}),
  /** GET /paystack/verify/:reference */
  paystackVerify: (reference: string) => get(`/api/v1/payments/paystack/verify/${id(reference)}`),
  /** POST /:bookingId/initiate (simulated) */
  initiateSimulated: (bookingId: string) => post(`/api/v1/payments/${id(bookingId)}/initiate`, {}),
  /** PATCH /:paymentId/confirm (simulated) */
  confirmSimulated: (paymentId: string) => patch(`/api/v1/payments/${id(paymentId)}/confirm`, {}),
  /** GET /provider-earnings */
  earnings: () => get('/api/v1/payments/provider-earnings'),
};

/* AI assistant and profile builder (from the first document) ----------------- */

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

/** POST /api/v1/assistant/chat. Returns Sabi's reply text, or null if no backend is configured. Throws if the call fails. */
export async function chatWithSabi(message: string, filters?: ChatFilters): Promise<string | null> {
  if (!BASE) return null;
  const data = await post('/api/v1/assistant/chat', filters ? { message, filters } : { message });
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

/** /api/v1/profile-builder */
export const profileBuilder = {
  /** POST /generate */
  generate: (body: GenerateProfileInput) => post('/api/v1/profile-builder/generate', body),
  /** PATCH /draft */
  updateDraft: (body: ProfileDraftPatch) => patch('/api/v1/profile-builder/draft', body),
  /** POST /approve */
  approve: () => post('/api/v1/profile-builder/approve', {}),
  /** GET /approved */
  getApproved: () => get('/api/v1/profile-builder/approved'),
};

export const api = {
  auth,
  users,
  providers,
  services,
  bookings,
  admin,
  reports,
  portfolios,
  verifications,
  notifications,
  reviews,
  payments,
  profileBuilder,
  chat: chatWithSabi,
};

/* Local testing only: console helpers --------------------------------------- */

if (import.meta.env.DEV) {
  /** Any call, for trying a body before it is wired in: whosabiApi.raw('POST', '/api/v1/auth/register', {...}) */
  const raw = (method: Method, path: string, body?: unknown) => send(path, method, { body });

  /** Calls every read-only endpoint once and prints a table of what answered. Needs a test token in .env.local. */
  const discover = async () => {
    const checks: Array<[string, () => Promise<unknown>]> = [
      ['GET /users/me', users.me],
      ['GET /services', () => services.list()],
      ['GET /notifications', notifications.list],
      ['GET /bookings/my-bookings', bookings.mine],
      ['GET /payments/my-payments', payments.mine],
      ['GET /providers/profile', providers.getProfile],
      ['GET /providers/demo', providers.demo],
      ['GET /verifications/my-status', verifications.myStatus],
      ['GET /portfolios/my-portfolio', portfolios.mine],
      ['GET /providers/payout/banks', providers.payoutBanks],
    ];
    const rows: Array<{ endpoint: string; result: string; preview: string }> = [];
    for (const [endpoint, run] of checks) {
      try {
        const data = await run();
        rows.push({ endpoint, result: 'OK', preview: JSON.stringify(data).slice(0, 180) });
      } catch (error) {
        rows.push({
          endpoint,
          result: error instanceof ApiError ? String(error.status) : 'network or CORS',
          preview: error instanceof ApiError ? JSON.stringify(error.body).slice(0, 180) : String(error),
        });
      }
    }
    console.table(rows);
    return rows;
  };

  (window as unknown as Record<string, unknown>).whosabiApi = { api, chatWithSabi, profileBuilder, raw, discover };
}
