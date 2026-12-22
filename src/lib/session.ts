/** Client-side session + job store. No backend is connected in this build. */

export interface Session {
  name: string;
  email?: string;
  phone?: string;
  role: 'client' | 'provider';
  createdAt: string;
}

const SESSION_KEY = 'whosabi.session';

export function getSession(): Session | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Session;
    if (!parsed || typeof parsed.name !== 'string') return null;
    return parsed;
  } catch {
    return null;
  }
}

const NAMES_KEY = 'whosabi.names';

/** Name saved on this device for an email or phone number; survives logout. */
export function rememberedName(id: string): string | undefined {
  try {
    return JSON.parse(localStorage.getItem(NAMES_KEY) ?? '{}')[id.trim().toLowerCase()];
  } catch {
    return undefined;
  }
}

export function setSession(session: Session) {
  try {
    const names = JSON.parse(localStorage.getItem(NAMES_KEY) ?? '{}');
    for (const id of [session.email, session.phone]) {
      if (id && session.name) names[id.trim().toLowerCase()] = session.name;
    }
    localStorage.setItem(NAMES_KEY, JSON.stringify(names));
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } catch {
    /* storage may be unavailable in private mode */
  }
}

export function clearSession() {
  try {
    localStorage.removeItem(SESSION_KEY);
  } catch {
    /* ignore */
  }
}

export function firstName(name: string | undefined, fallback = 'there') {
  const clean = (name ?? '').trim();
  if (!clean) return fallback;
  return clean.split(/\s+/)[0];
}

/* Jobs -------------------------------------------------------------------- */

export interface ThreadMessage {
  id: string;
  from: 'client' | 'provider';
  text: string;
  at: string;
}

export interface JobPayment {
  reference: string;
  amount: number;
  fee: number;
  total: number;
  method: string;
  paidAt: string;
  /** Always true in this build: no real money moves. */
  simulated: true;
}

export interface JobReview {
  rating: number;
  text: string;
  at: string;
}

export interface JobDispute {
  reason: string;
  at: string;
  /** Set by an administrator (demo admin area). */
  resolution?: 'refunded' | 'released';
  resolvedAt?: string;
  adminNote?: string;
}

export interface Job {
  id: string;
  providerId: string;
  providerName: string;
  service: string;
  rate: string;
  date: string;
  note: string;
  status: 'requested' | 'agreed' | 'paid' | 'awaiting_confirmation' | 'completed' | 'disputed' | 'accepted';
  createdAt: string;
  location?: string;
  /** Agreed budget in naira. */
  budget?: number;
  /** Small JPEG data URLs of the photos the client attached. */
  attachments?: string[];
  messages?: ThreadMessage[];
  /** Set when the (simulated) payment goes through. */
  payment?: JobPayment;
  review?: JobReview;
  dispute?: JobDispute;
  /** Set automatically every time the job changes. */
  updatedAt?: string;
}

const JOBS_KEY = 'whosabi.jobs';

export function listJobs(): Job[] {
  try {
    const raw = localStorage.getItem(JOBS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as Job[]) : [];
  } catch {
    return [];
  }
}

export function addJob(job: Omit<Job, 'id' | 'createdAt' | 'status'>): Job {
  const entry: Job = {
    ...job,
    id: `job_${Date.now().toString(36)}`,
    status: 'requested',
    createdAt: new Date().toISOString(),
  };
  try {
    localStorage.setItem(JOBS_KEY, JSON.stringify([entry, ...listJobs()]));
  } catch {
    /* ignore */
  }
  return entry;
}

export function getJob(id: string): Job | undefined {
  return listJobs().find((job) => job.id === id);
}

export function updateJob(id: string, patch: Partial<Omit<Job, 'id'>>): Job | undefined {
  const jobs = listJobs();
  const index = jobs.findIndex((job) => job.id === id);
  if (index === -1) return undefined;
  const next: Job = { ...jobs[index], ...patch, updatedAt: new Date().toISOString() };
  jobs[index] = next;
  try {
    localStorage.setItem(JOBS_KEY, JSON.stringify(jobs));
  } catch {
    /* ignore */
  }
  return next;
}
