import { useState, type FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AuthShell } from '../components/AuthShell';
import { Icon } from '../components/Icons';
import { btnClass } from '../components/Button';
import { PasswordField } from '../components/Fields';
import { useDocumentTitle } from '../lib/hooks';
import { toast } from '../lib/toast';
import { LIVE_AUTH, api, friendlyError, identityFrom } from '../lib/api';

export function ResetPassword() {
  useDocumentTitle('Choose a new password');
  const navigate = useNavigate();
  const location = useLocation();
  const recovery = (location.state ?? {}) as { identifier?: string; code?: string };
  const [busy, setBusy] = useState(false);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<{ password?: string; confirm?: string }>({});

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const next: typeof errors = {};
    if (password.length < 8) next.password = 'Use at least 8 characters';
    if (confirm !== password) next.confirm = 'Both passwords must match';
    setErrors(next);
    if (Object.keys(next).length) return;
    const identity = identityFrom(recovery.identifier ?? '');
    if (LIVE_AUTH && identity) {
      setBusy(true);
      api.auth
        .resetPassword({ identity, otp: recovery.code ?? '', password })
        .then(() => {
          toast('Password updated — log in to continue');
          navigate('/login', { replace: true, state: { email: recovery.identifier } });
        })
        .catch((err) => setErrors({ password: friendlyError(err, 'We couldn’t update your password. Check the code and try again.') }))
        .finally(() => setBusy(false));
      return;
    }
    toast('Password updated — log in to continue');
    navigate('/login', { replace: true });
  };

  return (
    <AuthShell>
      <div className="screen screen--auth screen-reset">
        <div className="screen__body">
          <button type="button" className="backlink" onClick={() => navigate(-1)} aria-label="Go back">
            <Icon name="arrowLeft" size={24} />
          </button>

          <h1 className="reset__title t-h2">Great, it’s you!</h1>
          <p className="reset__sub t-body">
            One last step. Choose a new password to secure your account.
          </p>

          <form onSubmit={submit} noValidate>
            <div className="reset__field reset__field--first">
              <PasswordField
                label="New password"
                value={password}
                placeholder="Create a new password"
                autoComplete="new-password"
                error={errors.password}
                helper={errors.password ? undefined : 'Use at least 8 characters'}
                onChange={(value) => {
                  setPassword(value);
                  if (errors.password) setErrors((prev) => ({ ...prev, password: undefined }));
                }}
              />
            </div>

            <div className="reset__field">
              <PasswordField
                label="Confirm new password"
                value={confirm}
                placeholder="Re-enter your new password"
                autoComplete="new-password"
                error={errors.confirm}
                onChange={(value) => {
                  setConfirm(value);
                  if (errors.confirm) setErrors((prev) => ({ ...prev, confirm: undefined }));
                }}
              />
            </div>

            <button type="submit" disabled={busy} className={btnClass('primary', { size: 'lg', block: true, className: 'reset__cta--wide' })}>
              Update password
            </button>
          </form>
        </div>
      </div>
    </AuthShell>
  );
}
