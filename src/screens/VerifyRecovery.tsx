import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AuthShell } from '../components/AuthShell';
import { Icon } from '../components/Icons';
import { btnClass } from '../components/Button';
import { OtpInput } from '../components/OtpInput';
import { formatCountdown, maskIdentifier, useCountdown, useDocumentTitle } from '../lib/hooks';
import { toast } from '../lib/toast';
import { LIVE_AUTH, api, friendlyError, identityFrom } from '../lib/api';

export function VerifyRecovery() {
  useDocumentTitle('Verify your code');
  const navigate = useNavigate();
  const location = useLocation();
  const identifier = ((location.state ?? {}) as { identifier?: string }).identifier ?? '';
  const { remaining, restart } = useCountdown(30);

  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);

  const verify = (value = code) => {
    if (value.replace(/\D/g, '').length !== 6) {
      setError('Enter the 6-digit code we sent you');
      return;
    }
    navigate('/reset-password', { state: { identifier, code: value.replace(/\D/g, '') } });
  };

  return (
    <AuthShell>
      <div className="screen screen--auth">
        <div className="screen__body">
          <button type="button" className="backlink" onClick={() => navigate(-1)} aria-label="Go back">
            <Icon name="arrowLeft" size={24} />
          </button>

          <h1 className="verify__title t-h2">Let’s make sure it’s you</h1>
          <p className="verify__sub t-body">
            We’ve sent your code to {maskIdentifier(identifier)}. Enter it below to continue
          </p>

          <div className="verify__otp">
            <OtpInput
              value={code}
              onChange={(value) => {
                setCode(value);
                if (error) setError(null);
              }}
              invalid={Boolean(error)}
              onComplete={(value) => verify(value)}
            />
            {error ? (
              <p
                className="field__helper"
                role="alert"
                style={{ color: 'var(--danger)', textAlign: 'center' }}
              >
                {error}
              </p>
            ) : null}
          </div>

          <p className="verify__resend verify__resend--small">
            {remaining > 0 ? (
              <>Resend code in 00:{remaining.toString().padStart(2, '0')}</>
            ) : (
              <button
                type="button"
                onClick={() => {
                  const identity = identityFrom(identifier);
                  if (LIVE_AUTH && identity) {
                    api.auth
                      .forgotPassword(identity)
                      .then(() => {
                        restart();
                        toast('A new code is on its way');
                      })
                      .catch((err) => toast(friendlyError(err, 'Couldn’t send a new code. Try again shortly.')));
                    return;
                  }
                  restart();
                  toast('A new code is on its way');
                }}
              >
                Resend code
              </button>
            )}
          </p>

          <button
            type="button"
            className={btnClass('primary', { size: 'lg', block: true, className: 'verify__cta' })}
            onClick={() => verify()}
          >
            Verify &amp; continue
          </button>

          <p className="verify__edit" aria-live="polite">
            {remaining > 0 ? `Code expires in ${formatCountdown(remaining)}` : 'Your code has expired'}
          </p>
        </div>
      </div>
    </AuthShell>
  );
}
