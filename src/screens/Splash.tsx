import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDocumentTitle } from '../lib/hooks';

export function Splash() {
  const navigate = useNavigate();
  useDocumentTitle('WhoSabi');

  useEffect(() => {
    const timer = window.setTimeout(() => navigate('/welcome', { replace: true }), 2100);
    return () => window.clearTimeout(timer);
  }, [navigate]);

  return (
    <div className="splash" onClick={() => navigate('/welcome')}>
      <span className="splash__glow" aria-hidden="true" />
      <img className="splash__logo" src="/assets/logo-white.png" alt="WhoSabi" />
      <div className="splash__foot">
        <div className="splash__bar" aria-hidden="true">
          <i />
        </div>
      </div>
      <button type="button" className="sr-only" onClick={() => navigate('/welcome')}>
        Continue to WhoSabi
      </button>
    </div>
  );
}
