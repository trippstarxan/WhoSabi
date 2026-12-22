import { useNavigate } from 'react-router-dom';
import { Page, Action } from './ProviderBuild';
import { getSession, firstName, listJobs, type Job } from '../lib/session';
import { getProviderSetup } from '../lib/providerSetup';
import { formatNaira as naira } from '../lib/format';
import { toast } from '../lib/toast';

/* Demo data: every job saved in this browser. */
const amount = (j: Job) => j.payment?.amount ?? 0;
const sum = (jobs: Job[]) => naira(jobs.reduce((t, j) => t + amount(j), 0));
function money() {
  const paid = listJobs().filter((j) => j.payment && j.dispute?.resolution !== 'refunded');
  const released = paid.filter((j) => j.status === 'completed' || j.dispute?.resolution === 'released');
  return { paid, released, held: paid.filter((j) => !released.includes(j)) };
}

function Row({ label, value }: { label: string; value: string | number }) {
  return <div className="build__row"><span>{label}</span><strong>{value}</strong></div>;
}
function Card({ title, detail }: { title: string; detail: string }) {
  return <div className="build__card"><span><strong>{title}</strong><br />{detail}</span></div>;
}

export function Dashboard() {
  const navigate = useNavigate();
  const jobs = listJobs();
  const { held, released } = money();
  const setup = getProviderSetup();
  const p = setup.profile;
  const done = [p?.name, p?.job, p?.skills, p?.coverage, p?.service, p?.price, p?.photo, p?.work, p?.bio, p?.published];
  const percent = done.filter(Boolean).length * 10;
  return (
    <Page title="Overview">
      <h1 className="t-h2">Welcome back, {firstName(getSession()?.name)}</h1>
      <p className="muted">Here’s what’s happening with your work.</p>
      <Row label="Profile completion" value={`${percent}%`} />
      <progress max={100} value={percent} />
      <Row label="Identity" value={setup.status === 'verified' ? 'Verified' : 'Not verified yet'} />
      <Action label="Edit profile" variant="outline" onClick={() => navigate('/join/manage')} />
      <h2>Requests & work</h2>
      <Row label="Incoming" value={jobs.filter((j) => j.status === 'requested').length} />
      <Row label="Active" value={jobs.filter((j) => !['requested', 'completed'].includes(j.status)).length} />
      <Row label="Completed" value={jobs.filter((j) => j.status === 'completed').length} />
      {jobs.slice(0, 3).map((j) => <Card key={j.id} title={j.service} detail={`${j.date} · ${j.status.replace('_', ' ')}`} />)}
      <h2>Earnings</h2>
      <Row label="Held" value={sum(held)} />
      <Row label="Released" value={sum(released)} />
      <Action label="View transactions" onClick={() => navigate('/pro/earnings')} />
      <h2>More</h2>
      <Action label="Explore WhoSabi Pass" variant="outline" onClick={() => navigate('/pro/pass')} />
      <Action label="Rewards & referrals" variant="outline" onClick={() => navigate('/pro/rewards')} />
    </Page>
  );
}

export function Earnings() {
  const { paid, held, released } = money();
  return (
    <Page title="Earnings">
      <h1 className="t-h2">Earnings & transactions</h1>
      <p className="muted">See what’s held and what’s been released. Test mode: no real money moves.</p>
      <h2>Balance summary</h2>
      <Row label="Held for active work" value={sum(held)} />
      <Row label="Released & available" value={sum(released)} />
      <h2>Transaction history</h2>
      {paid.length === 0 ? <p className="muted">Paid jobs will show here.</p> : paid.map((j) => (
        <Card key={j.id} title={`${j.service} · ${naira(amount(j))}`} detail={`${j.payment!.reference} · ${released.includes(j) ? 'Released' : 'Held'}`} />
      ))}
    </Page>
  );
}

export function Pass() {
  return (
    <Page title="WhoSabi Pass">
      <h1 className="t-h2">WhoSabi Pass</h1>
      <p className="muted">Manage your plan, credits and visibility benefits in one place.</p>
      <Card title="Your membership: Free plan" detail="Compare benefits before upgrading." />
      <Action label="View plans & pricing" onClick={() => toast('Plans aren’t available yet')} />
      <h2>Compare benefits</h2>
      <Row label="Basic AI Profile Builder" value="Free" />
      <Row label="Advanced AI writing" value="Pass" />
      <Row label="Profile enhancements" value="Pass" />
      <Row label="Promotional visibility" value="Pass" />
      <h2>Billing & subscription</h2>
      <p className="muted">You don’t have an active subscription.</p>
    </Page>
  );
}

export function Rewards() {
  const code = `${firstName(getSession()?.name).toUpperCase()}26`;
  return (
    <Page title="Rewards & referrals">
      <h1 className="t-h2">Your work deserves a little extra</h1>
      <p className="muted">Invite friends and enjoy more benefits on WhoSabi.</p>
      <Card title={`Your referral code: ${code}`} detail="Sample code. Referral tracking isn’t connected yet." />
      <Action label="Copy code" onClick={() => { navigator.clipboard.writeText(code).then(() => toast('Code copied'), () => toast('Couldn’t copy the code')); }} />
      <h2>Your rewards</h2>
      <p className="muted">No referrals yet.</p>
      <h2>How it works</h2>
      <ol><li>Share your invite.</li><li>Wait for your friend to qualify.</li><li>Redeem your reward.</li></ol>
    </Page>
  );
}
