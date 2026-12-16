import { useId, useState, type InputHTMLAttributes, type ReactNode } from 'react';
import { Icon } from './Icons';

interface BaseFieldProps {
  label?: string;
  error?: string | null;
  helper?: string;
  id?: string;
}

interface TextFieldProps
  extends BaseFieldProps,
    Omit<InputHTMLAttributes<HTMLInputElement>, 'id' | 'className'> {
  trailing?: ReactNode;
}

export function TextField({
  label,
  error,
  helper,
  id,
  trailing,
  type = 'text',
  ...rest
}: TextFieldProps) {
  const autoId = useId();
  const fieldId = id ?? autoId;
  const describedBy = error || helper ? `${fieldId}-help` : undefined;

  return (
    <div className={`field${error ? ' field--error' : ''}${rest.disabled ? ' field--disabled' : ''}`}>
      {label ? (
        <label className="field__label" htmlFor={fieldId}>
          {label}
        </label>
      ) : null}
      <div className="field__control">
        <input
          id={fieldId}
          className="field__input"
          type={type}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          {...rest}
        />
        {trailing}
      </div>
      {error || helper ? (
        <p className="field__helper" id={describedBy}>
          {error ?? helper}
        </p>
      ) : null}
    </div>
  );
}

export function PasswordField({
  label = 'Password',
  value,
  onChange,
  error,
  helper,
  id,
  placeholder = 'Enter your password',
  autoComplete = 'current-password',
  onBlur,
}: {
  label?: string;
  value: string;
  onChange: (value: string) => void;
  error?: string | null;
  helper?: string;
  id?: string;
  placeholder?: string;
  autoComplete?: string;
  onBlur?: () => void;
}) {
  const [visible, setVisible] = useState(false);
  const autoId = useId();
  const fieldId = id ?? autoId;

  return (
    <TextField
      id={fieldId}
      label={label}
      type={visible ? 'text' : 'password'}
      value={value}
      placeholder={placeholder}
      autoComplete={autoComplete}
      error={error}
      helper={helper}
      onBlur={onBlur}
      onChange={(event) => onChange(event.target.value)}
      trailing={
        <button
          type="button"
          className="field__reveal"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? 'Hide password' : 'Show password'}
          aria-pressed={visible}
        >
          <Icon name={visible ? 'eye' : 'eyeOff'} size={20} />
        </button>
      }
    />
  );
}

export function PhoneField({
  label = 'Phone number',
  value,
  onChange,
  error,
  helper,
}: {
  label?: string;
  value: string;
  onChange: (value: string) => void;
  error?: string | null;
  helper?: string;
}) {
  const id = useId();
  const describedBy = error || helper ? `${id}-help` : undefined;

  const handle = (raw: string) => {
    const digits = raw.replace(/\D/g, '').replace(/^0+/, '').slice(0, 10);
    onChange(digits);
  };

  const pretty = value.replace(/(\d{3})(\d{0,3})(\d{0,4})/, (_m, a: string, b: string, c: string) =>
    [a, b, c].filter(Boolean).join(' '),
  );

  return (
    <div className={`field${error ? ' field--error' : ''}`}>
      <label className="field__label" htmlFor={id}>
        {label}
      </label>
      <div className="field__control">
        <div className="phone">
          <span className="phone__flag" aria-hidden="true">
            <Icon name="flagNigeria" size={20} />
            <Icon name="caretDown" size={12} style={{ marginLeft: 4 }} />
          </span>
          <span className="phone__prefix">+234</span>
          <span className="phone__divider" aria-hidden="true" />
        </div>
        <input
          id={id}
          className="field__input"
          type="tel"
          inputMode="numeric"
          autoComplete="tel-national"
          placeholder="801 234 5678"
          value={pretty}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          onChange={(event) => handle(event.target.value)}
        />
      </div>
      {error || helper ? (
        <p className="field__helper" id={describedBy}>
          {error ?? helper}
        </p>
      ) : null}
    </div>
  );
}

export function SearchField({
  value,
  onChange,
  onSubmit,
  placeholder = 'Search for a service or skill',
  label = 'Search',
  autoFocus,
}: {
  value: string;
  onChange: (value: string) => void;
  onSubmit?: (value: string) => void;
  placeholder?: string;
  label?: string;
  autoFocus?: boolean;
}) {
  return (
    <form
      className="searchfield"
      role="search"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit?.(value);
      }}
    >
      <span className="searchfield__icon">
        <Icon name="search" size={20} />
      </span>
      <input
        className="searchfield__input"
        type="search"
        aria-label={label}
        placeholder={placeholder}
        value={value}
        autoFocus={autoFocus}
        onChange={(event) => onChange(event.target.value)}
      />
    </form>
  );
}
