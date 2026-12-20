import { useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AppFrame } from '../components/AppFrame';
import { Icon } from '../components/Icons';
import { btnClass } from '../components/Button';
import { SearchField } from '../components/Fields';
import { ResultCard } from '../components/ProviderCard';
import { Sheet } from '../components/Sheet';
import { PROVIDERS, matchProviders, type Provider } from '../data/providers';
import { groupDigits, parseAmount } from '../lib/format';
import { useDocumentTitle } from '../lib/hooks';

type Sort = 'best' | 'rating' | 'price';

const CATEGORY_LABEL: Record<string, string> = { artisan: 'Artisans', digital: 'Digital freelancers' };

/** Scores how well a provider fits the typed words. 0 means no match. */
function relevance(provider: Provider, query: string, keywordOrder: Provider[]): number {
  const text = query.trim().toLowerCase();
  if (!text) return 1;
  let score = 0;
  const rank = keywordOrder.findIndex((item) => item.id === provider.id);
  if (rank !== -1) score += 20 - rank;
  const haystack = [
    provider.name,
    provider.trade,
    provider.location,
    ...(provider.services?.map((service) => service.title) ?? []),
    ...(provider.specialties ?? []),
  ]
    .join(' ')
    .toLowerCase();
  for (const word of text.split(/\s+/).filter((w) => w.length > 2)) {
    if (haystack.includes(word)) score += 3;
  }
  return score;
}

