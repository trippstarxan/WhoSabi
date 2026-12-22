import { useState, type ChangeEvent, type ReactNode } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Icon } from '../components/Icons';
import { btnClass } from '../components/Button';
import { SupportSheet } from '../components/SupportSheet';
import { useDocumentTitle } from '../lib/hooks';
import { getSession } from '../lib/session';
import { ID_TYPES, getProviderSetup, saveProviderSetup } from '../lib/providerSetup';
import { toast } from '../lib/toast';

const MAX_FILE = 10 * 1024 * 1024;

/** Provider sign-up steps 2 to 4. Step 1 is the existing sign-up form (role=pro). */
function ProviderOnly({ children }: { children: ReactNode }) {
  return getSession()?.role === 'provider' ? <>{children}</> : <Navigate to="/home" replace />;
}

function StepPage({ step, label, onBack, children }: { step: number; label: string; onBack: () => void; children: ReactNode }) {
  return (
    <div className="req-page">
      <div className="req">
        <header className="req__head">
          <button type="button" className="iconbtn iconbtn--plain" onClick={onBack} aria-label="Go back">
            <Icon name="arrowLeft" size={24} />
          </button>
          <p className="join__step">
            Step {step} of 4 · {label}
          </p>
          <span aria-hidden="true" />
        </header>
        {children}
      </div>
    </div>
  );
}

/** Step 2 */
function CategoryStep() {
  useDocumentTitle('Choose your category');
  const navigate = useNavigate();
  const [category, setCategory] = useState<'artisan' | 'digital' | undefined>(getProviderSetup().category);

  return (
    <>
      <StepPage step={2} label="Category" onBack={() => navigate(-1)}>
        <h1 className="t-h2">Choose your category</h1>
        <p className="t-body muted join__lead">Choose the category that best describes your work.</p>

        <div className="join__cards" role="group" aria-label="Provider category">
          <button type="button" className="join__card" aria-pressed={category === 'artisan'} onClick={() => setCategory('artisan')}>
            <strong>Artisan</strong>
            <span>Plumbers, electricians, painters, tailors, mechanics and other hands-on trades.</span>
          </button>
          <button type="button" className="join__card" aria-pressed={category === 'digital'} onClick={() => setCategory('digital')}>
            <strong>Digital freelancer</strong>
            <span>UI/UX designers, developers, data analysts, content creators, marketers and other digital professionals.</span>
          </button>
        </div>
      </StepPage>

      <div className="req__footer">
        <div className="req__footer-inner">
          <button
            type="button"
            className={btnClass('primary', { size: 'lg', block: true })}
            disabled={!category}
            onClick={() => {
              saveProviderSetup({ category });
              navigate('/join/id');
            }}
          >
            Continue
          </button>
        </div>
      </div>
    </>
  );
}

function FileRow({
  label,
  hint,
  name,
  capture,
  onPick,
}: {
  label: string;
  hint: string;
  name?: string;
  capture?: 'user';
  onPick: (file: File) => void;
}) {
  const change = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!/^image\/(jpeg|png)$/.test(file.type)) {
      toast('Please use a JPG or PNG photo');
      return;
    }
    if (file.size > MAX_FILE) {
      toast('That photo is over 10 MB. Try a smaller one');
      return;
    }
    onPick(file);
  };

  return (
    <label className={`join__file${name ? ' join__file--done' : ''}`}>
      <input className="req__file" type="file" accept="image/jpeg,image/png" capture={capture} onChange={change} />
      <span>
        <strong>{label}</strong>
        <span>{name ?? hint}</span>
      </span>
      <span className="join__file-action">{name ? 'Replace' : 'Add'}</span>
    </label>
  );
}

