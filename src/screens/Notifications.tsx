import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AppFrame } from '../components/AppFrame';
import { Icon } from '../components/Icons';
import { btnClass } from '../components/Button';
import { useDocumentTitle } from '../lib/hooks';
import { ago, buildNotices, isUnread, markNoticesSeen, type Notice } from '../lib/notifications';

/** Notifications — built from real events in this browser (requests, payments, disputes, verification). */
export function Notifications() {
  useDocumentTitle('Notifications');
  const navigate = useNavigate();
  const [items] = useState<Array<Notice & { unread: boolean }>>(() =>
    buildNotices().map((notice) => ({ ...notice, unread: isUnread(notice) })),
  );

  useEffect(() => {
    markNoticesSeen();
  }, []);

  return (
    <AppFrame>
      <div className="appshell appshell--nav">
        <div className="srch">
          <header className="srch__head">
            <button type="button" className="iconbtn iconbtn--plain" onClick={() => navigate(-1)} aria-label="Go back">
              <Icon name="arrowLeft" size={24} />
            </button>
            <h1 className="srch__title">Notifications</h1>
            <span aria-hidden="true" />
          </header>

          {items.length === 0 ? (
            <div className="srch__empty">
              <Icon name="bell" size={32} />
              <h2 className="t-h4">You’re all caught up</h2>
              <p>Request replies, payment confirmations, disputes and verification updates will appear here.</p>
              <div className="srch__empty-actions">
                <Link className={btnClass('primary')} to="/search">
                  Find a provider
                </Link>
              </div>
            </div>
          ) : (
            <ul className="notes">
              {items.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    className={`notes__item${item.unread ? ' notes__item--new' : ''}`}
                    onClick={() => item.to && navigate(item.to)}
                  >
                    <span className="notes__dot" aria-hidden="true" />
                    <span className="notes__text">
                      <strong>{item.title}</strong>
                      {item.body ? <span>{item.body}</span> : null}
                    </span>
                    <time dateTime={item.at}>{ago(item.at)}</time>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </AppFrame>
  );
}
