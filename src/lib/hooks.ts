import { useEffect, useRef, useState } from 'react';

export function useDocumentTitle(title: string) {
  useEffect(() => {
    const previous = document.title;
    document.title = title.includes('WhoSabi') ? title : `${title} · WhoSabi`;
    return () => {
      document.title = previous;
    };
  }, [title]);
}

/** Countdown used by the resend-code controls. */
export function useCountdown(seconds = 30) {
  const [remaining, setRemaining] = useState(seconds);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    if (remaining <= 0) return;
    timer.current = window.setTimeout(() => setRemaining((value) => value - 1), 1000);
    return () => window.clearTimeout(timer.current);
  }, [remaining]);

  const restart = () => setRemaining(seconds);

  return { remaining, restart };
}

export function formatCountdown(seconds: number) {
  const mm = Math.floor(seconds / 60);
  const ss = seconds % 60;
  return `${mm}:${ss.toString().padStart(2, '0')}`;
}

export function maskIdentifier(identifier: string) {
  const value = identifier.trim();
  if (!value) return 'dan****@gmail.com';
  if (value.includes('@')) {
    const [name, domain] = value.split('@');
    const visible = name.slice(0, 3);
    return `${visible}${'*'.repeat(Math.max(4, name.length - visible.length))}@${domain}`;
  }
  const digits = value.replace(/\D/g, '');
  if (digits.length < 4) return value;
  return `${digits.slice(0, 2)}${'*'.repeat(Math.max(3, digits.length - 4))}${digits.slice(-2)}`;
}

export function tomorrowISO() {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  return date.toISOString().slice(0, 10);
}
