import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Icon } from '../components/Icons';
import { Sheet } from '../components/Sheet';
import { ResultCard } from '../components/ProviderCard';
import { matchProviders, type Provider } from '../data/providers';
import { useDocumentTitle } from '../lib/hooks';
import { firstName, getSession } from '../lib/session';
import { toast } from '../lib/toast';
import { chatWithSabi, friendlyError, type ChatFilters } from '../lib/api';
import { SupportSheet } from '../components/SupportSheet';

interface Message {
  id: string;
  role: 'user' | 'sabi';
  text: string;
  providers?: Provider[];
  chips?: string[];
  /** Where a Sabi reply came from, so it's clear whether the AI answered. */
  source?: 'ai' | 'local' | 'error';
}

const WELCOME_CHIPS = [
  'Find an electrician in VGC',
  'I need a 3D interior designer',
  'How does payment protection work?',
];

const FOLLOW_UP_CHIPS = ['Compare both pros', 'Filter by budget', 'Show more in Lekki'];

/**
 * For testing the real AI: set VITE_SABI_FALLBACK=off and a failed AI call shows the error
 * instead of quietly answering from the offline matcher.
 */
const FALLBACK_OFF = import.meta.env.VITE_SABI_FALLBACK === 'off';

const savedPlace = (): string | undefined => {
  try {
    return localStorage.getItem('whosabi.place') ?? undefined;
  } catch {
    return undefined;
  }
};

/**
 * Offline stand-in for small talk. The real assistant (the AI team's service) is meant to do this properly:
 * answer greetings, hold a short helpful conversation, then lead to recommending professionals.
 */
function smallTalk(q: string): Omit<Message, 'id' | 'role' | 'source'> | null {
  const text = q.trim().toLowerCase();

  if (/^(hi|hello|hey|hiya|howdy|yo|gm|good\s+(morning|afternoon|evening|day))(\s+(there|sabi))?[\s!.,]*$/.test(text)) {
    return {
      text: 'Hello! I’m Sabi. Tell me what you need done, where you are and roughly what you want to spend, and I’ll suggest verified pros.',
      chips: WELCOME_CHIPS,
    };
  }
  if (/(how are you|how'?s it going|how far|how are things)/.test(text)) {
    return {
      text: 'Doing well, thank you for asking! What can I help you find today: a tradesperson, a designer, a developer?',
      chips: WELCOME_CHIPS,
    };
  }
  if (/^(okay|ok|alright|cool|great|nice|fine)[\s!.,]*$/.test(text)) {
    return {
      text: 'Great. What would you like to get done? Tell me the job and your area, and I’ll find someone for it.',
      chips: WELCOME_CHIPS,
    };
  }
  if (/^(thanks|thank you|thx|cheers)\b[\s!.,a-z]*$/.test(text)) {
    return {
      text: 'You’re welcome! If you have another job in mind, tell me what it is and I’ll find someone for it.',
      chips: WELCOME_CHIPS,
    };
  }
  if (/^(bye|goodbye|see you|later)\b/.test(text)) {
    return { text: 'Take care! Come back any time you need a pro.' };
  }
  if (/(who are you|what are you|what can you do|how do you work|^help[\s!?.]*$)/.test(text)) {
    return {
      text: 'I’m Sabi, WhoSabi’s assistant. I help you find verified artisans and digital freelancers, explain how payment protection works, and point you to a person when you need one. What do you need done?',
      chips: WELCOME_CHIPS,
    };
  }
  if (/(i don'?t know|not sure|any suggestion|what do you recommend|recommend me)/.test(text)) {
    return {
      text: 'No problem. Tell me what you’d like to achieve, for example a freshly painted room, a leaking pipe or a new website, and I’ll suggest who can help.',
      chips: ['Find a painter in Lekki', 'I need a website developer', 'I need a 3D interior designer'],
    };
  }
  return null;
}

let counter = 0;
const nextId = () => `m${(counter += 1)}`;

function buildReply(query: string): Omit<Message, 'id' | 'role'> {
  const q = query.toLowerCase();

  const chat = smallTalk(query);
  if (chat) return chat;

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
    } identity-checked, with real client reviews on their profile. To narrow it down, tell me your area and budget.`,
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

    // Filters are only what the person chose themselves: a place picked on Home, or ?location= and ?category= in the link.
    const location = params.get('location') ?? savedPlace();
    const category = params.get('category') ?? undefined;
    const filters: ChatFilters | undefined =
      location || category ? { ...(location ? { location } : {}), ...(category ? { category } : {}) } : undefined;

    const offline = (query: string) => ({ ...buildReply(query), source: 'local' as const });
    const failed = (reason: string) => ({
      text: `The AI assistant couldn’t answer: ${reason}. Offline mode is switched off for testing.`,
      source: 'error' as const,
    });

    chatWithSabi(text, filters)
      .then((answer) =>
        answer
          ? { text: answer, chips: FOLLOW_UP_CHIPS, source: 'ai' as const }
          : FALLBACK_OFF
            ? failed('the backend address isn’t configured')
            : offline(text),
      )
      .catch((err) => (FALLBACK_OFF ? failed(friendlyError(err, 'the server returned an error')) : offline(text)))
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

            {message.role === 'sabi' && message.source ? (
              <span className="sabi__source">
                {message.source === 'ai' ? 'Sabi AI' : message.source === 'local' ? 'Offline mode' : 'Not answered'}
              </span>
            ) : null}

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
