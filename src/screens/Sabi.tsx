import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Icon } from '../components/Icons';
import { Sheet } from '../components/Sheet';
import { ResultCard } from '../components/ProviderCard';
import { matchProviders, type Provider } from '../data/providers';
import { useDocumentTitle } from '../lib/hooks';
import { firstName, getSession } from '../lib/session';
import { toast } from '../lib/toast';
import { chatWithSabi } from '../lib/api';
import { SupportSheet } from '../components/SupportSheet';

interface Message {
  id: string;
  role: 'user' | 'sabi';
  text: string;
  providers?: Provider[];
  chips?: string[];
}

const WELCOME_CHIPS = [
  'Find an electrician in VGC',
  'I need a 3D interior designer',
  'How does payment protection work?',
];

const FOLLOW_UP_CHIPS = ['Compare both pros', 'Filter by budget', 'Show more in Lekki'];

let counter = 0;
const nextId = () => `m${(counter += 1)}`;

function buildReply(query: string): Omit<Message, 'id' | 'role'> {
  const q = query.toLowerCase();

  if (/(payment|escrow|protect|refund|pay)/.test(q)) {
    return {
      text: 'Payments on WhoSabi are held until you confirm the work is done. You agree the price up front, the money sits safely in escrow, and it is only released to your pro when you are happy with the job.',
      chips: ['Find a painter in Lekki', 'Show me trusted pros near me'],
    };
  }

  const matches = matchProviders(query).slice(0, 2);

  if (!matches.length) {
    return {
      text: 'I could not match that to a trade yet. Tell me the job in plain words — for example “repaint a two-bedroom flat in Lekki” or “build a store website” — and I will narrow it down.',
      chips: ['Find a painter in Lekki', 'I need a website developer', 'I need a 3D interior designer'],
    };
  }

  const named = matches.map((provider) => provider.name).join(' and ');
  return {
    text: `Here ${matches.length > 1 ? 'are verified pros' : 'is a verified pro'} who can help: ${named}. ${
      matches.length > 1 ? 'Both are' : 'This pro is'
    } identity-checked, with real client reviews on their profile.`,
    providers: matches,
    chips: FOLLOW_UP_CHIPS,
  };
}

