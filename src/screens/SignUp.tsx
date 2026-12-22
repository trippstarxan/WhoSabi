import { useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AuthShell } from '../components/AuthShell';
import { Icon } from '../components/Icons';
import { LogoMark } from '../components/Logo';
import { btnClass } from '../components/Button';
import { PasswordField, PhoneField, TextField } from '../components/Fields';
import { useDocumentTitle } from '../lib/hooks';
import { Sheet } from '../components/Sheet';
import { LIVE_AUTH, OTP_CHANNEL, api, formatPhone, friendlyError, splitName } from '../lib/api';
import { toast } from '../lib/toast';

interface Errors {
  name?: string;
  phone?: string;
  email?: string;
  password?: string;
}

export function SignUp() {
  useDocumentTitle('Create your account');
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const isProvider = params.get('role') === 'pro';

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [legal, setLegal] = useState<'terms' | 'privacy' | null>(null);
  const [busy, setBusy] = useState(false);
  const formRef = useRef<HTMLFormElement | null>(null);

  const validate = (): Errors => {
    const next: Errors = {};
    if (name.trim().length < 2) next.name = 'Enter your full name so pros know who they’re working with';
    if (phone.replace(/\D/g, '').length !== 10) next.phone = 'Enter a valid phone number';
    if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(email.trim())) next.email = 'Please enter a valid email address';
    if (password.length < 8) next.password = 'Use at least 8 characters';
    return next;
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const next = validate();
    setErrors(next);
    if (Object.keys(next).length) {
      const first = Object.keys(next)[0];
      formRef.current?.querySelector<HTMLElement>(`[data-field="${first}"] input`)?.focus();
      return;
    }
    const role = isProvider ? 'provider' : 'client';
    const state = { name: name.trim(), phone, email: email.trim(), role } as const;

    if (LIVE_AUTH) {
      // Live mode: create the account on the backend, which sends a 6-digit code.
      const parts = splitName(state.name);
      if (!parts) {
        setErrors({ name: 'Enter your first and last name' });
        return;
      }
      setBusy(true);
      api.auth
        .register({ ...parts, email: state.email, phone: formatPhone(phone), password, role })
        .then(() => {
          toast(`We sent a verification code to your ${OTP_CHANNEL === 'phone' ? 'phone' : 'email'}`);
          navigate('/verify-otp', { state });
        })
        .catch((err) => toast(friendlyError(err, 'We couldn’t create your account. Please try again.')))
        .finally(() => setBusy(false));
      return;
    }

    navigate('/verify-phone', { state });
  };

  return (
    <AuthShell>
      <div className="screen screen--auth">
        <div className="screen__body">
          <LogoMark size={40} className="auth__logo" />

          <div className="signup__intro">
            {isProvider ? <span className="chip chip--primary signup__role">Provider account</span> : null}
            <h1 className="signup__title t-h2">Create your account</h1>
            <div className="signup__subtitlerow">
              <p className="signup__sub t-body">Tell us a bit about yourself to get started</p>
              <span className="signup__sparkle" aria-hidden="true">
                <Icon name="sparkle" size={20} />
              </span>
            </div>
          </div>

          <form className="signup__form" onSubmit={submit} ref={formRef} noValidate>
            <div data-field="name">
              <TextField
                label="Full name"
                placeholder="Enter your full name"
                autoComplete="name"
                value={name}
                error={errors.name}
                onChange={(event) => {
                  setName(event.target.value);
                  if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
                }}
              />
            </div>

            <div data-field="phone">
              <PhoneField
                value={phone}
                error={errors.phone}
                onChange={(value) => {
                  setPhone(value);
                  if (errors.phone) setErrors((prev) => ({ ...prev, phone: undefined }));
                }}
              />
            </div>

            <div data-field="email">
              <TextField
                label="Email address"
                type="email"
                placeholder="Enter your email address"
                autoComplete="email"
                inputMode="email"
                value={email}
                error={errors.email}
                onChange={(event) => {
                  setEmail(event.target.value);
                  if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
                }}
              />
            </div>

            <div data-field="password">
              <PasswordField
                value={password}
                placeholder="Enter your password"
                autoComplete="new-password"
                error={errors.password}
                helper={errors.password ? undefined : 'Use at least 8 characters'}
                onChange={(value) => {
                  setPassword(value);
                  if (errors.password) setErrors((prev) => ({ ...prev, password: undefined }));
                }}
              />
            </div>

            <button type="submit" disabled={busy} className={btnClass('primary', { size: 'lg', block: true })}>
              {busy ? 'Creating account…' : 'Create account'}
            </button>
          </form>

          <p className="signup__terms">
            By creating an account, you agree to our{' '}
            <button type="button" className="inline-link" onClick={() => setLegal('terms')}>
              Terms of Service
            </button>{' '}
            and{' '}
            <button type="button" className="inline-link" onClick={() => setLegal('privacy')}>
              Privacy policy
            </button>
          </p>

          <p className="signup__footer">
            Already have an account? <Link to="/login">Log in</Link>
          </p>
        </div>
      </div>

      <Sheet
        open={legal !== null}
        onClose={() => setLegal(null)}
        title={legal === 'privacy' ? 'Privacy policy' : 'Terms of Service'}
      >
        <p>
          WhoSabi is in pilot. The full {legal === 'privacy' ? 'privacy policy' : 'terms of service'} will
          be published here before the marketplace opens — nothing you enter in this preview build is sent
          to a server.
        </p>
        <p>
          {legal === 'privacy'
            ? 'Account details you type are kept in this browser only, so you can move between screens.'
            : 'Providers are verified before their profiles go live, and payments are held until work is confirmed.'}
        </p>
      </Sheet>
    </AuthShell>
  );
}
