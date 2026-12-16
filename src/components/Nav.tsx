import { NavLink, useNavigate } from 'react-router-dom';
import { Icon, type IconName } from './Icons';
import { LogoMark, Wordmark } from './Logo';
import { SearchField } from './Fields';
import { useState } from 'react';

const ITEMS: { to: string; label: string; icon: IconName }[] = [
  { to: '/home', label: 'Home', icon: 'house' },
  { to: '/sabi', label: 'Explore', icon: 'compass' },
];

export function BottomNav({
  onJobs,
  onAccount,
  unread,
}: {
  onJobs: () => void;
  onAccount: () => void;
  unread?: boolean;
}) {
  return (
    <nav className="appnav appnav--bar" aria-label="Primary">
      {ITEMS.map((item) => (
        <NavLink key={item.to} to={item.to} className="appnav__item">
          <Icon name={item.icon} size={24} />
          <span>{item.label}</span>
        </NavLink>
      ))}
      <button type="button" className="appnav__item" onClick={onJobs}>
        <Icon name="briefcase" size={24} />
        <span>My Jobs</span>
      </button>
      <button type="button" className="appnav__item" onClick={onAccount}>
        <span style={{ position: 'relative', display: 'inline-flex' }}>
          <Icon name="userCircle" size={24} />
          {unread ? (
            <span
              style={{
                position: 'absolute',
                top: -2,
                right: -2,
                width: 8,
                height: 8,
                borderRadius: 99,
                background: 'var(--primary)',
              }}
            />
          ) : null}
        </span>
        <span>Account</span>
      </button>
    </nav>
  );
}

export function AppHeader({
  onJobs,
  onAccount,
  onNotifications,
}: {
  onJobs: () => void;
  onAccount: () => void;
  onNotifications: () => void;
}) {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');

  return (
    <header className="appheader">
      <div className="appheader__inner">
        <NavLink to="/home" className="appheader__brand" aria-label="WhoSabi home">
          <LogoMark size={36} />
          <Wordmark className="appheader__wordmark" />
        </NavLink>

        <div className="appheader__search">
          <SearchField
            value={query}
            onChange={setQuery}
            label="Search WhoSabi"
            placeholder="Search for a service or skill"
            onSubmit={(value) => navigate(`/sabi?q=${encodeURIComponent(value || 'Find me a pro')}`)}
          />
        </div>

        <nav className="appheader__nav" aria-label="Sections">
          <NavLink to="/home" className="appheader__link">
            <Icon name="house" size={18} />
            Home
          </NavLink>
          <button type="button" className="appheader__link" onClick={onJobs}>
            <Icon name="briefcase" size={18} />
            My Jobs
          </button>
          <NavLink to="/sabi" className="appheader__link">
            <Icon name="chatCircleDots" size={18} />
            Sabi
          </NavLink>
        </nav>

        <div className="appheader__tools">
          <button type="button" className="iconbtn" onClick={onNotifications} aria-label="Notifications">
            <Icon name="bell" size={24} />
          </button>
          <button type="button" className="iconbtn" onClick={onAccount} aria-label="Account">
            <Icon name="userCircle" size={26} />
          </button>
        </div>
      </div>
    </header>
  );
}
