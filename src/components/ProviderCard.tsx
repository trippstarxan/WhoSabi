import { Link } from 'react-router-dom';
import type { Provider } from '../data/providers';
import { Icon } from './Icons';
import { btnClass } from './Button';

export function MetaRows({ provider }: { provider: Provider }) {
  return (
    <>
      <span className="pcard__row">
        <Icon name="mapPin" size={12} />
        <span>{provider.location}</span>
      </span>
      <span className="pcard__row">
        <span className="pcard__star">
          <Icon name="star" size={12} />
        </span>
        <span>
          {provider.rating.toFixed(1)} ({provider.reviews} reviews)
        </span>
      </span>
      <span className="pcard__row pcard__row--strong">{provider.rateLabel}</span>
    </>
  );
}

export function ProviderCard({ provider }: { provider: Provider }) {
  return (
    <article className="pcard">
      <div className="pcard__head">
        <img className="pcard__avatar" src={provider.avatar} alt={provider.name} loading="lazy" />
        <div className="pcard__meta">
          <span className="pcard__name">
            <span>{provider.name}</span>
            <span className="pcard__verified" title="Identity verified">
              <Icon name="sealCheck" size={14} />
            </span>
          </span>
          <span className="pcard__row">{provider.trade}</span>
          <MetaRows provider={provider} />
        </div>
      </div>
      <div className="pcard__cta">
        <Link className={btnClass('primary', { size: 'sm' })} to={`/provider/${provider.id}`}>
          View profile
        </Link>
      </div>
    </article>
  );
}

export function ResultCard({ provider }: { provider: Provider }) {
  return (
    <article className="sabi__result">
      <img src={provider.avatar} alt={provider.name} loading="lazy" />
      <div className="sabi__result-body">
        <div className="sabi__result-meta">
          <span className="pcard__name">
            <span>{provider.name}</span>
            <span className="pcard__verified" title="Identity verified">
              <Icon name="sealCheck" size={14} />
            </span>
          </span>
          <span className="pcard__row">{provider.trade}</span>
          <span className="pcard__row">
            <Icon name="mapPin" size={12} />
            <span>{provider.location}</span>
          </span>
          <span className="pcard__row">
            <span className="pcard__star">
              <Icon name="star" size={12} />
            </span>
            <span>
              {provider.rating.toFixed(1)} ({provider.reviews} reviews)
            </span>
          </span>
          <span className="pcard__row pcard__row--strong">{provider.rateLabel}</span>
        </div>
        <Link className={btnClass('primary')} to={`/provider/${provider.id}`}>
          View profile
        </Link>
      </div>
    </article>
  );
}

export function FeaturedProviderCard({ provider }: { provider: Provider }) {
  return (
    <article className="fcard">
      <div className="fcard__media">
        <img src={provider.cover ?? provider.avatar} alt={`${provider.name}, ${provider.trade}`} loading="lazy" />
      </div>
      <div className="fcard__body">
        <span className="fcard__name">
          {provider.name}
          <span className="pcard__verified" title="Identity verified">
            <Icon name="sealCheck" size={14} />
          </span>
        </span>
        <span className="pcard__row">{provider.trade}</span>
        <span className="pcard__row">
          <Icon name="mapPin" size={12} />
          <span>{provider.location}</span>
        </span>
        <span className="pcard__row">
          <span className="pcard__star">
            <Icon name="star" size={12} />
          </span>
          <span>
            {provider.rating.toFixed(1)} ({provider.reviews} reviews)
          </span>
        </span>
      </div>
      <div className="fcard__foot">
        <span className="fcard__rate">{provider.rateLabel}</span>
        <Link className={btnClass('primary', { size: 'sm' })} to={`/provider/${provider.id}`}>
          View profile
        </Link>
      </div>
    </article>
  );
}
