import { useState, type ReactNode } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Icon } from '../components/Icons';
import { btnClass, type Variant } from '../components/Button';
import { TextField } from '../components/Fields';
import { shrinkImage } from '../lib/images';
import { getSession } from '../lib/session';
import { getProviderSetup, saveProviderSetup, type PublicProfile } from '../lib/providerSetup';
import { toast } from '../lib/toast';

function load(): PublicProfile {
  return getProviderSetup().profile ?? {
    name: getSession()?.name ?? '', job: '', skills: '', city: 'Lagos', coverage: '',
    available: 'Available for new jobs', service: '', price: '',
  };
}
const save = (profile: PublicProfile) => { saveProviderSetup({ profile }); };

export function Page({ title, children }: { title: string; children: ReactNode }) {
  const navigate = useNavigate();
  if (getSession()?.role !== 'provider') return <Navigate to="/home" replace />;
  return (
    <div className="req-page"><div className="req build">
      <header className="req__head">
        <button type="button" className="iconbtn iconbtn--plain" onClick={() => navigate(-1)} aria-label="Go back">
          <Icon name="arrowLeft" size={24} />
        </button>
        <p className="join__step">{title}</p><span />
      </header>
      {children}
    </div></div>
  );
}

export function Action({ label, onClick, variant = 'primary', disabled }: { label: string; onClick: () => void; variant?: Variant; disabled?: boolean }) {
  return <button type="button" className={btnClass(variant, { size: 'lg', block: true })} onClick={onClick} disabled={disabled}>{label}</button>;
}

export function BuildProfile() {
  const navigate = useNavigate();
  const [p, setP] = useState(load);
  const set = (patch: Partial<PublicProfile>) => setP((old) => ({ ...old, ...patch }));
  const field = (key: 'name' | 'job' | 'skills' | 'coverage' | 'service' | 'price', label: string) => (
    <TextField label={label} value={p[key]} onChange={(e) => set({ [key]: e.target.value })} />
  );
  const select = (key: 'city' | 'available', label: string, options: string[]) => (
    <label className="build__label">{label}
      <select value={p[key]} onChange={(e) => set({ [key]: e.target.value })}>
        {options.map((o) => <option key={o}>{o}</option>)}
      </select>
    </label>
  );
  const image = (key: 'photo' | 'work', label: string) => (
    <label className="build__card">
      {p[key] ? <img src={p[key]} alt="" /> : null}
      <span>{p[key] ? `Change ${label}` : `Add ${label}`}</span>
      <input type="file" accept="image/*" hidden onChange={async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        try { set({ [key]: await shrinkImage(file) }); } catch { toast('We couldn’t read that image'); }
      }} />
    </label>
  );
  const go = (path: string) => {
    if (![p.name, p.job, p.service, p.price].every((v) => v.trim())) return toast('Add your name, profession, service and price');
    save(p);
    navigate(path);
  };

  return (
    <Page title="Step 4 of 4 · Provider profile">
      <h1 className="t-h2">Build your profile</h1>
      <p className="muted">Show clients what you do, where you work and what they can expect.</p>
      <h2>Public details</h2>
      {image('photo', 'profile photo')}
      {field('name', 'Display name or business name')}
      {field('job', 'Profession')}
      {field('skills', 'Skills and experience')}
      {select('city', 'Location', ['Lagos', 'Abuja'])}
      {field('coverage', 'Service coverage')}
      {select('available', 'Availability', ['Available for new jobs', 'Not available'])}
      <h2>Services & pricing</h2>
      {field('service', 'Service name')}
      {field('price', 'Starting price (₦)')}
      <h2>Portfolio</h2>
      {image('work', 'work sample')}
      <Action label="Open Sabi profile builder" onClick={() => go('/join/sabi')} />
      <Action label="Continue without Sabi" variant="outline" onClick={() => go('/join/preview')} />
      <Action label="Save draft" variant="quiet" onClick={() => { save(p); toast('Draft saved'); }} />
    </Page>
  );
}

/** No AI service is connected: the draft is a template built only from the provider's own details. */
export function SabiBuilder() {
  const navigate = useNavigate();
  const [p] = useState(load);
  const [notes, setNotes] = useState(p.skills);
  const [bio, setBio] = useState(p.bio ?? '');
  const [ok, setOk] = useState(false);
  return (
    <Page title="AI Profile Builder">
      <h1 className="t-h2">Write with Sabi</h1>
      <p className="muted">Turn your notes into a clearer profile. Sabi only uses the details you share.</p>
      <label className="build__label">Your rough notes
        <textarea rows={4} value={notes} onChange={(e) => setNotes(e.target.value)} />
      </label>
      <Action label="Generate with Sabi" disabled={!notes.trim()} onClick={() => {
        setBio(`I’m ${p.name}, ${p.job} based in ${p.city}. ${notes.trim()}`);
        setOk(false);
      }} />
      {bio ? (
        <>
          <label className="build__label">Review your draft
            <textarea rows={6} value={bio} onChange={(e) => { setBio(e.target.value); setOk(false); }} />
          </label>
          <label><input type="checkbox" checked={ok} onChange={(e) => setOk(e.target.checked)} /> I’ve reviewed this and approve it for publication.</label>
          <Action label="Approve & preview" disabled={!ok} onClick={() => { save({ ...p, bio }); navigate('/join/preview'); }} />
        </>
      ) : null}
      <p className="muted">Nothing generated by Sabi is published automatically.</p>
    </Page>
  );
}

export function PreviewProfile() {
  const navigate = useNavigate();
  const [p] = useState(load);
  return (
    <Page title="Review profile">
      <h1 className="t-h2">Preview your profile</h1>
      <p className="muted">Check what clients will see before you publish.</p>
      {getProviderSetup().status === 'verified' ? <p className="build__card">Identity verified by WhoSabi. This is not a professional certification.</p> : null}
      {p.photo ? <img className="build__avatar" src={p.photo} alt="" /> : null}
      <h2>{p.name}</h2>
      <p>{p.job} · {p.city} · {p.available}</p>
      <p>{p.bio || p.skills}</p>
      <div className="build__card"><span><strong>{p.service}</strong><br />Starting rate: ₦{p.price}</span></div>
      {p.work ? <img className="build__work" src={p.work} alt="Work sample" /> : null}
      <Action label="Publish profile" onClick={() => { save({ ...p, published: true }); toast('Profile published'); navigate('/join/manage'); }} />
      <Action label="Back to editing" variant="outline" onClick={() => navigate('/join/profile')} />
    </Page>
  );
}

export function ManageProfile() {
  const navigate = useNavigate();
  const p = load();
  const rows = [
    ['About & profile photo', p.name],
    ['Services & pricing', `${p.service} · From ₦${p.price}`],
    ['Service coverage & availability', `${p.coverage} · ${p.available}`],
    ['Portfolio', p.work ? '1 work sample' : 'No work samples yet'],
  ];
  return (
    <Page title="Your profile">
      <h1 className="t-h2">{p.name}</h1>
      <p>{p.job} · {p.city} · {p.published ? 'Published' : 'Draft'}</p>
      <h2>Manage public profile</h2>
      {rows.map(([title, detail]) => (
        <button type="button" key={title} className="build__card" onClick={() => navigate('/join/profile')}>
          <span><strong>{title}</strong><br />{detail}</span><span>Edit</span>
        </button>
      ))}
      <Action label="Preview public profile" onClick={() => navigate('/join/preview')} />
    </Page>
  );
}
