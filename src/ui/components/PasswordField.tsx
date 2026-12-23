import { useState } from 'react';
import { PASSWORD_MIN_LENGTH } from '@/services/auth';
import { COPY } from '@/ui/copy';

const C = COPY.login;

/** One password field with "Show password". `isNew`: the player chooses a password here. */
export function PasswordField({
  id,
  label,
  isNew = false,
  value,
  onChange,
}: {
  id: string;
  label: string;
  isNew?: boolean;
  value: string;
  onChange: (value: string) => void;
}) {
  const [shown, setShown] = useState(false);
  return (
    <>
      <label htmlFor={id} className="email-login__label">
        {label}
      </label>
      <input
        id={id}
        className="email-login__input"
        type={shown ? 'text' : 'password'}
        autoComplete={isNew ? 'new-password' : 'current-password'}
        required
        minLength={isNew ? PASSWORD_MIN_LENGTH : undefined}
        aria-describedby={isNew ? `${id}-rule` : undefined}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
      <span className="email-login__links">
        {isNew && (
          <span id={`${id}-rule`} className="email-login__help">
            {C.passwordRule}
          </span>
        )}
        <button
          type="button"
          className="link-button"
          aria-pressed={shown}
          onClick={() => setShown((on) => !on)}
        >
          {shown ? C.hidePassword : C.showPassword}
        </button>
      </span>
    </>
  );
}
