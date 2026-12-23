import { useEffect, useRef, useState, type FormEvent } from 'react';
import { signInWithPassword } from '@/services/auth';
import { COPY } from '@/ui/copy';

const C = COPY.login;

export interface EmailLoginProps {
  /** "Play on this device only". Leave out to hide the link. */
  onPlayLocal?: () => void;
  /** Give the focus to the first field when it shows. */
  autoFocus?: boolean;
}

/**
 * Email and password (owner decision 2, changed 2026-12-23).
 * No sign-up and no login emails: the owner makes the one account in the
 * Supabase dashboard. After the login, the device remembers the player.
 */
export function EmailLogin({ onPlayLocal, autoFocus }: EmailLoginProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const emailRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (autoFocus) emailRef.current?.focus();
  }, [autoFocus]);

  async function logIn(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    const result = await signInWithPassword(email, password);
    setBusy(false);
    // On success the auth listener updates the app. Nothing more to do here.
    if (!result.ok) setError(result.message);
  }

  return (
    <div className="email-login">
      <form onSubmit={(event) => void logIn(event)} className="email-login__form">
        <label htmlFor="login-email" className="email-login__label">
          {C.emailLabel}
        </label>
        <input
          ref={emailRef}
          id="login-email"
          className="email-login__input"
          type="email"
          autoComplete="username"
          inputMode="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
        <label htmlFor="login-password" className="email-login__label">
          {C.passwordLabel}
        </label>
        <input
          id="login-password"
          className="email-login__input"
          type={showPassword ? 'text' : 'password'}
          autoComplete="current-password"
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
        <span className="email-login__links">
          <button
            type="button"
            className="link-button"
            aria-pressed={showPassword}
            onClick={() => setShowPassword((shown) => !shown)}
          >
            {showPassword ? C.hidePassword : C.showPassword}
          </button>
        </span>
        <p className="email-login__help">{C.help}</p>
        <button
          type="submit"
          className="button"
          disabled={busy || email.trim() === '' || password === ''}
        >
          {busy ? C.checking : C.logIn}
        </button>
        <p className="email-login__help">{C.forgot}</p>
      </form>
      {error && (
        <p className="email-login__error" role="alert">
          {error}
        </p>
      )}
      {onPlayLocal && (
        <button type="button" className="link-button" onClick={onPlayLocal}>
          {C.playLocal}
        </button>
      )}
    </div>
  );
}
