import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthShell } from '../components/AuthShell';
import { Icon } from '../components/Icons';
import { btnClass } from '../components/Button';
import { TextField } from '../components/Fields';
import { useDocumentTitle } from '../lib/hooks';
import { toast } from '../lib/toast';
import { LIVE_AUTH, api, friendlyError, identityFrom } from '../lib/api';

export function ForgotPassword() {
  useDocumentTitle('Forgot your password?');
  const navigate = useNavigate();
  const [identifier, setIdentifier] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!identifier.trim()) {
      setError('Enter the email or phone number on your account');
      return;
    }
    if (LIVE_AUTH) {
      const identity = identityFrom(identifier);
      if (!identity || !('email' in identity)) {
        setError('Enter the email address on your account');
        return;
      }
      setBusy(true);
      api.auth
        .forgotPassword(identity)
        .then(() => {
          toast('If that email has an account, we’ve sent a reset link. It expires in 15 minutes.');
          navigate('/login', { replace: true, state: { email: identity.email } });
        })
        .catch((err) => setError(friendlyError(err, 'We couldn’t send the reset link. Please try again.')))
        .finally(() => setBusy(false));
      return;
    }
    navigate('/verify-recovery', { state: { identifier: identifier.trim() } });
  };

  return (
    <AuthShell>
      <div className="screen screen--auth screen-forgot">
        <div className="screen__body">
          <button type="button" className="backlink" onClick={() => navigate(-1)} aria-label="Go back">
            <Icon name="arrowLeft" size={24} />
          </button>

          <h1 className="reset__title t-h2">Forgot your password?</h1>
          <p className="reset__sub t-body">No worries, we’ll help you get back in</p>

          <form onSubmit={submit} noValidate>
            <div className="reset__field reset__field--first">
              <TextField
                label="Email or phone number"
                placeholder="Enter your email or phone number"
                autoComplete="username"
                value={identifier}
                error={error}
                onChange={(event) => {
                  setIdentifier(event.target.value);
                  if (error) setError(null);
                }}
              />
            </div>

            <button type="submit" disabled={busy} className={btnClass('primary', { size: 'lg', block: true, className: 'reset__cta' })}>
              Send recovery code
            </button>
          </form>
        </div>
      </div>
    </AuthShell>
  );
}
