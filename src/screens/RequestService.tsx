import { useState, type ChangeEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Icon } from '../components/Icons';
import { btnClass } from '../components/Button';
import { TextField } from '../components/Fields';
import { getProvider } from '../data/providers';
import { tomorrowISO, useDocumentTitle } from '../lib/hooks';
import { groupDigits, parseAmount, prettyDate, rateAmount } from '../lib/format';
import { shrinkImage } from '../lib/images';
import { addJob, firstName, getJob } from '../lib/session';
import { toast } from '../lib/toast';

type Start = 'Immediately' | 'Within a week' | 'Choose a date';
const STARTS: Start[] = ['Immediately', 'Within a week', 'Choose a date'];
const MAX_PHOTOS = 4;

interface Errors {
  note?: string;
  location?: string;
  budget?: string;
}

/** 10a — Service Request */
export function RequestService() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const provider = getProvider(id);
  useDocumentTitle('Request a service');

  const services = provider?.services ?? [
    {
      title: provider?.trade ?? 'Custom job',
      description: '',
      rate: provider?.rateLabel ?? '',
    },
  ];

  const [service, setService] = useState(services[0]?.title ?? 'Custom job');
  const [note, setNote] = useState('');
  const [location, setLocation] = useState('');
  const [budget, setBudget] = useState('');
  const [start, setStart] = useState<Start>('Immediately');
  const [date, setDate] = useState(tomorrowISO());
  const [photos, setPhotos] = useState<string[]>([]);
  const [errors, setErrors] = useState<Errors>({});

  if (!provider) {
    return (
      <div className="req-page">
        <div className="req">
          <h1 className="t-h2">Provider not found</h1>
          <p className="t-body muted" style={{ marginTop: 8 }}>
            This provider is no longer on WhoSabi.
          </p>
          <Link className={btnClass('primary', { block: true, className: 'req__back-cta' })} to="/home">
            Back to discovery
          </Link>
        </div>
      </div>
    );
  }

  const first = firstName(provider.name, provider.name);
  const selected = services.find((item) => item.title === service);
  const rateText = selected?.rate ?? provider.rateLabel;
  const startsAt = rateText.startsWith('Starting')
    ? `${first}’s starting rate for this service: ${rateAmount(rateText)}`
    : `${first} works from ${rateAmount(rateText)} for this service`;

  const addPhotos = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []).slice(0, MAX_PHOTOS - photos.length);
    event.target.value = '';
    if (!files.length) return;
    try {
      const shrunk = await Promise.all(files.map((file) => shrinkImage(file)));
      setPhotos((prev) => [...prev, ...shrunk].slice(0, MAX_PHOTOS));
    } catch {
      toast('One of those files could not be added. Try a photo instead.');
    }
  };

  const submit = () => {
    const next: Errors = {};
    if (!note.trim()) next.note = 'Tell us what you need done.';
    if (!location.trim()) next.location = 'Add the project location.';
    if (!parseAmount(budget)) next.budget = 'Enter your budget in naira.';
    setErrors(next);
    if (Object.keys(next).length) return;

    const base = {
      providerId: provider.id,
      providerName: provider.name,
      service,
      rate: provider.rateLabel,
      date: start === 'Choose a date' ? prettyDate(date) : start,
      note: note.trim(),
      location: location.trim(),
      budget: parseAmount(budget),
      // Demo only: until the messaging backend exists, the provider opens the thread.
      messages: [
        {
          id: `m_${Date.now().toString(36)}`,
          from: 'provider' as const,
          text: `Hi, thanks for sharing. Could you tell me a bit more about the space and when you’d like to start?`,
          at: new Date().toISOString(),
        },
      ],
    };

    let job = addJob({ ...base, attachments: photos });
    if (!getJob(job.id)) {
      // Browser storage was full, most likely because of the photos. Save without them.
      job = addJob(base);
      if (photos.length) toast('Your photos were too large to save, so the request went without them');
    }

    toast(`Request sent to ${provider.name}`);
    navigate(`/requests/${job.id}`, { replace: true });
  };

  return (
    <div className="req-page">
      <div className="req">
        <header className="req__head">
          <button type="button" className="iconbtn iconbtn--plain" onClick={() => navigate(-1)} aria-label="Go back">
            <Icon name="arrowLeft" size={24} />
          </button>
          <h1 className="req__title">Request a Service</h1>
          <span aria-hidden="true" />
        </header>

        <div className="req__who">
          <img src={provider.avatar} alt="" />
          <div>
            <p className="req__who-name">
              {provider.name}
              <span className="pcard__verified" title="Identity verified">
                <Icon name="sealCheck" size={16} />
              </span>
            </p>
            <p className="req__who-trade">{provider.trade}</p>
            <p className="req__who-status">
              <span className="req__dot" aria-hidden="true" />
              Available
            </p>
          </div>
        </div>

        <div className="req__form">
          <div className="field">
            <label className="field__label" htmlFor="req-service">
              Service needed
            </label>
            <div className="field__control">
              <select
                id="req-service"
                className="field__input"
                value={service}
                onChange={(event) => setService(event.target.value)}
              >
                {services.map((item) => (
                  <option key={item.title} value={item.title}>
                    {item.title}
                  </option>
                ))}
                <option value="Custom job">Something else</option>
              </select>
              <Icon name="chevronDown" size={20} aria-hidden="true" />
            </div>
          </div>

          <div className={`field${errors.note ? ' field--error' : ''}`}>
            <label className="field__label" htmlFor="req-note">
              Tell us about your project
            </label>
            <div className="field__control req__area">
              <textarea
                id="req-note"
                className="field__input"
                rows={5}
                placeholder="Tell us what you need done..."
                value={note}
                aria-invalid={errors.note ? true : undefined}
                onChange={(event) => setNote(event.target.value)}
              />
            </div>
            {errors.note ? <p className="field__helper">{errors.note}</p> : null}
          </div>

          <div className={`field${errors.location ? ' field--error' : ''}`}>
            <label className="field__label" htmlFor="req-location">
              Project location
            </label>
            <div className="field__control">
              <Icon name="mapPin" size={20} aria-hidden="true" />
              <input
                id="req-location"
                className="field__input"
                type="text"
                autoComplete="street-address"
                placeholder="Lekki Phase 1, Lagos, Nigeria"
                value={location}
                aria-invalid={errors.location ? true : undefined}
                onChange={(event) => setLocation(event.target.value)}
              />
            </div>
            {errors.location ? <p className="field__helper">{errors.location}</p> : null}
          </div>

          <div className={`field${errors.budget ? ' field--error' : ''}`}>
            <label className="field__label" htmlFor="req-budget">
              Your budget (₦)
            </label>
            <div className="field__control">
              <span className="req__naira" aria-hidden="true">
                ₦
              </span>
              <input
                id="req-budget"
                className="field__input"
                type="text"
                inputMode="numeric"
                placeholder="Enter your budget"
                value={budget}
                aria-invalid={errors.budget ? true : undefined}
                onChange={(event) => setBudget(groupDigits(event.target.value))}
              />
            </div>
            <p className="field__helper">{errors.budget ?? startsAt}</p>
          </div>

          <div className="field">
            <span className="field__label" id="req-start-label">
              When would you like to start?
            </span>
            <div className="req__chips" role="group" aria-labelledby="req-start-label">
              {STARTS.map((choice) => (
                <button
                  type="button"
                  key={choice}
                  className={`chip req__chip${start === choice ? ' chip--active' : ''}`}
                  aria-pressed={start === choice}
                  onClick={() => setStart(choice)}
                >
                  {choice}
                </button>
              ))}
            </div>
            {start === 'Choose a date' ? (
              <div style={{ marginTop: 12 }}>
                <TextField
                  aria-label="Start date"
                  type="date"
                  value={date}
                  min={tomorrowISO()}
                  onChange={(event) => setDate(event.target.value || tomorrowISO())}
                />
              </div>
            ) : null}
          </div>

          <div className="field">
            <span className="field__label">Add photos or files (optional)</span>
            {photos.length ? (
              <div className="req__thumbs">
                {photos.map((photo, index) => (
                  <div className="req__thumb" key={`${index}-${photo.length}`}>
                    <img src={photo} alt={`Attachment ${index + 1}`} />
                    <button
                      type="button"
                      className="req__thumb-remove"
                      aria-label={`Remove attachment ${index + 1}`}
                      onClick={() => setPhotos((prev) => prev.filter((_, i) => i !== index))}
                    >
                      <Icon name="close" size={14} />
                    </button>
                  </div>
                ))}
              </div>
            ) : null}
            {photos.length < MAX_PHOTOS ? (
              <label className="req__upload">
                <input
                  className="req__file"
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={addPhotos}
                />
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M12 16V4M7 8.5 12 4l5 4.5M4 15v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4" />
                </svg>
                <span>Upload photos or files</span>
              </label>
            ) : null}
          </div>
        </div>
      </div>

      <div className="req__footer">
        <div className="req__footer-inner">
          <button type="button" className={btnClass('primary', { size: 'lg', block: true })} onClick={submit}>
            Send request
          </button>
          <p className="req__caption">You won’t be charged yet — agree on details first</p>
        </div>
      </div>
    </div>
  );
}
