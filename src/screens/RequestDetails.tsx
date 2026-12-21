import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Icon } from '../components/Icons';
import { btnClass } from '../components/Button';
import { getProvider } from '../data/providers';
import { useDocumentTitle } from '../lib/hooks';
import { clockTime, formatNaira } from '../lib/format';
import { firstName, getJob, getSession, updateJob, type Job, type ThreadMessage } from '../lib/session';
import { toast } from '../lib/toast';

const newId = () => `m_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;

function banner(job: Job, first: string) {
  switch (job.status) {
    case 'agreed':
      return { title: 'Project scope agreed', sub: 'Your project is ready for payment', done: true };
    case 'paid':
      return { title: 'Payment held securely', sub: `${first} can start. Funds are released when you confirm the work is done`, done: true };
    case 'awaiting_confirmation':
      return { title: `${first} says the job is done`, sub: 'Confirm completion in My Jobs to release the funds', done: true };
    case 'completed':
      return { title: 'Job completed', sub: 'Funds were released to the provider', done: true };
    case 'disputed':
      if (job.dispute?.resolution) {
        return {
          title: 'Dispute resolved',
          sub: job.dispute.resolution === 'refunded' ? 'Your payment was refunded (test)' : `Funds were released to ${first} (test)`,
          done: true,
        };
      }
      return { title: 'Dispute under review', sub: 'A WhoSabi administrator is reviewing this job', done: false };
    default:
      return { title: `Waiting for ${first}`, sub: 'Agree the scope and price in messages to unlock payment', done: false };
  }
}

/** 10b — Request Details & Messages */
export function RequestDetails() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  useDocumentTitle('Request details');

  const [job, setJob] = useState<Job | undefined>(() => getJob(id));
  const [draft, setDraft] = useState('');
  const mounted = useRef(true);
  const endRef = useRef<HTMLDivElement | null>(null);
  const count = job?.messages?.length ?? 0;

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  useEffect(() => {
    if (count > 1) endRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [count]);

  if (!job) {
    return (
      <div className="req-page">
        <div className="req">
          <h1 className="t-h2">Request not found</h1>
          <p className="t-body muted" style={{ marginTop: 8 }}>
            This request is no longer saved on this device.
          </p>
          <Link className={btnClass('primary', { block: true, className: 'req__back-cta' })} to="/home">
            Back to discovery
          </Link>
        </div>
      </div>
    );
  }

  const provider = getProvider(job.providerId);
  const providerFirst = firstName(job.providerName, job.providerName);
  const clientInitial = (getSession()?.name ?? 'D').trim().charAt(0).toUpperCase() || 'D';
  const canPay = job.status === 'agreed' && Boolean(job.budget);
  const status = banner(job, providerFirst);
  const messages = job.messages ?? [];

  const send = () => {
    const text = draft.trim();
    if (!text) return;
    const mine: ThreadMessage = { id: newId(), from: 'client', text, at: new Date().toISOString() };
    const saved = updateJob(job.id, { messages: [...messages, mine] });
    if (saved) setJob(saved);
    setDraft('');

    if (job.status !== 'requested') return;

    // Demo only: with no messaging backend yet, the provider agrees the scope after the first reply.
    window.setTimeout(() => {
      const latest = getJob(job.id);
      if (!latest || latest.status !== 'requested') return;
      const reply: ThreadMessage = {
        id: newId(),
        from: 'provider',
        text: latest.budget
          ? `That works for me. We can go ahead at ${formatNaira(latest.budget)}.`
          : 'That works for me. Let’s go ahead.',
        at: new Date().toISOString(),
      };
      const next = updateJob(latest.id, { status: 'agreed', messages: [...(latest.messages ?? []), reply] });
      if (next && mounted.current) setJob(next);
    }, 1400);
  };

  const rows: Array<[string, string]> = [
    ['Service', job.service],
    ['Project description', job.note],
    ['Location', job.location ?? ''],
    ['Budget', job.budget ? formatNaira(job.budget) : ''],
    ['Start date', job.date],
  ];
  const photos = job.attachments ?? [];

  return (
    <div className="req-page">
      <div className="req">
        <header className="req__head">
          <button type="button" className="iconbtn iconbtn--plain" onClick={() => navigate(-1)} aria-label="Go back">
            <Icon name="arrowLeft" size={24} />
          </button>
          <h1 className="req__title">Request details</h1>
          <span aria-hidden="true" />
        </header>

        <div className="req__status" role="status">
          <span className={`req__status-icon${status.done ? ' req__status-icon--done' : ''}`} aria-hidden="true">
            <Icon name={status.done ? 'check' : 'chatCircleDots'} size={status.done ? 14 : 16} />
          </span>
          <div>
            <p className="req__status-title">{status.title}</p>
            <p className="req__status-sub">{status.sub}</p>
          </div>
        </div>

        <section className="req__card" aria-label="Request summary">
          {rows
            .filter(([, value]) => value)
            .map(([label, value]) => (
              <div className="req__row" key={label}>
                <p className="req__label">{label}</p>
                <p className="req__value">{value}</p>
              </div>
            ))}
          {photos.length ? (
            <div className="req__row">
              <p className="req__label">Attachments</p>
              <p className="req__value">
                {photos.length} {photos.length === 1 ? 'photo' : 'photos'}
              </p>
              <div className="req__photos">
                {photos.map((photo, index) => (
                  <img key={`${index}-${photo.length}`} src={photo} alt={`Attachment ${index + 1}`} />
                ))}
              </div>
            </div>
          ) : null}
        </section>

        <h2 className="req__h2">Messages</h2>
        <section className="req__thread" aria-label="Messages">
          {messages.length === 0 ? (
            <p className="t-small muted">No messages yet. Say hello to {providerFirst}.</p>
          ) : null}

          {messages.map((message) => (
            <div className={`req__msg${message.from === 'client' ? ' req__msg--me' : ''}`} key={message.id}>
              {message.from === 'client' ? (
                <span className="req__av req__av--me" aria-hidden="true">
                  {clientInitial}
                </span>
              ) : (
                <img className="req__av" src={provider?.avatar} alt="" />
              )}
              <div className="req__bubblewrap">
                <p className={message.from === 'client' ? 'bubble bubble--user req__bubble' : 'bubble req__bubble'}>
                  {message.text}
                </p>
                <span className="req__time">{clockTime(message.at)}</span>
              </div>
            </div>
          ))}
          <div ref={endRef} />

          <form
            className="req__composer"
            onSubmit={(event) => {
              event.preventDefault();
              send();
            }}
          >
            <button
              type="button"
              className="sabi__icon"
              aria-label="Add an attachment"
              onClick={() => toast('Attachments in messages arrive with the next release')}
            >
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
                <path d="M12 5v14M5 12h14" />
              </svg>
            </button>
            <input
              type="text"
              aria-label={`Message ${providerFirst}`}
              placeholder="Write a message..."
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
            />
            <button
              type="button"
              className="sabi__icon"
              aria-label="Voice input"
              onClick={() => toast('Voice input arrives with the next release')}
            >
              <Icon name="microphone" size={24} />
            </button>
            <button type="submit" className="sabi__send" disabled={!draft.trim()} aria-label="Send message">
              <Icon name="arrowUp" size={24} />
            </button>
          </form>
        </section>
      </div>

      <div className="req__footer">
        <div className="req__footer-inner">
          {job.status === 'requested' || canPay ? (
            <>
              <button
                type="button"
                className={btnClass('primary', { size: 'lg', block: true })}
                disabled={!canPay}
                onClick={() => navigate(`/requests/${job.id}/pay`)}
              >
                Proceed to payment
              </button>
              <p className="req__caption">
                {canPay
                  ? 'Payment is held securely until the work is done.'
                  : job.status === 'agreed'
                    ? 'This older request has no agreed amount. Send a new request to pay.'
                    : 'You can pay once the scope is agreed.'}
              </p>
            </>
          ) : (
            <Link className={btnClass('primary', { size: 'lg', block: true })} to="/jobs">
              Track this job in My Jobs
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
