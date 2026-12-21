import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { AuthShell } from '../components/AuthShell';
import { Icon } from '../components/Icons';
import { btnClass } from '../components/Button';
import { OtpInput } from '../components/OtpInput';
import { LIVE_AUTH, OTP_CHANNEL, api, formatPhone, friendlyError, type Identity } from '../lib/api';
import { formatCountdown, maskIdentifier, useCountdown, useDocumentTitle } from '../lib/hooks';
import { toast } from '../lib/toast';

interface SignupState {
  name?: string;
  email?: string;
  phone?: string;
  role?: 'client' | 'provider';
}

/**
 * OTP step of live sign-up. The code goes to the phone (default) or the email, set by VITE_OTP_CHANNEL.
 * Calls the verify and resend endpoints in AUTH_PATHS (src/lib/api.ts).
 */
export function VerifyOtp() {
  const byPhone = OTP_CHANNEL === 'phone';
  useDocumentTitle(byPhone ? 'Verify your phone number' : 'Verify your email');
  const navigate = useNavigate();
  const location = useLocation();
  const state = (location.state ?? {}) as SignupState;
  const { remaining, restart } = useCountdown(30);

  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const target = byPhone ? state.phone ?? '' : state.email ?? '';
  const identity: Identity | null = !target ? null : byPhone ? { phone: formatPhone(target) } : { email: target };

  if (!LIVE_AUTH || !identity) return <Navigate to="/signup" replace />;

  const confirm = (value = code) => {
    if (busy) return;
    const digits = value.replace(/\D/g, '');
    if (digits.length !== 6) {
      setError(`Enter the 6-digit code we sent to your ${byPhone ? 'phone' : 'email'}`);
      return;
    }
    setBusy(true);
    api.auth
      .verifyOtp({ identity, otp: digits })
      .then(() => {
        toast(`${byPhone ? 'Phone number' : 'Email'} verified. Log in to continue`);
        navigate('/login', { replace: true, state: { email: state.email ?? state.phone } });
      })
      .catch((err) => setError(friendlyError(err, 'That code didn’t work. Check it and try again.')))
      .finally(() => setBusy(false));
  };

  return (
    <AuthShell>
      <div className="screen screen--auth">
        <div className="screen__body">
          <button type="button" className="backlink" onClick={() => navigate(-1)} aria-label="Go back">
            <Icon name="arrowLeft" size={24} />
          </button>

          <h1 className="verify__title t-h2">{byPhone ? 'Verify your phone number' : 'Verify your email'}</h1>
          <p className="verify__sub t-body">Enter the 6-digit code we sent to {maskIdentifier(target)}.</p>

          <div className="verify__otp">
            <OtpInput
              value={code}
              onChange={(value) => {
                setCode(value);
                if (error) setError(null);
              }}
              invalid={Boolean(error)}
              onComplete={(value) => confirm(value)}
            />
            {error ? (
              <p className="field__helper" role="alert" style={{ color: 'var(--danger)', textAlign: 'center' }}>
                {error}
              </p>
            ) : null}
          </div>

          <p className="verify__resend">
            {remaining > 0 ? (
              <>Didn’t receive a code? Resend code in {formatCountdown(remaining)}</>
            ) : (
              <button
                type="button"
                onClick={() => {
                  api.auth
                    .resendOtp(identity)
                    .then(() => {
                      restart();
                      toast('A new code is on its way');
                    })
                    .catch((err) => toast(friendlyError(err, 'Couldn’t send a new code. Try again shortly.')));
                }}
              >
                Resend code
              </button>
            )}
          </p>

          <button
            type="button"
            className={btnClass('primary', { size: 'lg', block: true, className: 'verify__cta' })}
            disabled={busy}
            onClick={() => confirm()}
          >
            {busy ? 'Checking…' : 'Confirm & continue'}
          </button>

          <p className="verify__edit">
            Wrong {byPhone ? 'number' : 'email address'}?{' '}
            <button type="button" onClick={() => navigate('/signup')}>
              Edit it
            </button>
          </p>
        </div>
      </div>
    </AuthShell>
  );
}
