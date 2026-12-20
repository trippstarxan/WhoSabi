import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AuthShell } from '../components/AuthShell';
import { Icon } from '../components/Icons';
import { btnClass } from '../components/Button';
import { OtpInput } from '../components/OtpInput';
import { formatCountdown, useCountdown, useDocumentTitle } from '../lib/hooks';
import { setSession, type Session } from '../lib/session';
import { toast } from '../lib/toast';

interface SignupState {
  name?: string;
  email?: string;
  phone?: string;
  role?: 'client' | 'provider';
}

export function VerifyPhone() {
  useDocumentTitle('Verify your phone number');
  const navigate = useNavigate();
  const location = useLocation();
  const state = (location.state ?? {}) as SignupState;
  const { remaining, restart } = useCountdown(30);

  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);

  const confirm = (value = code) => {
    if (value.replace(/\D/g, '').length !== 6) {
      setError('Enter the 6-digit code we sent you');
      return;
    }
    const session: Session = {
      name: state.name ?? 'Danjuma',
      email: state.email,
      phone: state.phone,
      role: state.role ?? 'client',
      createdAt: new Date().toISOString(),
    };
    setSession(session);
    toast('Phone number verified');
    navigate(session.role === 'provider' ? '/join/category' : '/home', { replace: true });
  };

  return (
    <AuthShell>
      <div className="screen screen--auth">
        <div className="screen__body">
          <button type="button" className="backlink" onClick={() => navigate(-1)} aria-label="Go back">
            <Icon name="arrowLeft" size={24} />
          </button>

          <h1 className="verify__title t-h2">Verify your phone number</h1>
          <p className="verify__sub t-body">
            Enter the 6-digit verification code sent to your phone number.
          </p>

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
              <p
                className="field__helper"
                role="alert"
                style={{ color: 'var(--danger)', textAlign: 'center' }}
              >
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
            onClick={() => confirm()}
          >
            Confirm &amp; continue
          </button>

          <p className="verify__edit">
            Entered the wrong number?{' '}
            <button type="button" onClick={() => navigate('/signup')}>
              Edit it
            </button>
          </p>
        </div>
      </div>
    </AuthShell>
  );
}
