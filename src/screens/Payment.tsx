import { useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { Icon } from '../components/Icons';
import { btnClass } from '../components/Button';
import { useDocumentTitle } from '../lib/hooks';
import { formatNaira } from '../lib/format';
import { firstName, getJob } from '../lib/session';
import { toast } from '../lib/toast';

function BankIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 9.5 12 4l9 5.5" />
      <path d="M4 20h16M5.5 9.5V17M9.8 9.5V17M14.2 9.5V17M18.5 9.5V17" />
    </svg>
  );
}

/** 11 — Payment & Escrow */
export function Payment() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  useDocumentTitle('Payment & escrow');
  const job = getJob(id);
  const [method, setMethod] = useState<'bank' | null>('bank');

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

  // Payment only opens once the scope is agreed.
  if (job.status !== 'agreed' || !job.budget) return <Navigate to={`/requests/${job.id}`} replace />;

  const providerFirst = firstName(job.providerName, job.providerName);
  const total = formatNaira(job.budget);

  return (
    <div className="req-page">
      <div className="req">
        <header className="req__head">
          <button type="button" className="iconbtn iconbtn--plain" onClick={() => navigate(-1)} aria-label="Go back">
            <Icon name="arrowLeft" size={24} />
          </button>
          <h1 className="req__title">Payment &amp; escrow</h1>
          <span aria-hidden="true" />
        </header>

        <h2 className="t-h2 req__lead">Here’s the breakdown</h2>
        <p className="t-body muted req__sub">Take a moment to review the details</p>

        <section className="req__card req__card--pad" aria-label="Payment breakdown">
          <p className="req__label">Agreed service fee</p>
          <p className="req__amount">{total}</p>
          <p className="req__note">Professional fee agreed with {providerFirst}</p>

          <p className="req__label req__label--gap">Payment protection</p>
          <p className="req__value">Your payment is being held securely until the agreed work is completed</p>

          <hr className="req__divider" />

          <p className="req__label">Total due now</p>
          <p className="req__amount">{total}</p>
        </section>

        <h2 className="req__h2 req__h2--gap">How would you like to pay?</h2>
        <button
          type="button"
          className="req__method"
          aria-pressed={method === 'bank'}
          onClick={() => setMethod('bank')}
        >
          <BankIcon />
          <span>
            <strong>Bank transfer</strong>
            <span className="req__method-sub">Pay from any Nigerian bank account</span>
          </span>
        </button>
      </div>

      <div className="req__footer">
        <div className="req__footer-inner">
          <button
            type="button"
            className={btnClass('primary', { size: 'lg', block: true })}
            disabled={!method}
            onClick={() => toast('Payments aren’t switched on yet, so nothing was charged')}
          >
            Pay {total}
          </button>
          <p className="req__caption">Held securely until the work is done.</p>
        </div>
      </div>
    </div>
  );
}
