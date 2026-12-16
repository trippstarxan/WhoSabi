import { Link } from 'react-router-dom';
import { useDocumentTitle } from '../lib/hooks';
import { Wordmark } from '../components/Logo';
import { btnClass } from '../components/Button';

export function Welcome() {
  useDocumentTitle('Welcome');

  return (
    <div className="welcome">
      <Wordmark className="welcome__logo" />

      <div className="welcome__copy">
        <h1 className="welcome__title t-h1">Find the people who know how.</h1>
        <p className="welcome__sub t-body">
          Need a trusted artisan or digital freelancer? Sabi connects you.
        </p>

        <div className="welcome__hero" aria-hidden="true">
          <div className="herocard herocard--artisan">
            <img src="/assets/welcome-artisan.webp" alt="" />
            <span className="overlay-pill herocard__pill">Artisan</span>
          </div>
          <div className="herocard herocard--freelancer">
            <img src="/assets/welcome-freelancer.webp" alt="" />
            <span className="overlay-pill herocard__pill">Digital Freelancer</span>
          </div>
        </div>
      </div>

      <div className="welcome__actions">
        <Link className={btnClass('primary', { block: true })} to="/signup">
          Find a pro
        </Link>
        <Link className={btnClass('secondary', { block: true })} to="/signup?role=pro">
          I’m a pro
        </Link>
        <p className="welcome__login">
          Already have an account? <Link to="/login">Log in</Link>
        </p>
      </div>
    </div>
  );
}