export function Sabi() {
  useDocumentTitle('Sabi — your AI assistant');
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const queryParam = params.get('q');
  const name = firstName(getSession()?.name);

  const threadRef = useRef<HTMLDivElement | null>(null);
  const [pending, setPending] = useState(false);
  const [draft, setDraft] = useState('');
  const [menu, setMenu] = useState(false);
  const [support, setSupport] = useState(false);

  const initial = useMemo<Message[]>(
    () => [
      {
        id: 'seed-1',
        role: 'sabi',
        text: `Hey, ${name}. I’m Sabi. Tell me what you need done and I’ll help you find the right person`,
        chips: WELCOME_CHIPS,
      },
      {
        id: 'seed-2',
        role: 'user',
        text: 'I need someone to redesign my living room in Orchid, Lagos',
      },
      {
        id: 'seed-3',
        role: 'sabi',
        text: 'Here are verified interior designers near Orchid, Lekki who can help with your living room redesign',
        providers: matchProviders('interior 3d living room').slice(0, 2),
        chips: FOLLOW_UP_CHIPS,
      },
    ],
    [name],
  );

  const [messages, setMessages] = useState<Message[]>(initial);

  const scrollToEnd = () => {
    window.requestAnimationFrame(() => {
      const node = threadRef.current;
      if (node) node.scrollTop = node.scrollHeight;
    });
  };

  const send = (raw: string) => {
    const text = raw.trim();
    if (!text || pending) return;
    setDraft('');
    setMessages((prev) => [...prev, { id: nextId(), role: 'user', text }]);
    setPending(true);
    scrollToEnd();

    chatWithSabi(text)
      .then((answer) => (answer ? { text: answer, chips: FOLLOW_UP_CHIPS } : buildReply(text)))
      .catch(() => buildReply(text))
      .then((reply) => {
        setMessages((prev) => [...prev, { id: nextId(), role: 'sabi', ...reply }]);
        setPending(false);
        scrollToEnd();
      });
  };

  useEffect(() => {
    if (!queryParam) return;
    const text = queryParam;
    params.delete('q');
    setParams(params, { replace: true });
    send(text);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queryParam]);

  useEffect(() => {
    scrollToEnd();
  }, [messages.length, pending]);

  return (
    <div className="sabi">
      <header className="sabi__head">
        <button type="button" className="iconbtn iconbtn--plain" onClick={() => navigate(-1)} aria-label="Go back">
          <Icon name="arrowLeft" size={24} />
        </button>

        <span className="sabi__avatar" aria-hidden="true">
          <Icon name="chatCircleDots" size={20} />
          <Icon name="sparkle" size={16} />
        </span>

        <div>
          <span className="sabi__title">
            Sabi
            <span className="sabi__status">Your AI assistant</span>
          </span>
        </div>

        <button type="button" className="iconbtn iconbtn--plain" onClick={() => setMenu(true)} aria-label="Conversation options">
          <Icon name="dotsThree" size={24} />
        </button>
      </header>

      <div className="sabi__thread" ref={threadRef}>
        <div className="sabi__divider" aria-hidden="true" />

        <p className="sabi__note">
          I only suggest providers listed on WhoSabi. I can’t verify IDs, release payments or decide disputes.{' '}
          <button type="button" className="sabi__notelink" onClick={() => setSupport(true)}>
            Talk to a person
          </button>
        </p>

        {messages.map((message) => (
          <div key={message.id} style={{ display: 'contents' }}>
            <div className={message.role === 'user' ? 'bubble bubble--user sabi__bubble' : 'bubble sabi__bubble'}>
              {message.text}
            </div>

            {message.providers?.length ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {message.providers.map((provider) => (
                  <ResultCard key={provider.id} provider={provider} />
                ))}
              </div>
            ) : null}

            {message.chips?.length ? (
              <div className="sabi__chips">
                {message.chips.map((chip) => (
                  <button
                    type="button"
                    className="chip"
                    key={chip}
                    onClick={() => {
                      if (chip === 'Compare both pros') {
                        toast('Open each profile to compare side by side');
                        return;
                      }
                      send(chip);
                    }}
                  >
                    {chip}
                  </button>
                ))}
              </div>
            ) : null}
          </div>
        ))}

        {pending ? (
          <p className="sabi__typing">
            <Icon name="circleNotch" size={16} />
            Sabi is finding matches
          </p>
        ) : null}
      </div>

      <form
        className="sabi__composer"
        onSubmit={(event) => {
          event.preventDefault();
          send(draft);
        }}
      >
        <div className="sabi__composer-inner">
          <button
            type="button"
            className="sabi__icon"
            aria-label="Add an attachment"
            onClick={() => toast('Attachments arrive with the next release')}
          >
            <Icon name="paperclip" size={24} />
          </button>
          <input
            type="text"
            aria-label="Message Sabi"
            placeholder="Tell Sabi what you need..."
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
          />
          <button
            type="button"
            className="sabi__icon"
            aria-label="Voice input"
            onClick={() => toast('Voice input arrives with the next release')}
          >
            <Icon name="microphone" size={24} />
          </button>
          <button type="submit" className="sabi__send" disabled={!draft.trim() || pending} aria-label="Send message">
            <Icon name="arrowUp" size={24} />
          </button>
        </div>
      </form>

      <Sheet open={menu} onClose={() => setMenu(false)} title="Conversation">
        <p>
          Sabi matches your words against verified WhoSabi profiles. Every pro Sabi suggests has an
          identity check and real client reviews on their profile.
        </p>
        <div className="sheet__footer">
          <button
            type="button"
            className="btn btn--primary btn--lg btn--block"
            onClick={() => {
              setMessages(initial);
              setMenu(false);
              toast('Started a new conversation');
            }}
          >
            Start a new conversation
          </button>
          <button
            type="button"
            className="btn btn--outline btn--lg btn--block"
            onClick={() => {
              setMenu(false);
              setSupport(true);
            }}
          >
            Talk to a person
          </button>
        </div>
      </Sheet>

      <SupportSheet open={support} onClose={() => setSupport(false)} />
    </div>
  );
}
