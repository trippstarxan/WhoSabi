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

export function setSession(session: Session) {
  try {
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

export function firstName(name: string | undefined, fallback = 'Danjuma') {
  const clean = (name ?? '').trim();
  if (!clean) return fallback;
  return clean.split(/\s+/)[0];
}

/* Jobs -------------------------------------------------------------------- */

export interface Job {
  id: string;
  providerId: string;
  providerName: string;
  service: string;
  rate: string;
  date: string;
  note: string;
  status: 'requested' | 'accepted' | 'completed';
  createdAt: string;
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