/** Step 3 */
function IdStep() {
  useDocumentTitle('Verify your identity');
  const navigate = useNavigate();
  const saved = getProviderSetup();

  const [idType, setIdType] = useState(saved.idType ?? ID_TYPES[0]);
  const [idNumber, setIdNumber] = useState('');
  const [idName, setIdName] = useState(saved.idName ?? '');
  const [files, setFiles] = useState(saved.files ?? {});
  const [agree, setAgree] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const isNin = idType === ID_TYPES[0];

  const submit = () => {
    const next: Record<string, string> = {};
    if (!idName.trim()) next.idName = 'Enter your name as it appears on your ID.';
    if (isNin ? !/^\d{11}$/.test(idNumber.trim()) : !/^[A-Za-z0-9-]{6,20}$/.test(idNumber.trim())) {
      next.idNumber = isNin ? 'A NIN has 11 digits.' : 'Check the ID number and try again.';
    }
    if (!files.front) next.front = 'Add a photo of the front of your ID.';
    if (!files.selfie) next.selfie = 'Add a selfie holding your ID.';
    if (!agree) next.agree = 'Please confirm the details are yours and accurate.';
    setErrors(next);
    if (Object.keys(next).length) return;

    saveProviderSetup({
      idType,
      idName: idName.trim(),
      providerName: getSession()?.name,
      idLast4: idNumber.trim().slice(-4),
      files,
      status: 'pending',
      submittedAt: new Date().toISOString(),
      reviewerNote: undefined,
      adminNote: undefined,
      decidedAt: undefined,
    });
    navigate('/join/status', { replace: true });
  };

  return (
    <>
      <StepPage step={3} label="Verification" onBack={() => navigate(-1)}>
        <h1 className="t-h2">Verify your identity</h1>
        <p className="t-body muted join__lead">Clients trust verified providers. A WhoSabi administrator reviews every submission.</p>

        <div className="req__form">
          <div className="field">
            <label className="field__label" htmlFor="id-type">
              ID type
            </label>
            <div className="field__control">
              <select id="id-type" className="field__input" value={idType} onChange={(event) => setIdType(event.target.value)}>
                {ID_TYPES.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
              <Icon name="chevronDown" size={20} aria-hidden="true" />
            </div>
          </div>

          <div className={`field${errors.idNumber ? ' field--error' : ''}`}>
            <label className="field__label" htmlFor="id-number">
              ID number
            </label>
            <div className="field__control">
              <input
                id="id-number"
                className="field__input"
                type="text"
                inputMode={isNin ? 'numeric' : 'text'}
                autoComplete="off"
                value={idNumber}
                onChange={(event) => setIdNumber(event.target.value)}
              />
            </div>
            {errors.idNumber ? <p className="field__helper">{errors.idNumber}</p> : null}
          </div>

          <div className={`field${errors.idName ? ' field--error' : ''}`}>
            <label className="field__label" htmlFor="id-name">
              Name as it appears on your ID
            </label>
            <div className="field__control">
              <input id="id-name" className="field__input" type="text" autoComplete="name" value={idName} onChange={(event) => setIdName(event.target.value)} />
            </div>
            {errors.idName ? <p className="field__helper">{errors.idName}</p> : null}
          </div>

          <div className="field">
            <span className="field__label">Upload your photos</span>
            <div className="join__files">
              <FileRow label="Front of your ID" hint="JPG or PNG, up to 10 MB" name={files.front} onPick={(file) => setFiles((prev) => ({ ...prev, front: file.name }))} />
              {errors.front ? <p className="field__helper join__err">{errors.front}</p> : null}
              <FileRow label="Back of your ID (if it has one)" hint="JPG or PNG, up to 10 MB" name={files.back} onPick={(file) => setFiles((prev) => ({ ...prev, back: file.name }))} />
              <FileRow label="Selfie holding your ID" hint="Hold your ID next to your face" name={files.selfie} capture="user" onPick={(file) => setFiles((prev) => ({ ...prev, selfie: file.name }))} />
              {errors.selfie ? <p className="field__helper join__err">{errors.selfie}</p> : null}
            </div>
          </div>

          <div className="join__tips">
            <strong>For a quick review</strong>
            <ul>
              <li>Show all four corners of the ID</li>
              <li>Make sure the text is sharp and readable</li>
              <li>Avoid glare, shadows and filters</li>
            </ul>
          </div>

          <label className="join__agree">
            <input type="checkbox" checked={agree} onChange={(event) => setAgree(event.target.checked)} />
            <span>I confirm these details are mine and are accurate.</span>
          </label>
          {errors.agree ? <p className="field__helper join__err">{errors.agree}</p> : null}

          <p className="req__note">
            This build only keeps the photo file names and the last 4 characters of your ID number on this device. Real uploads go to
            WhoSabi’s private storage once the backend is connected.
          </p>
        </div>
      </StepPage>

      <div className="req__footer">
        <div className="req__footer-inner">
          <button type="button" className={btnClass('primary', { size: 'lg', block: true })} onClick={submit}>
            Submit for review
          </button>
          <button
            type="button"
            className="join__later"
            onClick={() => {
              saveProviderSetup({ idType, idName: idName.trim(), files });
              toast('Saved. Pick up where you left off any time');
              navigate('/home', { replace: true });
            }}
          >
            Save and continue later
          </button>
        </div>
      </div>
    </>
  );
}

/** Step 4 */
function StatusStep() {
  useDocumentTitle('Verification status');
  const navigate = useNavigate();
  const [setup, setSetup] = useState(getProviderSetup());
  const [support, setSupport] = useState(false);
  const [note, setNote] = useState('');
  const [backName, setBackName] = useState<string | undefined>(undefined);

  if (!setup.submittedAt) return <Navigate to={setup.category ? '/join/id' : '/join/category'} replace />;

  const submitted = new Date(setup.submittedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  const needsInfo = setup.status === 'info_required';
  const verified = setup.status === 'verified';
  const rejected = setup.status === 'rejected';

  return (
    <>
      <StepPage step={4} label="Review" onBack={() => navigate('/home')}>
        {verified ? (
          <>
            <h1 className="t-h2">You’re verified</h1>
            <p className="t-body muted join__lead">
              A WhoSabi administrator approved your ID. Clients can now see your verified badge.
            </p>
            <p className="t-body join__lead">Next, add your services, rates and portfolio so clients can find and book you.</p>
          </>
        ) : rejected ? (
          <>
            <h1 className="t-h2">We couldn’t verify this submission</h1>
            <p className="t-body muted join__lead">{setup.adminNote}</p>
            <p className="t-body join__lead">You can submit new documents, or contact support if you think this is a mistake.</p>
          </>
        ) : needsInfo ? (
          <>
            <h1 className="t-h2">We need a little more</h1>
            <p className="t-body muted join__lead">{setup.reviewerNote}</p>

            <ul className="join__review">
              <li>
                <span>Front of ID</span>
                <strong className="join__ok">Accepted</strong>
              </li>
              <li>
                <span>Back of ID</span>
                <strong className="join__warn">Needs a new photo</strong>
              </li>
              <li>
                <span>Selfie holding ID</span>
                <strong className="join__ok">Accepted</strong>
              </li>
            </ul>

            <div className="join__files">
              <FileRow label="New photo of the back of your ID" hint="JPG or PNG, up to 10 MB" name={backName} onPick={(file) => setBackName(file.name)} />
            </div>

            <div className="field" style={{ marginTop: 16 }}>
              <label className="field__label" htmlFor="reviewer-note">
                Note for the reviewer (optional)
              </label>
              <div className="field__control req__area">
                <textarea id="reviewer-note" className="field__input" rows={3} value={note} onChange={(event) => setNote(event.target.value)} />
              </div>
            </div>
          </>
        ) : (
          <>
            <h1 className="t-h2">We’re reviewing your ID</h1>
            <p className="t-body muted join__lead">A WhoSabi administrator reviews every submission. You’ll be notified of the decision.</p>

            <dl className="pay__kv req__card req__card--pad">
              <div>
                <dt>ID type</dt>
                <dd>{setup.idType}</dd>
              </div>
              <div>
                <dt>ID number</dt>
                <dd>•••• {setup.idLast4}</dd>
              </div>
              <div>
                <dt>Submitted</dt>
                <dd>{submitted}</dd>
              </div>
              <div>
                <dt>Status</dt>
                <dd>
                  <span className="jobcard__chip jobcard__chip--agreed">In review</span>
                </dd>
              </div>
              <div>
                <dt>Decision</dt>
                <dd>Waiting for an administrator</dd>
              </div>
            </dl>

            <p className="t-body join__lead">Add your services, rates and portfolio so you’re ready once you’re verified.</p>
          </>
        )}
      </StepPage>

      <div className="req__footer">
        <div className="req__footer-inner">
          {rejected ? (
            <button
              type="button"
              className={btnClass('primary', { size: 'lg', block: true })}
              onClick={() => {
                saveProviderSetup({ status: 'draft', submittedAt: undefined, adminNote: undefined, decidedAt: undefined });
                navigate('/join/id', { replace: true });
              }}
            >
              Submit new documents
            </button>
          ) : needsInfo ? (
            <button
              type="button"
              className={btnClass('primary', { size: 'lg', block: true })}
              disabled={!backName}
              onClick={() => {
                setSetup(
                  saveProviderSetup({
                    status: 'pending',
                    submittedAt: new Date().toISOString(),
                    files: { ...setup.files, back: backName },
                    reviewerNote: undefined,
                    decidedAt: undefined,
                  }),
                );
                toast('Resubmitted for review');
              }}
            >
              Resubmit for review
            </button>
          ) : (
            <HomeButton />
          )}
          {!rejected && !needsInfo ? (
            <button type="button" className="join__later" onClick={() => navigate('/join/profile')}>
              Build your profile
            </button>
          ) : null}
          <button type="button" className="join__later" onClick={() => setSupport(true)}>
            Contact support
          </button>
          {setup.status === 'pending' ? (
            <button
              type="button"
              className="join__later join__test"
              onClick={() =>
                setSetup(
                  saveProviderSetup({
                    status: 'info_required',
                    reviewerNote: 'The photo of the back of your ID was unclear. Please upload a sharper one.',
                    decidedAt: new Date().toISOString(),
                  }),
                )
              }
            >
              (Test) Preview what happens if the reviewer asks for more information
            </button>
          ) : null}
        </div>
      </div>

      <SupportSheet open={support} onClose={() => setSupport(false)} />
    </>
  );
}

function HomeButton() {
  const navigate = useNavigate();
  return (
    <button type="button" className={btnClass('primary', { size: 'lg', block: true })} onClick={() => navigate('/home')}>
      Back to home
    </button>
  );
}

export const JoinCategory = () => (
  <ProviderOnly>
    <CategoryStep />
  </ProviderOnly>
);
export const JoinId = () => (
  <ProviderOnly>
    <IdStep />
  </ProviderOnly>
);
export const JoinStatus = () => (
  <ProviderOnly>
    <StatusStep />
  </ProviderOnly>
);
