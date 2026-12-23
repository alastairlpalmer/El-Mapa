import { useEffect, useRef, useState, type FormEvent } from 'react';
import { LOGIN_CODE_LENGTH, sendLoginCode, verifyLoginCode } from '@/services/auth';
import { COPY } from '@/ui/copy';

const C = COPY.login;

export interface EmailLoginProps {
  /** "Play on this device only". Leave out to hide the link. */
  onPlayLocal?: () => void;
  /** Give the focus to the first field when it shows. */
  autoFocus?: boolean;
}

/**
 * Email, then a 6-digit code (owner decision 2026-12-23, decision 2).
 * After the code, the device remembers the player: no second code on it.
 */
export function EmailLogin({ onPlayLocal, autoFocus }: EmailLoginProps) {
  const [step, setStep] = useState<'email' | 'code'>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const codeRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!autoFocus && step === 'email') return;
    (step === 'email' ? emailRef : codeRef).current?.focus();
  }, [step, autoFocus]);

  async function send(event?: FormEvent) {
    event?.preventDefault();
    setBusy(true);
    setError(null);
    const result = await sendLoginCode(email);
    setBusy(false);
    if (result.ok) {
      setCode('');
      setStep('code');
    } else {
      setError(result.message);
    }
  }

  async function check(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    const result = await verifyLoginCode(email, code);
    setBusy(false);
    // On success the auth listener updates the app. Nothing more to do here.
    if (!result.ok) setError(result.message);
  }

  return (
    <div className="email-login">
      {step === 'email' ? (
        <form onSubmit={(event) => void send(event)} className="email-login__form">
          <label htmlFor="login-email" className="email-login__label">
            {C.emailLabel}
          </label>
          <input
            ref={emailRef}
            id="login-email"
            className="email-login__input"
            type="email"
            autoComplete="email"
            inputMode="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
          <p className="email-login__help">{C.emailHelp}</p>
          <button type="submit" className="button" disabled={busy || email.trim() === ''}>
            {busy ? C.sending : C.sendCode}
          </button>
        </form>
      ) : (
        <form onSubmit={(event) => void check(event)} className="email-login__form">
          <label htmlFor="login-code" className="email-login__label">
            {C.codeLabel(LOGIN_CODE_LENGTH)}
          </label>
          <p className="email-login__help" role="status">
            {C.codeSent(email.trim())}
          </p>
          <input
            ref={codeRef}
            id="login-code"
            className="email-login__input email-login__input--code"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={LOGIN_CODE_LENGTH + 2}
            value={code}
            onChange={(event) => setCode(event.target.value)}
          />
          <button type="submit" className="button" disabled={busy || code.trim() === ''}>
            {busy ? C.checking : C.check}
          </button>
          <span className="email-login__links">
            <button
              type="button"
              className="link-button"
              disabled={busy}
              onClick={() => void send()}
            >
              {C.sendAgain}
            </button>
            <button
              type="button"
              className="link-button"
              onClick={() => {
                setStep('email');
                setError(null);
              }}
            >
              {C.otherEmail}
            </button>
          </span>
        </form>
      )}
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
