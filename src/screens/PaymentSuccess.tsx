import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { Icon } from '../components/Icons';
import { btnClass } from '../components/Button';
import { TestBanner } from '../components/TestBanner';
import { useDocumentTitle } from '../lib/hooks';
import { formatNaira } from '../lib/format';
import { priceBreakdown } from '../lib/fees';
import { firstName, getJob } from '../lib/session';

const stamp = (iso: string) =>
  new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

/** Payment confirmation (simulated: no real money moves) */
export function PaymentSuccess() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  useDocumentTitle('Payment successful');
  const job = getJob(id);

  if (!job || !job.payment) return <Navigate to={job ? `/requests/${job.id}` : '/home'} replace />;

  const { payment } = job;
  const providerFirst = firstName(job.providerName, job.providerName);
  const price = priceBreakdown(payment.amount);

  return (
    <div className="req-page">
      <div className="req paid">
        <TestBanner>This payment was simulated. No real money moved.</TestBanner>

        <div className="paid__hero" role="status">
          <span className="paid__tick" aria-hidden="true">
            <Icon name="check" size={28} />
          </span>
          <h1 className="t-h2">Payment successful</h1>
          <p className="muted">Paid on {stamp(payment.paidAt)}</p>
        </div>

        <section className="req__card req__card--pad" aria-label="Receipt">
          <p className="req__value">
            <strong>{job.service}</strong> · {job.providerName}
          </p>
          <dl className="pay__kv">
            <div>
              <dt>Reference</dt>
              <dd>{payment.reference}</dd>
            </div>
            <div>
              <dt>Agreed service amount</dt>
              <dd>{formatNaira(payment.amount)}</dd>
            </div>
            <div>
              <dt>Transaction fee</dt>
              <dd>{formatNaira(payment.fee)}</dd>
            </div>
            <div className="pay__total">
              <dt>Total paid</dt>
              <dd>{formatNaira(payment.total)}</dd>
            </div>
          </dl>
        </section>

        <ol className="paid__timeline">
          <li>
            <strong>Payment received</strong>
            <span>
              {formatNaira(payment.total)} paid via {payment.method}
            </span>
          </li>
          <li>
            <strong>Funds held securely</strong>
            <span>WhoSabi holds your payment until you confirm the job is done</span>
          </li>
          <li>
            <strong>{providerFirst} completes the job</strong>
            <span>{job.date}{job.location ? ` · ${job.location}` : ''}</span>
          </li>
          <li>
            <strong>You confirm and funds are released</strong>
            <span>
              {providerFirst} receives {formatNaira(price.providerReceives)} after WhoSabi’s 10% commission
            </span>
          </li>
        </ol>
      </div>

      <div className="req__footer">
        <div className="req__footer-inner paid__actions">
          <Link className={btnClass('primary', { size: 'lg', block: true })} to="/jobs">
            Track this job
          </Link>
          <button
            type="button"
            className={btnClass('outline', { size: 'lg', block: true })}
            onClick={() => navigate(`/requests/${job.id}`)}
          >
            Message {providerFirst}
          </button>
          <Link className={btnClass('outline', { size: 'lg', block: true })} to="/home">
            Back to Home
          </Link>
        </div>
      </div>
    </div>
  );
}
