import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AppFrame } from '../components/AppFrame';
import { Icon } from '../components/Icons';
import { Sheet } from '../components/Sheet';
import { btnClass } from '../components/Button';
import { getProvider } from '../data/providers';
import { useDocumentTitle } from '../lib/hooks';
import { toast } from '../lib/toast';

export function ProviderProfile() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const provider = getProvider(id);
  useDocumentTitle(provider ? provider.name : 'Provider');

  const [menuOpen, setMenuOpen] = useState(false);

  if (!provider) {
    return (
      <AppFrame>
        <div className="appshell">
          <div className="profile">
            <h1 className="t-h2">Profile not found</h1>
            <p className="t-body muted" style={{ marginTop: 8 }}>
              This provider is no longer on WhoSabi.
            </p>
            <Link className={btnClass('primary', { className: 'reset__cta' })} to="/home">
              Back to discovery
            </Link>
          </div>
        </div>
      </AppFrame>
    );
  }

  const share = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: `${provider.name} on WhoSabi`, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      toast('Profile link copied');
    } catch {
      toast('Could not share this profile');
    }
  };

  const goRequest = () => navigate(`/provider/${provider.id}/request`);

  const services = provider.services ?? [
    {
      title: provider.trade,
      description: `Tell ${provider.name.split(' ')[0]} what you need and agree the scope before work starts.`,
      rate: provider.rateLabel,
    },
  ];

  const aside = (
    <aside className="profile__aside">
      <span className="t-label" style={{ color: 'var(--n-500)' }}>
        {provider.rateLabel.split(':')[0]}
      </span>
      <p className="profile__aside-rate">{provider.rate}</p>
      <p className="profile__row" style={{ height: 24 }}>
        <span className="pcard__star">
          <Icon name="star" size={12} />
        </span>
        {provider.rating.toFixed(1)} ({provider.reviews} reviews)
      </p>
      <button
        type="button"
        className={btnClass('primary', { size: 'lg', block: true })}
        onClick={goRequest}
      >
        Request service
      </button>
      <p className="profile__aside-note">Payment is held until you confirm the work is done.</p>
    </aside>
  );

  return (
    <AppFrame>
      <div className="appshell">
        <div className="profile">
          <div className="profile__topbar">
            <button type="button" className="iconbtn" onClick={() => navigate(-1)} aria-label="Go back">
              <Icon name="arrowLeft" size={24} />
            </button>
            <div className="profile__topbar-actions">
              <button type="button" className="iconbtn iconbtn--plain" onClick={share} aria-label="Share profile">
                <Icon name="shareNetwork" size={24} />
              </button>
              <button
                type="button"
                className="iconbtn iconbtn--plain"
                onClick={() => setMenuOpen(true)}
                aria-label="More options"
              >
                <Icon name="dotsThree" size={24} />
              </button>
            </div>
          </div>

          <div className="profile__head">
            <img className="profile__avatar" src={provider.avatar} alt={provider.name} />
            <div className="profile__ident">
              <span className="profile__pill">{provider.pillLabel}</span>
              <h1 className="profile__name">
                {provider.name}
                <span className="pcard__verified" title="Identity verified">
                  <Icon name="sealCheck" size={16} />
                </span>
              </h1>
              <p className="profile__trade">{provider.trade}</p>
              <p className="profile__row" style={{ marginTop: 6 }}>
                <Icon name="mapPin" size={12} />
                {provider.location}
              </p>
              <p className="profile__row profile__row--star">
                <Icon name="star" size={12} />
                {provider.rating.toFixed(1)} ({provider.reviews} reviews)
              </p>
            </div>
          </div>

          <div className="profile__main">
            {provider.about ? (
              <section className="profile__section">
                <h2 className="profile__h2">About</h2>
                <p className="profile__about">{provider.about}</p>
              </section>
            ) : null}

            {provider.specialties?.length ? (
              <section className="profile__section">
                <h2 className="profile__h3" style={{ marginTop: 0 }}>
                  Specialties
                </h2>
                <div className="chiprow profile__chips">
                  {provider.specialties.map((specialty) => (
                    <span className="chip" key={specialty}>
                      {specialty}
                    </span>
                  ))}
                </div>
              </section>
            ) : null}

            {provider.portfolio?.length ? (
              <section className="profile__section">
                <h2 className="profile__h2">Portfolio</h2>
                <p className="t-small muted" style={{ marginTop: 4 }}>
                  Selected Interior Projects
                </p>
                <div className="profile__portfolio">
                  {provider.portfolio.map((image) => (
                    <img key={image} src={image} alt={`${provider.name} project`} loading="lazy" />
                  ))}
                </div>
              </section>
            ) : null}

            <section className="profile__section">
              <h2 className="profile__h2">Services &amp; Pricing</h2>
              {services.map((item) => (
                <div className="profile__service" key={item.title}>
                  <h3 className="profile__service-title">{item.title}</h3>
                  <p className="profile__service-desc">{item.description}</p>
                  <p className="profile__service-rate">{item.rate}</p>
                </div>
              ))}
              <button
                type="button"
                className={btnClass('primary', { size: 'lg', block: true })}
                onClick={goRequest}
              >
                Request service
              </button>
            </section>
          </div>

          {aside}
        </div>
      </div>

      <Sheet open={menuOpen} onClose={() => setMenuOpen(false)} title="Profile options">
        <div className="sheet__footer">
          <button
            type="button"
            className={btnClass('outline', { size: 'lg', block: true })}
            onClick={() => {
              setMenuOpen(false);
              void share();
            }}
          >
            Share profile
          </button>
          <button
            type="button"
            className={btnClass('quiet', { size: 'lg', block: true })}
            onClick={() => {
              setMenuOpen(false);
              toast('Thanks — our team will review this profile');
            }}
          >
            Report profile
          </button>
        </div>
      </Sheet>
    </AppFrame>
  );
}
