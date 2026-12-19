import { useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppHeader, BottomNav } from './Nav';
import { Sheet } from './Sheet';
import { Button } from './Button';
import { Icon } from './Icons';
import { clearSession, getSession, listJobs } from '../lib/session';
import { toast } from '../lib/toast';

type Panel = 'jobs' | 'account' | 'notifications' | null;

export function AppFrame({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const [panel, setPanel] = useState<Panel>(null);
  const session = getSession();
  const jobs = listJobs();

  const logOut = () => {
    clearSession();
    toast('Signed out');
    navigate('/welcome', { replace: true });
  };

  return (
    <>
      <AppHeader
        onJobs={() => setPanel('jobs')}
        onAccount={() => setPanel('account')}
        onNotifications={() => setPanel('notifications')}
      />
      {children}
      <BottomNav
        onJobs={() => setPanel('jobs')}
        onAccount={() => setPanel('account')}
        unread={jobs.length > 0}
      />

      <Sheet open={panel === 'jobs'} onClose={() => setPanel(null)} title="My Jobs">
        {jobs.length === 0 ? (
          <>
            <p>No service requests yet.</p>
            <p>
              Find a provider you like, send a request, and you’ll be able to track it here from
              start to finish.
            </p>
          </>
        ) : (
          <ul style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {jobs.map((job) => (
              <li
                key={job.id}
                role="button"
                tabIndex={0}
                onClick={() => {
                  setPanel(null);
                  navigate(`/requests/${job.id}`);
                }}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    setPanel(null);
                    navigate(`/requests/${job.id}`);
                  }
                }}
                style={{
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                  padding: 14,
                  borderRadius: 12,
                  background: 'var(--bg)',
                }}
              >
                <span>
                  <strong style={{ display: 'block', color: 'var(--ink)', fontSize: 16 }}>
                    {job.service}
                  </strong>
                  <span style={{ fontSize: 12, color: 'var(--n-500)', display: 'block' }}>
                    {job.providerName} · {job.date}
                  </span>
                  {job.note ? (
                    <span style={{ fontSize: 12, color: 'var(--ink-600)', display: 'block' }}>
                      {job.note}
                    </span>
                  ) : null}
                </span>
                <span className="chip" style={{ color: 'var(--warning)', background: 'var(--warning-bg)', boxShadow: 'none' }}>
                  {job.status === 'agreed' ? 'Agreed' : 'Requested'}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Sheet>

      <Sheet open={panel === 'account'} onClose={() => setPanel(null)} title="Account">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: 48,
              height: 48,
              borderRadius: '50%',
              background: 'var(--surface-2)',
              color: 'var(--ink)',
            }}
          >
            <Icon name="userCircle" size={28} />
          </span>
          <span>
            <strong style={{ display: 'block', color: 'var(--ink)', fontSize: 16, lineHeight: '24px' }}>
              {session?.name ?? 'Danjuma'}
            </strong>
            <span style={{ fontSize: 12 }}>
              {session?.email ?? session?.phone ?? 'Client account'}
            </span>
          </span>
        </div>
        <p>
          {session?.role === 'provider'
            ? 'Provider account · verification increases the jobs you’re matched with.'
            : 'Client account · your requests and payments live here.'}
        </p>
        <div className="sheet__footer">
          <Button variant="outline" onClick={logOut}>
            Log out
          </Button>
        </div>
      </Sheet>

      <Sheet open={panel === 'notifications'} onClose={() => setPanel(null)} title="Notifications">
        <p>You’re all caught up.</p>
        <p>Verification updates, request replies and payment confirmations will appear here.</p>
      </Sheet>
    </>
  );
}
