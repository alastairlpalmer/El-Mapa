import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import {
  openedWithOldLink,
  PASSWORD_MIN_LENGTH,
  sendPasswordReset,
  signInWithPassword,
  signUp,
  signUpOpen,
} from '@/services/auth';
import { COPY } from '@/ui/copy';
import { PasswordField } from '@/ui/components/PasswordField';

const C = COPY.login;

export const PRIVACY_URL = `${import.meta.env.BASE_URL}privacy/`;

/** `confirm` and `sent`: an email is on its way, there is nothing to fill in. */
type Mode = 'login' | 'create' | 'reset' | 'confirm' | 'sent';

export interface EmailLoginProps {
  /** "Play on this device only". Leave out to hide the link. */
  onPlayLocal?: () => void;
  /** Goes back to the card that opened the login. Leave out to hide the button. */
  onBack?: () => void;
  /** Give the focus to the first field when it shows. */
  autoFocus?: boolean;
}

/**
 * Email and password: log in, create an account, or ask for a new password.
 * "Create an account" shows only when the server accepts new accounts.
 * After the login, the device remembers the player.
 */
export function EmailLogin({ onPlayLocal, onBack, autoFocus }: EmailLoginProps) {
  const id = useId();
  const [mode, setMode] = useState<Mode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [canCreate, setCanCreate] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(openedWithOldLink ? C.oldLink : null);
  const emailRef = useRef<HTMLInputElement>(null);
  const headRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (autoFocus) emailRef.current?.focus();
  }, [autoFocus]);

  useEffect(() => {
    let active = true;
    void signUpOpen().then((open) => {
      if (active) setCanCreate(open);
    });
    return () => {
      active = false;
    };
  }, []);

  function show(next: Mode) {
    setMode(next);
    setError(null);
    setPassword('');
  }
  // A new form: a screen reader and the keyboard start at its title.
  useEffect(() => headRef.current?.focus(), [mode]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    // After a login the auth listener updates the app. Nothing more to do here.
    if (mode === 'login') {
      const result = await signInWithPassword(email, password);
      if (!result.ok) setError(result.message);
    } else if (mode === 'create') {
      const result = await signUp(email, password);
      if (!result.ok) setError(result.message);
      else if (result.confirmEmail) show('confirm');
    } else {
      const result = await sendPasswordReset(email);
      if (result.ok) show('sent');
      else setError(result.message);
    }
    setBusy(false);
  }

  const errorLine = error && (
    <p className="email-login__error" role="alert">
      {error}
    </p>
  );

  if (mode === 'confirm' || mode === 'sent') {
    return (
      <div className="email-login">
        <h2 ref={headRef} tabIndex={-1} className="email-login__title">
          {C.confirmTitle}
        </h2>
        <p>{mode === 'confirm' ? C.confirmHelp(email.trim()) : C.resetSent(email.trim())}</p>
        <button type="button" className="button button--quiet" onClick={() => show('login')}>
          {C.backToLogin}
        </button>
      </div>
    );
  }

  const ready =
    email.trim() !== '' &&
    (mode === 'reset' ||
      (mode === 'login' && password !== '') ||
      (mode === 'create' && password.length >= PASSWORD_MIN_LENGTH && agreed));
  const action = {
    login: [C.logIn, C.checking],
    create: [C.create, C.creating],
    reset: [C.sendLink, C.sending],
  }[mode];

  return (
    <div className="email-login">
      <form onSubmit={(event) => void submit(event)} className="email-login__form">
        {mode !== 'login' && (
          <h2 ref={headRef} tabIndex={-1} className="email-login__title">
            {mode === 'create' ? C.createTitle : C.resetTitle}
          </h2>
        )}
        <label htmlFor={`${id}-email`} className="email-login__label">
          {C.emailLabel}
        </label>
        <input
          ref={emailRef}
          id={`${id}-email`}
          className="email-login__input"
          type="email"
          autoComplete="username"
          inputMode="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
        {mode !== 'reset' && (
          <PasswordField
            key={mode}
            id={`${id}-password`}
            label={mode === 'create' ? C.newPasswordLabel : C.passwordLabel}
            isNew={mode === 'create'}
            value={password}
            onChange={setPassword}
          />
        )}
        {mode === 'create' && (
          <span className="choice">
            <input
              id={`${id}-agree`}
              type="checkbox"
              checked={agreed}
              onChange={(event) => setAgreed(event.target.checked)}
            />
            <label htmlFor={`${id}-agree`}>{C.agree}</label>
          </span>
        )}
        <p className="email-login__help">
          {mode === 'login' ? C.help : mode === 'create' ? C.createHelp : C.resetHelp}
        </p>
        <button type="submit" className="button" disabled={busy || !ready}>
          {busy ? action[1] : action[0]}
        </button>
      </form>
      {errorLine}
      {mode === 'login' ? (
        <>
          {canCreate && (
            <button type="button" className="button button--quiet" onClick={() => show('create')}>
              {C.create}
            </button>
          )}
          <button type="button" className="link-button" onClick={() => show('reset')}>
            {C.forgot}
          </button>
        </>
      ) : (
        <button type="button" className="link-button" onClick={() => show('login')}>
          {mode === 'create' ? C.haveAccount : C.backToLogin}
        </button>
      )}
      <span className="email-login__links">
        {onPlayLocal && (
          <button type="button" className="link-button" onClick={onPlayLocal}>
            {C.playLocal}
          </button>
        )}
        {onBack && mode === 'login' && (
          <button type="button" className="link-button" onClick={onBack}>
            {C.back}
          </button>
        )}
        <a className="link-button email-login__link" href={PRIVACY_URL} target="_blank">
          {C.privacy}
        </a>
      </span>
    </div>
  );
}
