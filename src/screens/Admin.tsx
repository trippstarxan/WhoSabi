import { useState, type ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { btnClass } from '../components/Button';
import { Sheet } from '../components/Sheet';
import { useDocumentTitle } from '../lib/hooks';
import { formatNaira } from '../lib/format';
import { ago } from '../lib/notifications';
import { adminLog, isAdminDemo, logAdmin, setAdminDemo } from '../lib/admin';
import { getProviderSetup, saveProviderSetup } from '../lib/providerSetup';
import { firstName, listJobs, updateJob, type Job, getSession } from '../lib/session';
import { toast } from '../lib/toast';

/* Helpers ------------------------------------------------------------------ */

const jobRef = (job: Job, prefix: string) => `${prefix}-${job.id.replace(/\W/g, '').slice(-4).toUpperCase()}`;
const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('') || 'P';

type Escrow = 'held' | 'released' | 'refunded';
const escrowOf = (job: Job): Escrow | null => {
  if (!job.payment) return null;
  if (job.dispute?.resolution === 'refunded') return 'refunded';
  if (job.status === 'completed' || job.dispute?.resolution === 'released') return 'released';
  return 'held';
};

const isOpenDispute = (job: Job) => job.status === 'disputed' && Boolean(job.dispute) && !job.dispute?.resolution;

const JOB_LABEL: Record<string, string> = {
  requested: 'Awaiting reply',
  agreed: 'Payment needed',
  paid: 'Paid',
  awaiting_confirmation: 'Work done',
  completed: 'Completed',
  disputed: 'Disputed',
  accepted: 'Accepted',
};

function Chip({ tone, children }: { tone: 'warn' | 'ok' | 'bad' | 'plain'; children: ReactNode }) {
  return <span className={`adm__chip adm__chip--${tone}`}>{children}</span>;
}

/* Shell -------------------------------------------------------------------- */

function Shell({ title, children }: { title: string; children: ReactNode }) {
  useDocumentTitle(`${title} — Admin (demo)`);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [allowed, setAllowed] = useState(isAdminDemo());

  if (!allowed) {
    return (
      <div className="req-page">
        <div className="req adm__gate">
          <h1 className="t-h2">Admin demo</h1>
          <p className="t-body muted" style={{ marginTop: 8 }}>
            This build has no real administrator login. In production this area is limited to administrator accounts. Enter the demo to see
            how verification and disputes are handled, using the activity from this browser.
          </p>
          <button
            type="button"
            className={btnClass('primary', { size: 'lg', block: true, className: 'req__back-cta' })}
            onClick={() => {
              setAdminDemo(true);
              setAllowed(true);
            }}
          >
            Enter demo admin
          </button>
          <Link className={btnClass('outline', { size: 'lg', block: true, className: 'req__back-cta' })} to="/home">
            Back to the app
          </Link>
        </div>
      </div>
    );
  }

  const jobs = listJobs();
  const setup = getProviderSetup();
  const pendingVerification = setup.submittedAt && setup.status === 'pending' ? 1 : 0;
  const openDisputes = jobs.filter(isOpenDispute).length;

  const nav: Array<{ to?: string; label: string; count?: number }> = [
    { to: '/admin', label: 'Overview' },
    { to: '/admin/users', label: 'Users' },
    { to: '/admin/verification', label: 'Verification', count: pendingVerification },
    { to: '/admin/reports', label: 'Reports and Moderation' },
    { to: '/admin/requests', label: 'Service Requests', count: jobs.length },
    { to: '/admin/transactions', label: 'Transactions' },
    { to: '/admin/disputes', label: 'Disputes', count: openDisputes },
    { to: '/admin/referrals', label: 'Referrals' },
  ];

  return (
    <div className="adm">
      <aside className="adm__side">
        <p className="adm__brand">
          WhoSabi <span>ADMIN</span>
        </p>
        <nav className="adm__nav" aria-label="Admin sections">
          {nav.map((item) =>
            item.to ? (
              <Link key={item.label} to={item.to} className={`adm__link${pathname === item.to ? ' adm__link--on' : ''}`}>
                {item.label}
                {item.count ? <span className="adm__count">{item.count}</span> : null}
              </Link>
            ) : (
              <span key={item.label} className="adm__link adm__link--off" title="Not part of this demo">
                {item.label}
              </span>
            ),
          )}
        </nav>
        <button
          type="button"
          className="adm__exit"
          onClick={() => {
            setAdminDemo(false);
            navigate('/home');
          }}
        >
          Exit admin demo
        </button>
      </aside>

      <main className="adm__main">
        <header className="adm__top">
          <div>
            <h1 className="adm__h1">{title}</h1>
            <p className="adm__date">
              {new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
            </p>
          </div>
          <span className="adm__who">
            <span aria-hidden="true">AD</span> Operation admin (demo)
          </span>
        </header>
        <p className="req__test">
          <strong>Demo admin.</strong> Everything here comes from activity in this browser. There is no real administrator login.
        </p>
        {children}
      </main>
    </div>
  );
}

function Empty({ children }: { children: ReactNode }) {
  return <p className="adm__empty">{children}</p>;
}

/* Overview ----------------------------------------------------------------- */

export function AdminOverview() {
  const jobs = listJobs();
  const setup = getProviderSetup();
  const log = adminLog();
  const pending = Boolean(setup.submittedAt && setup.status === 'pending');
  const disputes = jobs.filter(isOpenDispute);
  const held = jobs.filter((job) => escrowOf(job) === 'held');
  const heldTotal = held.reduce((sum, job) => sum + (job.payment?.amount ?? 0), 0);
  const active = jobs.filter((job) => job.status === 'paid' || job.status === 'awaiting_confirmation').length;
  const releasesPending = jobs.filter((job) => job.status === 'awaiting_confirmation').length;

  return (
    <Shell title="Overview">
      <div className="adm__tiles">
        <div className="adm__tile">
          <span>Pending verification</span>
          <strong>{pending ? 1 : 0}</strong>
        </div>
        <div className="adm__tile">
          <span>Open disputes</span>
          <strong>{disputes.length}</strong>
        </div>
        <div className="adm__tile">
          <span>Active jobs</span>
          <strong>{active}</strong>
        </div>
        <div className="adm__tile">
          <span>Held in escrow (test)</span>
          <strong>{formatNaira(heldTotal)}</strong>
        </div>
        <div className="adm__tile">
          <span>Service requests</span>
          <strong>{jobs.length}</strong>
        </div>
      </div>

      <div className="adm__grid">
        <section className="adm__panel">
          <div className="adm__panel-head">
            <h2>Pending verification submissions</h2>
            <Link to="/admin/verification">View all</Link>
          </div>
          {pending ? (
            <div className="adm__row">
              <span className="adm__av">{initials(setup.providerName ?? 'Provider')}</span>
              <span className="adm__cell">
                <strong>{setup.providerName ?? 'Provider'}</strong>
                <small>{setup.category === 'digital' ? 'Digital freelancer' : 'Artisan'}</small>
              </span>
              <Chip tone="warn">Pending review</Chip>
              <Link className={btnClass('outline', { size: 'sm' })} to="/admin/verification">
                Review
              </Link>
            </div>
          ) : (
            <Empty>No submissions waiting. Sign up as a provider and submit an ID to see one here.</Empty>
          )}
        </section>

        <section className="adm__panel">
          <div className="adm__panel-head">
            <h2>Open disputes</h2>
            <Link to="/admin/disputes">View all</Link>
          </div>
          {disputes.length ? (
            disputes.slice(0, 3).map((job) => (
              <div className="adm__row" key={job.id}>
                <span className="adm__cell">
                  <strong>
                    {jobRef(job, 'D')} · {job.service}
                  </strong>
                  <small>{job.dispute?.reason}</small>
                </span>
                <Link className={btnClass('outline', { size: 'sm' })} to="/admin/disputes">
                  Review
                </Link>
              </div>
            ))
          ) : (
            <Empty>No open disputes.</Empty>
          )}
        </section>

        <section className="adm__panel">
          <div className="adm__panel-head">
            <h2>Transaction activity</h2>
            <Link to="/admin/transactions">View all</Link>
          </div>
          <dl className="pay__kv">
            <div>
              <dt>Held in escrow</dt>
              <dd>{formatNaira(heldTotal)}</dd>
            </div>
            <div>
              <dt>Releases pending</dt>
              <dd>{releasesPending}</dd>
            </div>
            <div>
              <dt>Refunds issued</dt>
              <dd>{jobs.filter((job) => escrowOf(job) === 'refunded').length}</dd>
            </div>
          </dl>
        </section>

        <section className="adm__panel">
          <div className="adm__panel-head">
            <h2>Recent administrative activity</h2>
          </div>
          {log.length ? (
            log.slice(0, 6).map((entry) => (
              <div className="adm__row adm__row--log" key={`${entry.at}-${entry.text}`}>
                <span>{entry.text}</span>
                <small>{ago(entry.at)}</small>
              </div>
            ))
          ) : (
            <Empty>Every administrator action is recorded here.</Empty>
          )}
        </section>
      </div>
    </Shell>
  );
}

/* Verification ------------------------------------------------------------- */

type VTab = 'pending' | 'info_required' | 'verified' | 'rejected';
const V_LABEL: Record<VTab, string> = { pending: 'Pending review', info_required: 'Info requested', verified: 'Approved', rejected: 'Rejected' };

export function AdminVerification() {
  const [, setTick] = useState(0);
  const refresh = () => setTick((n) => n + 1);
  const [tab, setTab] = useState<VTab>('pending');
  const [dialog, setDialog] = useState<'info' | 'reject' | null>(null);
  const [note, setNote] = useState('');

  const setup = getProviderSetup();
  const has = Boolean(setup.submittedAt);
  const status = (setup.status === 'draft' ? 'pending' : setup.status) as VTab;
  const name = setup.providerName ?? 'Provider';
  const count = (key: VTab) => (has && status === key ? 1 : 0);
  const shown = has && status === tab;

  const decide = (next: VTab, patch: { reviewerNote?: string; adminNote?: string }, logText: string, message: string) => {
    saveProviderSetup({ status: next, decidedAt: new Date().toISOString(), reviewerNote: patch.reviewerNote, adminNote: patch.adminNote });
    logAdmin(logText);
    toast(message);
    setDialog(null);
    setNote('');
    setTab(next);
    refresh();
  };

  return (
    <Shell title="Verification">
      <p className="adm__lead">
        {count('pending') ? `${count('pending')} provider submission is waiting for review` : 'No provider submissions are waiting for review'}
      </p>
      <div className="jobs__tabs" role="tablist" aria-label="Verification status">
        {(Object.keys(V_LABEL) as VTab[]).map((key) => (
          <button
            type="button"
            role="tab"
            aria-selected={tab === key}
            key={key}
            className={`chip req__chip${tab === key ? ' chip--active' : ''}`}
            onClick={() => setTab(key)}
          >
            {V_LABEL[key]} · {count(key)}
          </button>
        ))}
      </div>

      {shown ? (
        <section className="adm__panel">
          <div className="adm__row">
            <span className="adm__av">{initials(name)}</span>
            <span className="adm__cell">
              <strong>{name}</strong>
              <small>
                {setup.category === 'digital' ? 'Digital freelancer' : 'Artisan'} · Submitted {setup.submittedAt ? ago(setup.submittedAt) : ''}
              </small>
            </span>
            <Chip tone={status === 'verified' ? 'ok' : status === 'rejected' ? 'bad' : 'warn'}>{V_LABEL[status]}</Chip>
          </div>

          <dl className="pay__kv adm__detail">
            <div>
              <dt>ID type</dt>
              <dd>{setup.idType}</dd>
            </div>
            <div>
              <dt>ID number</dt>
              <dd>•••• {setup.idLast4}</dd>
            </div>
            <div>
              <dt>Name on ID</dt>
              <dd>{setup.idName}</dd>
            </div>
            <div>
              <dt>Front of ID</dt>
              <dd>{setup.files?.front ?? 'Not provided'}</dd>
            </div>
            <div>
              <dt>Back of ID</dt>
              <dd>{setup.files?.back ?? 'Not provided'}</dd>
            </div>
            <div>
              <dt>Selfie holding ID</dt>
              <dd>{setup.files?.selfie ?? 'Not provided'}</dd>
            </div>
            {setup.reviewerNote && status === 'info_required' ? (
              <div>
                <dt>Information requested</dt>
                <dd>{setup.reviewerNote}</dd>
              </div>
            ) : null}
            {setup.adminNote && status === 'rejected' ? (
              <div>
                <dt>Reason</dt>
                <dd>{setup.adminNote}</dd>
              </div>
            ) : null}
          </dl>
          <p className="req__note">
            Documents are only represented by file names in this demo. In production they sit in private storage and administrators open
            them through links that expire after five minutes.
          </p>

          {status === 'pending' ? (
            <div className="jobcard__actions">
              <button
                type="button"
                className={btnClass('primary')}
                onClick={() => decide('verified', {}, `Approved verification · ${name}`, `${name} is now verified`)}
              >
                Approve
              </button>
              <button type="button" className={btnClass('outline')} onClick={() => setDialog('info')}>
                Request more information
              </button>
              <button type="button" className={btnClass('outline')} onClick={() => setDialog('reject')}>
                Reject
              </button>
            </div>
          ) : null}
        </section>
      ) : (
        <Empty>
          {has
            ? `Nothing in “${V_LABEL[tab]}”.`
            : 'No submissions yet. Sign up as a provider (/signup?role=pro), finish the ID step, then come back here.'}
        </Empty>
      )}

      <Sheet open={dialog !== null} onClose={() => { setDialog(null); setNote(''); }} title={dialog === 'reject' ? 'Reject submission' : 'Request more information'}>
        <p>{dialog === 'reject' ? 'Say why this submission can’t be approved. The provider sees this.' : 'Tell the provider exactly what to send. They see this note.'}</p>
        <div className="field" style={{ marginTop: 12 }}>
          <label className="field__label" htmlFor="adm-note">
            Note to the provider
          </label>
          <div className="field__control req__area">
            <textarea id="adm-note" className="field__input" rows={4} value={note} onChange={(event) => setNote(event.target.value)} />
          </div>
        </div>
        <div className="sheet__footer">
          <button
            type="button"
            className={btnClass('primary', { size: 'lg', block: true })}
            onClick={() => {
              if (note.trim().length < 5) {
                toast('Add a short note for the provider');
                return;
              }
              if (dialog === 'reject') {
                decide('rejected', { adminNote: note.trim() }, `Rejected verification · ${name}`, 'Submission rejected');
              } else {
                decide('info_required', { reviewerNote: note.trim() }, `Requested more information · ${name}`, 'Information requested');
              }
            }}
          >
            {dialog === 'reject' ? 'Reject submission' : 'Send request'}
          </button>
        </div>
      </Sheet>
    </Shell>
  );
}

/* Disputes ----------------------------------------------------------------- */

export function AdminDisputes() {
  const [, setTick] = useState(0);
  const refresh = () => setTick((n) => n + 1);
  const [tab, setTab] = useState<'open' | 'resolved'>('open');
  const [target, setTarget] = useState<Job | null>(null);
  const [resolution, setResolution] = useState<'refunded' | 'released'>('refunded');
  const [note, setNote] = useState('');

  const all = listJobs().filter((job) => job.status === 'disputed' && job.dispute);
  const open = all.filter((job) => !job.dispute?.resolution);
  const resolved = all.filter((job) => job.dispute?.resolution);
  const list = tab === 'open' ? open : resolved;

  const resolve = () => {
    if (!target?.dispute) return;
    updateJob(target.id, {
      dispute: { ...target.dispute, resolution, resolvedAt: new Date().toISOString(), adminNote: note.trim() || undefined },
    });
    logAdmin(`${resolution === 'refunded' ? 'Refunded client' : 'Released funds to provider'} · ${jobRef(target, 'D')}`);
    toast(resolution === 'refunded' ? 'Client refunded (test)' : 'Funds released to the provider (test)');
    setTarget(null);
    setNote('');
    setTab('resolved');
    refresh();
  };

  return (
    <Shell title="Disputes">
      <p className="adm__lead">{open.length ? `${open.length} open dispute${open.length > 1 ? 's' : ''}` : 'No open disputes'}</p>
      <div className="jobs__tabs" role="tablist" aria-label="Dispute status">
        {(['open', 'resolved'] as const).map((key) => (
          <button
            type="button"
            role="tab"
            aria-selected={tab === key}
            key={key}
            className={`chip req__chip${tab === key ? ' chip--active' : ''}`}
            onClick={() => setTab(key)}
          >
            {key === 'open' ? `Open · ${open.length}` : `Resolved · ${resolved.length}`}
          </button>
        ))}
      </div>

      {list.length === 0 ? (
        <Empty>
          {tab === 'open'
            ? 'No disputes to review. As a client, pay for a job and use “Raise a dispute” in My Jobs.'
            : 'Resolved disputes appear here.'}
        </Empty>
      ) : (
        list.map((job) => (
          <section className="adm__panel" key={job.id}>
            <div className="adm__row">
              <span className="adm__cell">
                <strong>
                  {jobRef(job, 'D')} · {job.service}
                </strong>
                <small>
                  Provider: {job.providerName} · Raised {job.dispute ? ago(job.dispute.at) : ''}
                </small>
              </span>
              {job.dispute?.resolution ? (
                <Chip tone="ok">{job.dispute.resolution === 'refunded' ? 'Refunded' : 'Released'}</Chip>
              ) : (
                <Chip tone="warn">Open</Chip>
              )}
            </div>
            <dl className="pay__kv adm__detail">
              <div>
                <dt>Client’s reason</dt>
                <dd>{job.dispute?.reason}</dd>
              </div>
              <div>
                <dt>Amount in escrow</dt>
                <dd>{job.payment ? formatNaira(job.payment.amount) : '—'}</dd>
              </div>
              <div>
                <dt>Provider statement</dt>
                <dd>{job.messages?.filter((m) => m.from === 'provider').map((m) => m.text).join(' ') || 'Not yet received'}</dd>
              </div>
              <div>
                <dt>Work photos</dt>
                <dd>
                  {job.attachments?.length
                    ? job.attachments.map((src, i) => <img key={i} src={src} alt={`Attachment ${i + 1}`} width={72} />)
                    : 'None attached'}
                </dd>
              </div>
              {job.dispute?.adminNote ? (
                <div>
                  <dt>Admin note</dt>
                  <dd>{job.dispute.adminNote}</dd>
                </div>
              ) : null}
            </dl>
            {!job.dispute?.resolution ? (
              <div className="jobcard__actions">
                <button
                  type="button"
                  className={btnClass('primary')}
                  onClick={() => {
                    setTarget(job);
                    setResolution('refunded');
                  }}
                >
                  Resolve this dispute
                </button>
                <button
                  type="button"
                  className={btnClass('outline')}
                  onClick={() => {
                    logAdmin(`Requested more evidence · ${jobRef(job, 'D')}`);
                    toast('Request recorded (test). No message is sent');
                  }}
                >
                  Request more evidence
                </button>
              </div>
            ) : null}
          </section>
        ))
      )}

      <Sheet open={target !== null} onClose={() => { setTarget(null); setNote(''); }} title="Resolve dispute">
        <p>Choose where the held funds go. The client and provider are notified.</p>
        <div className="join__cards" role="group" aria-label="Resolution" style={{ margin: '12px 0' }}>
          <button type="button" className="join__card" aria-pressed={resolution === 'refunded'} onClick={() => setResolution('refunded')}>
            <strong>Refund the client</strong>
            <span>The work wasn’t delivered as agreed.</span>
          </button>
          <button type="button" className="join__card" aria-pressed={resolution === 'released'} onClick={() => setResolution('released')}>
            <strong>Release to {target ? firstName(target.providerName, target.providerName) : 'the provider'}</strong>
            <span>The work was delivered as agreed.</span>
          </button>
        </div>
        <div className="field">
          <label className="field__label" htmlFor="adm-resolve-note">
            Note (optional)
          </label>
          <div className="field__control req__area">
            <textarea id="adm-resolve-note" className="field__input" rows={3} value={note} onChange={(event) => setNote(event.target.value)} />
          </div>
        </div>
        <div className="sheet__footer">
          <button type="button" className={btnClass('primary', { size: 'lg', block: true })} onClick={resolve}>
            Confirm resolution
          </button>
        </div>
      </Sheet>
    </Shell>
  );
}

/* Service requests & transactions ------------------------------------------ */

export function AdminRequests() {
  const jobs = [...listJobs()].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return (
    <Shell title="Service Requests">
      <p className="adm__lead">{jobs.length} service request{jobs.length === 1 ? '' : 's'}</p>
      {jobs.length === 0 ? (
        <Empty>No service requests yet.</Empty>
      ) : (
        <section className="adm__panel">
          {jobs.map((job) => (
            <div className="adm__row" key={job.id}>
              <span className="adm__cell">
                <strong>
                  {jobRef(job, 'C')} · {job.service}
                </strong>
                <small>
                  {job.providerName} · {job.budget ? formatNaira(job.budget) : 'No budget'} · {ago(job.createdAt)}
                </small>
              </span>
              <Chip tone={job.status === 'completed' ? 'ok' : job.status === 'disputed' ? 'bad' : 'warn'}>{JOB_LABEL[job.status] ?? job.status}</Chip>
            </div>
          ))}
        </section>
      )}
    </Shell>
  );
}

export function AdminTransactions() {
  const paid = listJobs().filter((job) => job.payment);
  const sum = (state: Escrow) =>
    paid.filter((job) => escrowOf(job) === state).reduce((total, job) => total + (job.payment?.amount ?? 0), 0);

  return (
    <Shell title="Transactions">
      <div className="adm__tiles">
        <div className="adm__tile">
          <span>Held in escrow (test)</span>
          <strong>{formatNaira(sum('held'))}</strong>
        </div>
        <div className="adm__tile">
          <span>Released to providers</span>
          <strong>{formatNaira(sum('released'))}</strong>
        </div>
        <div className="adm__tile">
          <span>Refunded to clients</span>
          <strong>{formatNaira(sum('refunded'))}</strong>
        </div>
      </div>
      <p className="req__note">All amounts are simulated. No real money moves in this build.</p>

      {paid.length === 0 ? (
        <Empty>No payments yet. Pay for a request as a client to see it here.</Empty>
      ) : (
        <section className="adm__panel">
          {paid.map((job) => {
            const state = escrowOf(job);
            return (
              <div className="adm__row" key={job.id}>
                <span className="adm__cell">
                  <strong>
                    {job.payment?.reference} · {job.service}
                  </strong>
                  <small>
                    {job.providerName} · Paid {job.payment ? formatNaira(job.payment.total) : ''} (agreed {job.payment ? formatNaira(job.payment.amount) : ''})
                  </small>
                </span>
                <Chip tone={state === 'released' ? 'ok' : state === 'refunded' ? 'bad' : 'warn'}>
                  {state === 'released' ? 'Released' : state === 'refunded' ? 'Refunded' : 'Held in escrow'}
                </Chip>
              </div>
            );
          })}
        </section>
      )}
    </Shell>
  );
}

/* Monitoring queues -------------------------------------------------------- */

export function AdminUsers() {
  const session = getSession();
  return (
    <Shell title="Users">
      <section className="adm__panel">
        {session ? (
          <div className="adm__row">
            <span className="adm__cell">
              <strong>{session.name || 'Unnamed account'}</strong>
              <small>{session.role} · {session.email ?? session.phone ?? 'No contact saved'}</small>
            </span>
            <Chip tone="ok">Signed in</Chip>
          </div>
        ) : (
          <Empty>No one is signed in on this browser.</Empty>
        )}
      </section>
    </Shell>
  );
}

export function AdminReports() {
  return (
    <Shell title="Reports and Moderation">
      <Empty>No reports to review. Reports aren’t collected in this demo yet.</Empty>
    </Shell>
  );
}

export function AdminReferrals() {
  return (
    <Shell title="Referrals">
      <Empty>No referrals to review. Referral tracking isn’t connected yet.</Empty>
    </Shell>
  );
}
