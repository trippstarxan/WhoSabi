import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AppFrame } from '../components/AppFrame';
import { Icon } from '../components/Icons';
import { btnClass } from '../components/Button';
import { Sheet } from '../components/Sheet';
import { useDocumentTitle } from '../lib/hooks';
import { formatNaira } from '../lib/format';
import { firstName, listJobs, updateJob, type Job } from '../lib/session';
import { toast } from '../lib/toast';

type Tab = 'all' | 'pending' | 'active' | 'completed' | 'disputed';

const TABS: Array<{ id: Tab; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'pending', label: 'Pending' },
  { id: 'active', label: 'Active' },
  { id: 'completed', label: 'Completed' },
  { id: 'disputed', label: 'Disputed' },
];

const stageOf = (job: Job): Exclude<Tab, 'all'> => {
  if (job.status === 'disputed') return 'disputed';
  if (job.status === 'completed') return 'completed';
  if (job.status === 'paid' || job.status === 'awaiting_confirmation') return 'active';
  return 'pending';
};

const CHIP: Record<string, string> = {
  requested: 'Awaiting reply',
  agreed: 'Payment needed',
  paid: 'Paid',
  awaiting_confirmation: 'Work done',
  completed: 'Completed',
  disputed: 'Disputed',
  accepted: 'Accepted',
};

const STEP: Record<string, number> = { requested: 1, agreed: 2, paid: 3, awaiting_confirmation: 4, completed: 5 };

const sentWhen = (iso: string) => {
  const date = new Date(iso);
  return date.toDateString() === new Date().toDateString()
    ? 'today'
    : date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
};

