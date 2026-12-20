import { useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { Icon } from '../components/Icons';
import { btnClass } from '../components/Button';
import { Sheet } from '../components/Sheet';
import { TestBanner } from '../components/TestBanner';
import { getProvider } from '../data/providers';
import { useDocumentTitle } from '../lib/hooks';
import { formatNaira } from '../lib/format';
import { priceBreakdown } from '../lib/fees';
import { firstName, getJob, updateJob } from '../lib/session';

const METHODS = ['Debit card', 'Bank transfer', 'USSD'];

/** 11 — Confirm and pay (simulated: no real money moves) */
export function Payment() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  useDocumentTitle('Confirm and pay');
  const job = getJob(id);
  const [method, setMethod] = useState('Bank transfer');
  const [policy, setPolicy] = useState(false);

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

  const provider = getProvider(job.providerId);
  const providerFirst = firstName(job.providerName, job.providerName);
  const price = priceBreakdown(job.budget);

  const pay = () => {
    const now = new Date();
    const stamp = `${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
    const reference = `WS-${stamp}-${Math.floor(1000 + Math.random() * 9000)}`;
    updateJob(job.id, {
      status: 'paid',
      payment: {
        reference,
        amount: price.amount,
        fee: price.fee,
        total: price.total,
        method,
        paidAt: now.toISOString(),
        simulated: true,
      },
    });
    navigate(`/requests/${job.id}/paid`, { replace: true });
  };

  return (
    <div className="req-page">
      <div className="req">
        <header className="req__head">
          <button type="button" className="iconbtn iconbtn--plain" onClick={() => navigate(-1)} aria-label="Go back">
            <Icon name="arrowLeft" size={24} />
          </button>
          <h1 className="req__title">Confirm and pay</h1>
          <span aria-hidden="true" />
        </header>

        <TestBanner />

        <div className="req__who pay__who">
          {provider ? <img src={provider.avatar} alt="" /> : null}
          <div>
            <p className="req__who-name">{job.providerName}</p>
            <p className="req__who-trade">{provider?.trade ?? 'Service provider'}</p>
          </div>
        </div>

        <section className="req__card req__card--pad" aria-label="Agreed service details">
          <h2 className="pay__h">Agreed service details</h2>
          <dl className="pay__kv">
            <div>
              <dt>Service</dt>
              <dd>{job.service}</dd>
            </div>
            <div>
              <dt>When</dt>
              <dd>{job.date}</dd>
            </div>
            {job.location ? (
              <div>
                <dt>Where</dt>
                <dd>{job.location}</dd>
              </div>
            ) : null}
          </dl>
        </section>

        <section className="req__card req__card--pad" aria-label="Price breakdown">
          <h2 className="pay__h">Price breakdown</h2>
          <dl className="pay__kv">
            <div>
              <dt>Agreed service amount</dt>
              <dd>{formatNaira(price.amount)}</dd>
            </div>
            <div>
              <dt>Transaction fee</dt>
              <dd>{formatNaira(price.fee)}</dd>
            </div>
            <div className="pay__total">
              <dt>Total you pay</dt>
              <dd>{formatNaira(price.total)}</dd>
            </div>
          </dl>
          <p className="req__note">
            {providerFirst} receives {formatNaira(price.providerReceives)} after WhoSabi’s 10% commission (
            {formatNaira(price.commission)}). All charges are shown before you pay.
          </p>
        </section>

        <h2 className="req__h2 req__h2--gap">How your payment is protected</h2>
        <ol className="pay__steps">
          <li>You pay. Funds are held.</li>
          <li>The provider does the job.</li>
          <li>You confirm. Funds are released.</li>
        </ol>

        <h2 className="req__h2 req__h2--gap">Payment method</h2>
        <div className="pay__methods" role="group" aria-label="Payment method">
          {METHODS.map((item) => (
            <button
              type="button"
              className="req__method pay__method"
              aria-pressed={method === item}
              key={item}
              onClick={() => setMethod(item)}
            >
              <strong>{item}</strong>
            </button>
          ))}
        </div>

        <button type="button" className="pay__policy" onClick={() => setPolicy(true)}>
          Cancellation and refund policy
        </button>
      </div>

      <div className="req__footer">
        <div className="req__footer-inner">
          <button type="button" className={btnClass('primary', { size: 'lg', block: true })} onClick={pay}>
            Pay {formatNaira(price.total)} (test)
          </button>
          <p className="req__caption">Simulated payment. By paying you accept the WhoSabi terms.</p>
        </div>
      </div>

      <Sheet open={policy} onClose={() => setPolicy(false)} title="Cancellation and refund policy">
        <p>
          The final cancellation and refund rules will be published before real payments are switched
          on. They will cover cancelling before work starts, work that isn’t delivered, and disputes
          reviewed by a WhoSabi administrator.
        </p>
        <p>In this test environment no real money moves, so there is nothing to refund.</p>
        <div className="sheet__footer">
          <button type="button" className={btnClass('primary', { size: 'lg', block: true })} onClick={() => setPolicy(false)}>
            Got it
          </button>
        </div>
      </Sheet>
    </div>
  );
}
