/**
 * Provider sign-up progress (category + identity verification), kept in this browser only.
 * For privacy it stores file NAMES and the last 4 characters of the ID number, never the
 * images or the full number. Replace with the verification endpoints once login is connected.
 */
export type VerificationStatus = 'draft' | 'pending' | 'info_required' | 'verified' | 'rejected';

export const ID_TYPES = ['National ID (NIN)', 'International passport', 'Driver’s licence', 'Voter’s card'];

export interface PublicProfile {
  name: string; job: string; skills: string; city: string; coverage: string;
  available: string; service: string; price: string;
  bio?: string; photo?: string; work?: string; published?: boolean;
}

export interface ProviderSetup {
  profile?: PublicProfile;
  category?: 'artisan' | 'digital';
  idType?: string;
  idName?: string;
  idLast4?: string;
  files?: { front?: string; back?: string; selfie?: string };
  status: VerificationStatus;
  providerName?: string;
  submittedAt?: string;
  /** What the reviewer asked for when more information is needed. */
  reviewerNote?: string;
  /** When an administrator last decided, and why a submission was rejected. */
  decidedAt?: string;
  adminNote?: string;
}

const KEY = 'whosabi.providerSetup';

export function getProviderSetup(): ProviderSetup {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as ProviderSetup;
      if (parsed && typeof parsed === 'object') return { ...parsed, status: parsed.status ?? 'draft' };
    }
  } catch {
    /* ignore */
  }
  return { status: 'draft' };
}

export function saveProviderSetup(patch: Partial<ProviderSetup>): ProviderSetup {
  const next = { ...getProviderSetup(), ...patch };
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* ignore */
  }
  return next;
}