function Stars({ value, onPick }: { value: number; onPick?: (rating: number) => void }) {
  return (
    <span className="jobs__stars" role={onPick ? 'group' : 'img'} aria-label={onPick ? 'Rating' : `${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => {
        const on = n <= value;
        const star = (
          <span className={on ? 'pcard__star' : 'jobs__star-off'}>
            <Icon name="star" size={onPick ? 32 : 16} />
          </span>
        );
        return onPick ? (
          <button type="button" key={n} aria-label={`${n} star${n > 1 ? 's' : ''}`} aria-pressed={on} onClick={() => onPick(n)}>
            {star}
          </button>
        ) : (
          <span key={n}>{star}</span>
        );
      })}
    </span>
  );
}

type Dialog = { kind: 'confirm' | 'dispute' | 'review'; id: string } | null;

/** My Jobs & engagement tracking (wireframe). Runs on this browser's saved requests until bookings are connected. */
export function MyJobs() {
  useDocumentTitle('My Jobs');
  const navigate = useNavigate();
  const [jobs, setJobs] = useState<Job[]>(() => listJobs());
  const [tab, setTab] = useState<Tab>('all');
  const [dialog, setDialog] = useState<Dialog>(null);
  const [reason, setReason] = useState('');
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');

  const reload = () => setJobs(listJobs());
  const target = dialog ? jobs.find((job) => job.id === dialog.id) : undefined;
  const visible = jobs
    .filter((job) => tab === 'all' || stageOf(job) === tab)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const close = () => {
    setDialog(null);
    setReason('');
    setRating(0);
    setComment('');
  };

  const confirmDone = () => {
    if (!target) return;
    updateJob(target.id, { status: 'completed' });
    toast(`Funds released to ${firstName(target.providerName, target.providerName)} (test)`);
    reload();
    close();
  };

  const raiseDispute = () => {
    if (!target) return;
    if (reason.trim().length < 10) {
      toast('Tell us what went wrong in a sentence or two');
      return;
    }
    updateJob(target.id, { status: 'disputed', dispute: { reason: reason.trim(), at: new Date().toISOString() } });
    toast('Dispute raised. An administrator will review it');
    reload();
    close();
  };

  const saveReview = () => {
    if (!target) return;
    if (!rating) {
      toast('Pick a star rating first');
      return;
    }
    updateJob(target.id, { review: { rating, text: comment.trim(), at: new Date().toISOString() } });
    toast('Thanks for your review');
    reload();
    close();
  };

  return (
    <AppFrame>
      <div className="appshell appshell--nav">
        <div className="jobs">
          <h1 className="t-h3 jobs__title">My Jobs</h1>

          <div className="jobs__tabs" role="tablist" aria-label="Filter jobs">
            {TABS.map((item) => (
              <button
                type="button"
                role="tab"
                aria-selected={tab === item.id}
                className={`chip req__chip${tab === item.id ? ' chip--active' : ''}`}
                key={item.id}
                onClick={() => setTab(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>

          {visible.length === 0 ? (
            <div className="srch__empty">
              <Icon name="briefcase" size={32} />
              <h2 className="t-h4">{jobs.length ? 'Nothing in this tab yet' : 'No service requests yet'}</h2>
              <p>Find a provider you like, send a request, and you’ll be able to track it here from start to finish.</p>
              <div className="srch__empty-actions">
                <Link className={btnClass('primary')} to="/search">
                  Find a provider
                </Link>
              </div>
            </div>
          ) : (
            <div className="jobs__list">
              {visible.map((job) => {
                const first = firstName(job.providerName, job.providerName);
                const amount = job.budget ? formatNaira(job.budget) : null;
                const step = STEP[job.status];
                return (
                  <article className="jobcard" key={job.id}>
                    <div className="jobcard__top">
                      <h2 className="jobcard__title">{job.service}</h2>
                      <span className={`jobcard__chip jobcard__chip--${job.status}`}>{job.status === 'disputed' && job.dispute?.resolution ? 'Resolved' : CHIP[job.status] ?? 'Requested'}</span>
                    </div>
                    <p className="jobcard__meta">
                      {job.providerName}
                      {amount ? ` · ${amount}` : ''}
                    </p>

                    {job.status === 'requested' ? (
                      <p className="jobcard__msg">
                        Request sent {sentWhen(job.createdAt)}. Open the request to message {first}.
                      </p>
                    ) : null}
                    {job.status === 'agreed' ? (
                      <p className="jobcard__msg">
                        {first} agreed the scope for {job.date}. Pay to confirm the booking.
                      </p>
                    ) : null}
                    {job.status === 'paid' ? (
                      <p className="jobcard__msg">
                        {job.payment ? `${formatNaira(job.payment.total)} is held securely. ` : ''}
                        {first} can now start the job.
                      </p>
                    ) : null}
                    {job.status === 'awaiting_confirmation' ? (
                      <p className="jobcard__msg">
                        {amount ? `${amount} is held until you confirm the work is done.` : 'Funds are held until you confirm the work is done.'}
                      </p>
                    ) : null}
                    {job.status === 'completed' ? (
                      job.review ? (
                        <p className="jobcard__msg">
                          <Stars value={job.review.rating} />
                          {job.review.text ? ` ${job.review.text}` : ''}
                        </p>
                      ) : (
                        <p className="jobcard__msg">Rate this job to help other clients.</p>
                      )
                    ) : null}
                    {job.status === 'disputed' ? (
                      <p className="jobcard__msg">
                        {job.dispute?.resolution === 'refunded'
                          ? 'Resolved by a WhoSabi administrator: your payment was refunded (test).'
                          : job.dispute?.resolution === 'released'
                            ? `Resolved by a WhoSabi administrator: funds were released to ${first} (test).`
                            : 'A WhoSabi administrator is reviewing your dispute.'}
                        {job.dispute?.adminNote ? ` Note: ${job.dispute.adminNote}` : ''}
                      </p>
                    ) : null}

                    {step ? (
                      <p className="jobcard__step">
                        Step {step} of 5 ·{' '}
                        {['', 'Waiting for a reply', 'Ready for payment', 'Job in progress', 'Waiting for your confirmation', 'Completed'][step]}
                      </p>
                    ) : null}

                    <div className="jobcard__actions">
                      {job.status === 'agreed' ? (
                        <button type="button" className={btnClass('primary')} onClick={() => navigate(`/requests/${job.id}/pay`)}>
                          Pay now
                        </button>
                      ) : null}
                      {job.status === 'awaiting_confirmation' ? (
                        <button type="button" className={btnClass('primary')} onClick={() => setDialog({ kind: 'confirm', id: job.id })}>
                          Confirm completion
                        </button>
                      ) : null}
                      {job.status === 'completed' && !job.review ? (
                        <button type="button" className={btnClass('primary')} onClick={() => setDialog({ kind: 'review', id: job.id })}>
                          Write a review
                        </button>
                      ) : null}
                      {job.status === 'paid' || job.status === 'awaiting_confirmation' ? (
                        <button type="button" className={btnClass('outline')} onClick={() => setDialog({ kind: 'dispute', id: job.id })}>
                          Raise a dispute
                        </button>
                      ) : null}
                      <button type="button" className={btnClass('outline')} onClick={() => navigate(`/requests/${job.id}`)}>
                        View request
                      </button>
                    </div>

                    {job.status === 'paid' ? (
                      <button
                        type="button"
                        className="jobcard__test"
                        onClick={() => {
                          updateJob(job.id, { status: 'awaiting_confirmation' });
                          reload();
                        }}
                      >
                        (Test) {first} marks the job as done
                      </button>
                    ) : null}
                  </article>
                );
              })}
            </div>
          )}

          <p className="srch__ai">
            Problem with a job? Raise a dispute from its card. A WhoSabi administrator reviews it, never AI.
          </p>
        </div>
      </div>

      <Sheet open={dialog?.kind === 'confirm'} onClose={close} title="Confirm the work is done">
        <p>
          Only confirm if {target ? firstName(target.providerName, target.providerName) : 'the provider'} has finished the
          agreed work. Funds are then released and this can’t be undone.
        </p>
        <div className="sheet__footer">
          <button type="button" className={btnClass('primary', { size: 'lg', block: true })} onClick={confirmDone}>
            Yes, release the funds
          </button>
          <button type="button" className={btnClass('outline', { size: 'lg', block: true })} onClick={close}>
            Not yet
          </button>
        </div>
      </Sheet>

      <Sheet open={dialog?.kind === 'dispute'} onClose={close} title="Raise a dispute">
        <p>A WhoSabi administrator will review what happened. Funds stay held while they do.</p>
        <div className="field" style={{ marginTop: 12 }}>
          <label className="field__label" htmlFor="dispute-reason">
            What went wrong?
          </label>
          <div className="field__control req__area">
            <textarea
              id="dispute-reason"
              className="field__input"
              rows={4}
              placeholder="Describe the problem..."
              value={reason}
              onChange={(event) => setReason(event.target.value)}
            />
          </div>
        </div>
        <div className="sheet__footer">
          <button type="button" className={btnClass('primary', { size: 'lg', block: true })} onClick={raiseDispute}>
            Submit dispute
          </button>
        </div>
      </Sheet>

      <Sheet open={dialog?.kind === 'review'} onClose={close} title="Write a review">
        <p>How was {target ? firstName(target.providerName, target.providerName) : 'the provider'}’s work?</p>
        <div style={{ margin: '12px 0' }}>
          <Stars value={rating} onPick={setRating} />
        </div>
        <div className="field">
          <label className="field__label" htmlFor="review-text">
            Your feedback (optional)
          </label>
          <div className="field__control req__area">
            <textarea
              id="review-text"
              className="field__input"
              rows={4}
              placeholder="What went well? What could be better?"
              value={comment}
              onChange={(event) => setComment(event.target.value)}
            />
          </div>
        </div>
        <div className="sheet__footer">
          <button type="button" className={btnClass('primary', { size: 'lg', block: true })} onClick={saveReview}>
            Submit review
          </button>
        </div>
      </Sheet>
    </AppFrame>
  );
}
