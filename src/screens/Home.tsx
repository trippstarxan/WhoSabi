import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AppFrame } from '../components/AppFrame';
import { Icon } from '../components/Icons';
import { LogoMark } from '../components/Logo';
import { btnClass } from '../components/Button';
import { SearchField } from '../components/Fields';
import { FeaturedProviderCard, ProviderCard } from '../components/ProviderCard';
import { Sheet } from '../components/Sheet';
import { CATEGORIES, getProvider } from '../data/providers';
import { useDocumentTitle } from '../lib/hooks';
import { firstName, getSession } from '../lib/session';
import { toast } from '../lib/toast';
import { unreadCount } from '../lib/notifications';

const PICKS = ['damilola-oniru', 'amaka-okafor'];
const FEATURED = 'precious-sani';

export function Home() {
  useDocumentTitle('Discover');
  const navigate = useNavigate();
  const session = getSession();
  const name = firstName(session?.name);

  const [query, setQuery] = useState('');
  const [place, setPlace] = useState<'Lagos' | 'Abuja'>('Lagos');
  const [passOpen, setPassOpen] = useState(false);

  const featured = getProvider(FEATURED);

  return (
    <AppFrame>
      <div className="appshell appshell--nav">
        <div className="home">
          <div className="home__header">
            <LogoMark size={40} className="home__logo" />
            <button
              type="button"
              className="home__bell"
              aria-label="Notifications"
              onClick={() => navigate('/notifications')}
            >
              <Icon name="bell" size={24} />
              {unreadCount() > 0 ? <span className="home__belldot" aria-label="Unread notifications" /> : null}
            </button>
          </div>

          <div className="home__main">
            <div className="home__greeting">
              <h1 className="t-h3">Name it, {name}. We’ll make it happen</h1>
              <Icon name="shootingStar" size={24} />
            </div>

            <div className="home__discover">
              <div>
                <p className="home__loclabel">Your location</p>
                <button
                  type="button"
                  className="location-pill"
                  onClick={() => {
                    const next = place === 'Lagos' ? 'Abuja' : 'Lagos';
                    setPlace(next);
                    // Remembered so Sabi can pass it to the AI as a filter. Only set when the person picks a place.
                    try {
                      localStorage.setItem('whosabi.place', next);
                    } catch {
                      /* ignore */
                    }
                  }}
                  aria-label={`Change location, currently ${place}`}
                >
                  <Icon name="mapPin" size={16} />
                  <span>{place}, Nigeria.</span>
                </button>
              </div>

              <div className="home__search">
                <SearchField
                  value={query}
                  onChange={setQuery}
                  label="Search for a service or skill"
                  onSubmit={(value) =>
                    navigate(`/search?q=${encodeURIComponent(value.trim())}&location=${place}`)
                  }
                />
              </div>
            </div>

            <section className="aicard" aria-labelledby="ask-sabi">
              <span className="aicard__icon" aria-hidden="true">
                <span style={{ display: 'inline-flex', gap: 2, alignItems: 'flex-start' }}>
                  <Icon name="chatCircleDots" size={20} />
                  <Icon name="sparkle" size={16} style={{ marginTop: -6, color: 'var(--accent)' }} />
                </span>
              </span>
              <div>
                <h2 className="aicard__title" id="ask-sabi">
                  Not sure who to hire? Ask Sabi
                </h2>
                <p className="aicard__sub">Describe the job. Let’s find your person.</p>
              </div>
              <div className="aicard__cta">
                <Link className={btnClass('primary')} to="/sabi">
                  Find my person
                </Link>
              </div>
            </section>

            <h2 className="home__section t-body">Or pick a category</h2>

            <div className="catgrid">
              {CATEGORIES.map((category) =>
                category.note ? (
                  <div
                    className="catcard catcard--soon"
                    key={category.id}
                    aria-label={`${category.label} — ${category.note}`}
                  >
                    <img src={category.image} alt="" loading="lazy" />
                    <span className="catcard__label">
                      <span>{category.label}</span>
                      <span className="catcard__soon">{category.note}</span>
                    </span>
                  </div>
                ) : (
                  <Link
                    className="catcard"
                    key={category.id}
                    to={`/search?category=${category.id === 'artisans' ? 'artisan' : 'digital'}&location=${place}`}
                  >
                    <img src={category.image} alt="" loading="lazy" />
                    <span className="catcard__label">{category.label}</span>
                  </Link>
                ),
              )}
            </div>

            <div className="home__head">
              <h2 className="t-h4">Picked for you</h2>
            </div>

            <div className="rail">
              {PICKS.map((id) => {
                const provider = getProvider(id);
                return provider ? <ProviderCard key={id} provider={provider} /> : null;
              })}
            </div>
          </div>

          <div className="home__aside">
            <div className="home__head section-head">
              <h2 className="t-h4">Crowd favorites</h2>
              <Link className="section-head__link" to="/search?sort=rating">
                See all
                <Icon name="arrowRight" size={12} />
              </Link>
            </div>

            {featured ? (
              <div className="featured">
                <FeaturedProviderCard provider={featured} />
              </div>
            ) : null}

            <button type="button" className="passhead" onClick={() => setPassOpen(true)}>
              <Icon name="ticket" size={20} />
              <span>WhoSabi Pass</span>
            </button>

            <section className="passcard">
              <span className="passcard__glow" aria-hidden="true" />
              <h2 className="passcard__title">Your VIP pass to getting it done</h2>
              <p className="passcard__body">
                Enjoy exclusive rewards, special perks and more with WhoSabi Pass
              </p>
              <div className="passcard__cta">
                <button type="button" className={btnClass('primary', { size: 'sm' })} onClick={() => setPassOpen(true)}>
                  Explore Pass
                </button>
              </div>
            </section>
          </div>
        </div>
      </div>

      <Sheet open={passOpen} onClose={() => setPassOpen(false)} title="WhoSabi Pass">
        <p>
          WhoSabi Pass is the membership for people who get things done — exclusive rewards, special
          perks and priority matching with verified pros.
        </p>
        <p>
          Perks and pricing are being finalised for the Lagos and Abuja pilot. Nothing is on sale in
          this build.
        </p>
        <div className="sheet__footer">
          <button
            type="button"
            className={btnClass('primary', { size: 'lg', block: true })}
            onClick={() => {
              setPassOpen(false);
              toast('We’ll let you know when Pass opens');
            }}
          >
            Notify me
          </button>
        </div>
      </Sheet>
    </AppFrame>
  );
}
