/**
 * Demo-only admin access and activity log, kept in this browser.
 * There is NO real admin login in this build: the production admin area must be limited to
 * administrator accounts on the backend.
 */
const FLAG = 'whosabi.adminDemo';
const LOG = 'whosabi.adminLog';

export function isAdminDemo(): boolean {
  try {
    return localStorage.getItem(FLAG) === '1';
  } catch {
    return false;
  }
}

export function setAdminDemo(on: boolean) {
  try {
    if (on) localStorage.setItem(FLAG, '1');
    else localStorage.removeItem(FLAG);
  } catch {
    /* ignore */
  }
}

export interface AdminLogEntry {
  at: string;
  text: string;
}

export function adminLog(): AdminLogEntry[] {
  try {
    const raw = localStorage.getItem(LOG);
    const parsed = raw ? (JSON.parse(raw) as AdminLogEntry[]) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/** A permanent record of every administrator action (security review item 14). */
export function logAdmin(text: string) {
  const next = [{ at: new Date().toISOString(), text }, ...adminLog()].slice(0, 50);
  try {
    localStorage.setItem(LOG, JSON.stringify(next));
  } catch {
    /* ignore */
  }
}
