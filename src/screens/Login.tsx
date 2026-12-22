import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AuthShell } from '../components/AuthShell';
import { Icon } from '../components/Icons';
import { LogoMark } from '../components/Logo';
import { btnClass } from '../components/Button';
import { PasswordField, TextField } from '../components/Fields';
import { useDocumentTitle } from '../lib/hooks';
import { firstName, getSession, setSession, rememberedName } from '../lib/session';
import { toast } from '../lib/toast';
import { LIVE_AUTH, api, friendlyError, identityFrom } from '../lib/api';
import { readAuthResponse, setAccessToken, setRefreshToken } from '../lib/auth';
import { sessionFromUser } from '../lib/liveAuth';
import { getProviderSetup } from '../lib/providerSetup';

interface Errors {
  identifier?: string;
  password?: string;
}

export function Login() {
  useDocumentTitle('Log in');
  const navigate = useNavigate();
  const session = getSession();

  const location = useLocation();
  const prefill = ((location.state ?? {}) as { email?: string }).email ?? '';
  const [identifier, setIdentifier] = useState(prefill);
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const next: Errors = {};
    if (!identifier.trim()) next.identifier = 'Enter the email or phone number on your account';
    if (password.length < 8) next.password = 'Please check your password and try again';
    setErrors(next);
    if (Object.keys(next).length) return;

    if (LIVE_AUTH) {
      // Live mode: real login. The backend accepts an email address and password.
      const identity = identityFrom(identifier);
      if (!identity || !('email' in identity)) {
        setErrors({ identifier: 'Log in with the email address on your account' });
        return;
      }
      setBusy(true);
      api.auth
        .login({ email: identity.email, password })
        .then(async (data) => {
          const tokens = readAuthResponse(data);
          if (!tokens.accessToken) throw new Error('The login response had no access token');
          setAccessToken(tokens.accessToken);
          if (tokens.refreshToken) setRefreshToken(tokens.refreshToken);
          let profile: unknown = tokens.user ?? data;
          try {
            profile = await api.users.me();
          } catch {
            /* fall back to the user in the login response */
          }
          const live = sessionFromUser(profile, { email: identity.email });
          setSession(live);
          toast(`Welcome back, ${firstName(live.name)}`);
          navigate(live.role === 'provider' && !getProviderSetup().submittedAt ? '/join/category' : '/home', { replace: true });
        })
        .catch((err) => setErrors({ password: friendlyError(err, 'We couldn’t log you in. Check your details and try again.') }))
        .finally(() => setBusy(false));
      return;
    }

    const name = rememberedName(identifier) ?? '';
    setSession({
      name,
      email: identifier.includes('@') ? identifier.trim() : session?.email,
      phone: identifier.includes('@') ? session?.phone : identifier,
      role: session?.role ?? 'client',
      createdAt: new Date().toISOString(),
    });
    toast(`Welcome back, ${firstName(name)}`);
    navigate('/home', { replace: true });
  };

  return (
    <AuthShell>
      <div className="screen screen--auth">
        <div className="screen__body">
          <LogoMark size={40} className="auth__logo" />

          <div className="login__title">
            <h1 className="t-h2">Welcome back, {firstName(session?.name)}</h1>
            <span className="login__wave" aria-hidden="true">
              <Icon name="handWaving" size={24} />
            </span>
          </div>
          <p className="login__sub t-body">Ready to pick up where you left off?</p>

          <form className="login__form" onSubmit={submit} noValidate>
            <TextField
              label="Email or phone number"
              placeholder="Enter your email or phone number"
              autoComplete="username"
              value={identifier}
              error={errors.identifier}
              onChange={(event) => {
                setIdentifier(event.target.value);
                if (errors.identifier) setErrors((prev) => ({ ...prev, identifier: undefined }));
              }}
            />

            <div>
              <PasswordField
                value={password}
                error={errors.password}
                onChange={(value) => {
                  setPassword(value);
                  if (errors.password) setErrors((prev) => ({ ...prev, password: undefined }));
                }}
              />
              <p className="login__forgot">
                <Link to="/forgot-password">Forgot password?</Link>
              </p>
            </div>

            <button type="submit" disabled={busy} className={btnClass('primary', { size: 'lg', block: true, className: 'login__cta' })}>
              {busy ? 'Logging in…' : 'Log in'}
            </button>
          </form>

          <p className="login__or">
            <span>or continue with</span>
          </p>

          <button
            type="button"
            className="login__passkey"
            onClick={() => toast('Passkeys arrive with the installed app')}
          >
            <Icon name="fingerprint" size={20} />
            Use passkey
          </button>

          <p className="login__signup">
            New to WhoSabi? <Link to="/signup">Sign up</Link>
          </p>
        </div>
      </div>
    </AuthShell>
  );
}
