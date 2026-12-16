import { useRef, type ClipboardEvent, type KeyboardEvent } from 'react';

const LENGTH = 6;

export function OtpInput({
  value,
  onChange,
  label = 'Verification code',
  invalid,
  onComplete,
}: {
  value: string;
  onChange: (value: string) => void;
  label?: string;
  invalid?: boolean;
  onComplete?: (value: string) => void;
}) {
  const refs = useRef<Array<HTMLInputElement | null>>([]);
  const cells = value.padEnd(LENGTH, ' ').slice(0, LENGTH).split('');

  const commit = (next: string) => {
    const clean = next.replace(/\D/g, '').slice(0, LENGTH);
    onChange(clean);
    if (clean.length === LENGTH) onComplete?.(clean);
  };

  const handleChange = (index: number, raw: string) => {
    const incoming = raw.replace(/\D/g, '');

    if (!incoming) {
      const chars = cells.slice();
      chars[index] = ' ';
      commit(chars.join('').trimEnd());
      return;
    }

    if (incoming.length > 1) {
      const chars = cells.slice();
      let cursor = index;
      for (const ch of incoming) {
        if (cursor >= LENGTH) break;
        chars[cursor] = ch;
        cursor += 1;
      }
      commit(chars.join('').trimEnd());
      refs.current[Math.min(cursor, LENGTH - 1)]?.focus();
      return;
    }

    const chars = cells.slice();
    chars[index] = incoming;
    commit(chars.join('').trimEnd());
    if (index < LENGTH - 1) refs.current[index + 1]?.focus();
  };

  const handleKeyDown = (index: number, event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Backspace') {
      const chars = cells.slice();
      if (cells[index]?.trim()) {
        chars[index] = ' ';
        commit(chars.join('').trimEnd());
      } else if (index > 0) {
        chars[index - 1] = ' ';
        commit(chars.join('').trimEnd());
        refs.current[index - 1]?.focus();
      }
      event.preventDefault();
    }
    if (event.key === 'ArrowLeft' && index > 0) {
      refs.current[index - 1]?.focus();
      event.preventDefault();
    }
    if (event.key === 'ArrowRight' && index < LENGTH - 1) {
      refs.current[index + 1]?.focus();
      event.preventDefault();
    }
  };

  const handlePaste = (event: ClipboardEvent<HTMLInputElement>) => {
    const text = event.clipboardData.getData('text');
    if (text) {
      event.preventDefault();
      commit(text);
      refs.current[LENGTH - 1]?.focus();
    }
  };

  return (
    <div className={`otp${invalid ? ' otp--error' : ''}`} role="group" aria-label={label}>
      {Array.from({ length: LENGTH }, (_, index) => (
        <input
          key={index}
          ref={(node) => {
            refs.current[index] = node;
          }}
          className="otp__cell"
          type="text"
          inputMode="numeric"
          autoComplete={index === 0 ? 'one-time-code' : 'off'}
          maxLength={LENGTH}
          value={cells[index]?.trim() ?? ''}
          aria-label={`${label}, digit ${index + 1} of ${LENGTH}`}
          aria-invalid={invalid ? true : undefined}
          onChange={(event) => handleChange(index, event.target.value)}
          onKeyDown={(event) => handleKeyDown(index, event)}
          onPaste={handlePaste}
          onFocus={(event) => event.currentTarget.select()}
        />
      ))}
    </div>
  );
}

export { LENGTH as OTP_LENGTH };
