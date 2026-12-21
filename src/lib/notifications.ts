import { formatNaira } from './format';
import { getProviderSetup } from './providerSetup';
import { firstName, getSession, listJobs } from './session';

export interface Notice {
  id: string;
  at: string;
  title: string;
  body?: string;
  to?: string;
}

const SEEN_KEY = 'whosabi.notifSeen';

/** Builds the list from what actually happened in this browser. Replace with the notifications endpoint later. */
export function buildNotices(): Notice[] {
  const notices: Notice[] = [];

  for (const job of listJobs()) {
    const first = firstName(job.providerName, job.providerName);
    const amount = job.budget ? formatNaira(job.budget) : '';
    const changed = job.updatedAt ?? job.createdAt;

    notices.push({ id: `${job.id}-sent`, at: job.createdAt, title: `Request sent to ${job.providerName}`, body: job.service, to: `/requests/${job.id}` });
    if (job.status === 'agreed') {
      notices.push({ id: `${job.id}-agreed`, at: changed, title: `${first} agreed the scope`, body: amount ? `Pay ${amount} to confirm the booking` : 'Ready for payment', to: `/jobs` });
    }
    if (job.payment) {
      notices.push({ id: `${job.id}-paid`, at: job.payment.paidAt, title: 'Payment held securely (test)', body: `${formatNaira(job.payment.total)} for ${job.service}`, to: `/jobs` });
    }
    if (job.status === 'awaiting_confirmation') {
      notices.push({ id: `${job.id}-done`, at: changed, title: `${first} marked the job as done`, body: 'Confirm completion to release the funds', to: `/jobs` });
    }
    if (job.status === 'completed') {
      notices.push({ id: `${job.id}-completed`, at: changed, title: 'Job completed', body: job.service, to: `/jobs` });
    }
    if (job.dispute) {
      notices.push({ id: `${job.id}-dispute`, at: job.dispute.at, title: 'Dispute raised', body: 'A WhoSabi administrator will review it', to: `/jobs` });
      if (job.dispute.resolution && job.dispute.resolvedAt) {
        notices.push({
          id: `${job.id}-resolved`,
          at: job.dispute.resolvedAt,
          title: 'Dispute resolved',
          body: job.dispute.resolution === 'refunded' ? 'The funds were refunded to you (test)' : `The funds were released to ${first} (test)`,
          to: `/jobs`,
        });
      }
    }
  }

  if (getSession()?.role === 'provider') {
    const setup = getProviderSetup();
    if (setup.submittedAt) {
      notices.push({ id: 'verify-submitted', at: setup.submittedAt, title: 'ID submitted for review', body: 'An administrator will review it', to: '/join/status' });
    }
    if (setup.decidedAt && setup.status === 'verified') {
      notices.push({ id: 'verify-ok', at: setup.decidedAt, title: 'You’re verified', body: 'Clients can now see your verified badge', to: '/join/status' });
    }
    if (setup.decidedAt && setup.status === 'info_required') {
      notices.push({ id: 'verify-info', at: setup.decidedAt, title: 'More information needed', body: setup.reviewerNote, to: '/join/status' });
    }
    if (setup.decidedAt && setup.status === 'rejected') {
      notices.push({ id: 'verify-no', at: setup.decidedAt, title: 'Verification not approved', body: setup.adminNote, to: '/join/status' });
    }
  }

  return notices.sort((a, b) => b.at.localeCompare(a.at)).slice(0, 30);
}

function lastSeen(): string {
  try {
    return localStorage.getItem(SEEN_KEY) ?? '';
  } catch {
    return '';
  }
}

export function unreadCount(): number {
  const seen = lastSeen();
  return buildNotices().filter((notice) => notice.at > seen).length;
}

export function markNoticesSeen() {
  try {
    localStorage.setItem(SEEN_KEY, new Date().toISOString());
  } catch {
    /* ignore */
  }
}

export function isUnread(notice: Notice): boolean {
  return notice.at > lastSeen();
}

export function ago(iso: string): string {
  const then = new Date(iso);
  const minutes = Math.round((Date.now() - then.getTime()) / 60000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes} min ago`;
  const time = then.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  if (then.toDateString() === new Date().toDateString()) return `Today, ${time}`;
  return then.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}
