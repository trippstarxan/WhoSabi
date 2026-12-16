import type { ReactNode } from 'react';
import { Icon } from './Icons';
import { Wordmark } from './Logo';

const POINTS = [
  { icon: 'sealCheck' as const, text: 'Verified identity on every profile' },
  { icon: 'ticket' as const, text: 'Escrow-protected payments' },
  { icon: 'sparkle' as const, text: 'Ask Sabi and get matched in seconds' },
];

export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div className="auth-shell">
      <aside className="authsplit" aria-hidden="true">
        <span className="authsplit__glow" />
        <div>
          <Wordmark tone="white" className="authsplit__logo" />
          <h2 className="authsplit__headline">Find the people who know how.</h2>
          <p className="authsplit__lead">
            Artisans and digital freelancers across Lagos and Abuja — with the proof of work to
            back it up.
          </p>
          <ul className="authsplit__points">
            {POINTS.map((point) => (
              <li className="authsplit__point" key={point.text}>
                <Icon name={point.icon} size={20} />
                <span>{point.text}</span>
              </li>
            ))}
          </ul>
          <div className="authsplit__art">
            <img src="/assets/welcome-artisan.webp" alt="" />
            <img src="/assets/welcome-freelancer.webp" alt="" />
          </div>
        </div>
        <div className="authsplit__foot">
          <Icon name="flagNigeria" size={20} />
          <span>Lagos · Abuja</span>
        </div>
      </aside>

      <div className="auth-main">
        <div className="auth-main__inner">{children}</div>
      </div>
    </div>
  );
}
