import { useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppHeader, BottomNav } from './Nav';
import { Sheet } from './Sheet';
import { Button } from './Button';
import { Icon } from './Icons';
import { clearSession, getSession, listJobs } from '../lib/session';
import { toast } from '../lib/toast';
import { LIVE_AUTH, api } from '../lib/api';
import { clearTokens } from '../lib/auth';

type Panel = 'account' | null;

export function AppFrame({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const [panel, setPanel] = useState<Panel>(null);
  const session = getSession();
  const jobs = listJobs();

  const logOut = () => {
    if (LIVE_AUTH) api.auth.logout().catch(() => undefined);
    clearTokens();
    clearSession();
    toast('Signed out');
    navigate('/welcome', { replace: true });
  };

  return (
    <>
      <AppHeader
        onJobs={() => navigate('/jobs')}
        onAccount={() => setPanel('account')}
        onNotifications={() => navigate('/notifications')}
      />
      {children}
      <BottomNav
        onJobs={() => navigate('/jobs')}
        onAccount={() => setPanel('account')}
        unread={jobs.length > 0}
      />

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
          {session?.role === 'provider' ? (
            <Button
              variant="outline"
              onClick={() => {
                setPanel(null);
                navigate('/join/status');
              }}
            >
              Verification status
            </Button>
          ) : null}
          <Button
            variant="outline"
            onClick={() => {
              setPanel(null);
              navigate('/admin');
            }}
          >
            Admin (demo)
          </Button>
          <Button variant="outline" onClick={logOut}>
            Log out
          </Button>
        </div>
      </Sheet>
    </>
  );
}