/** Search results with filters (wireframe "Search Results"). Reads and writes the URL, so Back works. */
export function SearchResults() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();

  const q = params.get('q') ?? '';
  const category = params.get('category') ?? '';
  const location = params.get('location') ?? '';
  const min = params.get('min') ?? '';
  const max = params.get('max') ?? '';
  const sort = (params.get('sort') as Sort | null) ?? 'best';
  const topRated = params.get('rated') === '1';
  const today = params.get('today') === '1';
  const verifiedOnly = params.get('verified') === '1';

  const [text, setText] = useState(q);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState({ location, min, max });

  const hasAvailability = PROVIDERS.some((p) => p.availability);
  const hasVerification = PROVIDERS.some((p) => p.verified !== undefined);

  const update = (changes: Record<string, string | null>) => {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    setParams(next, { replace: true });
  };

  const results = useMemo(() => {
    const keywordOrder = q.trim() ? matchProviders(q) : [];
    const minValue = parseAmount(min);
    const maxValue = parseAmount(max);
    return PROVIDERS.map((provider) => ({ provider, score: relevance(provider, q, keywordOrder) }))
      .filter(({ provider, score }) => {
        if (score <= 0) return false;
        if (category && provider.category !== category) return false;
        if (location && !provider.location.toLowerCase().includes(location.toLowerCase())) return false;
        const rate = parseAmount(provider.rate);
        if (minValue && rate < minValue) return false;
        if (maxValue && rate > maxValue) return false;
        if (topRated && provider.rating < 4.5) return false;
        if (verifiedOnly && provider.verified !== true) return false;
        if (today && provider.availability !== 'today') return false;
        return true;
      })
      .sort((a, b) => {
        if (sort === 'rating') return b.provider.rating - a.provider.rating;
        if (sort === 'price') return parseAmount(a.provider.rate) - parseAmount(b.provider.rate);
        return b.score - a.score || b.provider.rating - a.provider.rating;
      })
      .map(({ provider }) => provider);
  }, [q, category, location, min, max, sort, topRated, today, verifiedOnly]);

  const activeCount = [location, min || max, topRated, today, verifiedOnly].filter(Boolean).length;
  const subject = category ? CATEGORY_LABEL[category] ?? 'Providers' : q.trim() ? `“${q.trim()}”` : 'All providers';
  const title = location ? `${subject} in ${location}` : subject;
  useDocumentTitle(`${title} — search`);

  const clearAll = () => {
    setText('');
    setParams(new URLSearchParams(), { replace: true });
  };

  return (
    <AppFrame>
      <div className="appshell appshell--nav">
        <div className="srch">
          <header className="srch__head">
            <button type="button" className="iconbtn iconbtn--plain" onClick={() => navigate(-1)} aria-label="Go back">
              <Icon name="arrowLeft" size={24} />
            </button>
            <h1 className="srch__title">{title}</h1>
            <span aria-hidden="true" />
          </header>

          <SearchField
            value={text}
            onChange={setText}
            label="Search for a service or skill"
            onSubmit={(value) => update({ q: value.trim() || null })}
          />

          <div className="srch__chips">
            <button
              type="button"
              className={`chip req__chip${activeCount ? ' chip--active' : ''}`}
              onClick={() => {
                setDraft({ location, min, max });
                setOpen(true);
              }}
            >
              Filters{activeCount ? ` (${activeCount})` : ''}
            </button>
            <button
              type="button"
              className={`chip req__chip${topRated ? ' chip--active' : ''}`}
              aria-pressed={topRated}
              onClick={() => update({ rated: topRated ? null : '1' })}
            >
              4.5+ rating
            </button>
            {hasAvailability ? (
              <button
                type="button"
                className={`chip req__chip${today ? ' chip--active' : ''}`}
                aria-pressed={today}
                onClick={() => update({ today: today ? null : '1' })}
              >
                Available today
              </button>
            ) : null}
            {hasVerification ? (
              <button
                type="button"
                className={`chip req__chip${verifiedOnly ? ' chip--active' : ''}`}
                aria-pressed={verifiedOnly}
                onClick={() => update({ verified: verifiedOnly ? null : '1' })}
              >
                Verified only
              </button>
            ) : null}
          </div>

          <div className="srch__bar">
            <p role="status">
              {results.length} {results.length === 1 ? 'provider' : 'providers'}
              {location ? ` near ${location}` : ''}
            </p>
            <label className="srch__sort">
              <span>Sort</span>
              <select value={sort} onChange={(event) => update({ sort: event.target.value === 'best' ? null : event.target.value })}>
                <option value="best">Best match</option>
                <option value="rating">Highest rated</option>
                <option value="price">Lowest starting rate</option>
              </select>
            </label>
          </div>

          {results.length ? (
            <div className="srch__list">
              {results.map((provider) => (
                <ResultCard key={provider.id} provider={provider} />
              ))}
            </div>
          ) : (
            <div className="srch__empty">
              <Icon name="search" size={32} />
              <h2 className="t-h4">No providers match yet</h2>
              <p>
                Try a different word, a wider location or a higher budget. Sabi can also help you describe the job.
              </p>
              <div className="srch__empty-actions">
                {activeCount || q || category ? (
                  <button type="button" className={btnClass('outline')} onClick={clearAll}>
                    Clear search and filters
                  </button>
                ) : null}
                <Link className={btnClass('primary')} to={`/sabi${q ? `?q=${encodeURIComponent(q)}` : ''}`}>
                  Ask Sabi
                </Link>
              </div>
            </div>
          )}

          {results.length ? (
            <p className="srch__ai">
              Not sure which to pick? <Link to={`/sabi${q ? `?q=${encodeURIComponent(q)}` : ''}`}>Let Sabi narrow it down for you</Link>
            </p>
          ) : null}
        </div>
      </div>

      <Sheet open={open} onClose={() => setOpen(false)} title="Filters">
        <div className="srch__filters">
          <div className="field">
            <label className="field__label" htmlFor="flt-location">
              Location
            </label>
            <div className="field__control">
              <Icon name="mapPin" size={20} aria-hidden="true" />
              <input
                id="flt-location"
                className="field__input"
                type="text"
                placeholder="Lekki, Lagos"
                value={draft.location}
                onChange={(event) => setDraft((prev) => ({ ...prev, location: event.target.value }))}
              />
            </div>
          </div>

          <div className="field">
            <span className="field__label">Starting rate (₦)</span>
            <div className="srch__range">
              <div className="field__control">
                <input
                  className="field__input"
                  type="text"
                  inputMode="numeric"
                  aria-label="Minimum starting rate"
                  placeholder="Min"
                  value={draft.min}
                  onChange={(event) => setDraft((prev) => ({ ...prev, min: groupDigits(event.target.value) }))}
                />
              </div>
              <div className="field__control">
                <input
                  className="field__input"
                  type="text"
                  inputMode="numeric"
                  aria-label="Maximum starting rate"
                  placeholder="Max"
                  value={draft.max}
                  onChange={(event) => setDraft((prev) => ({ ...prev, max: groupDigits(event.target.value) }))}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="sheet__footer">
          <button
            type="button"
            className={btnClass('primary', { size: 'lg', block: true })}
            onClick={() => {
              update({
                location: draft.location.trim() || null,
                min: draft.min || null,
                max: draft.max || null,
              });
              setOpen(false);
            }}
          >
            Show results
          </button>
          <button
            type="button"
            className={btnClass('outline', { size: 'lg', block: true })}
            onClick={() => {
              setDraft({ location: '', min: '', max: '' });
              update({ location: null, min: null, max: null });
              setOpen(false);
            }}
          >
            Clear location and budget
          </button>
        </div>
      </Sheet>
    </AppFrame>
  );
}
