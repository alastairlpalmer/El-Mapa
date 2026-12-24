import { useEffect, useRef, useState } from 'react';
import { openedWithOldLink, signUpOpen } from '@/services/auth';
import { EmailLogin, PRIVACY_URL } from '@/ui/components/EmailLogin';
import { COPY } from '@/ui/copy';

export interface DoorWelcomeProps {
  /** Play without an account. */
  onPlay: () => void;
  /** False while the save on this device is not read yet. */
  ready: boolean;
}

/**
 * The first card for a player who is not logged in: play now, or log in.
 * A person who opened an old email link sees the login first, with the reason.
 */
export function DoorWelcome({ onPlay, ready }: DoorWelcomeProps) {
  const [login, setLogin] = useState(openedWithOldLink);
  const [canCreate, setCanCreate] = useState(false);
  const playRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!login && ready) playRef.current?.focus();
  }, [login, ready]);

  useEffect(() => {
    let active = true;
    void signUpOpen().then((open) => {
      if (active) setCanCreate(open);
    });
    return () => {
      active = false;
    };
  }, []);

  if (login) {
    return (
      <>
        <p className="door-note__head">{COPY.door.welcome}</p>
        <EmailLogin onBack={() => setLogin(false)} autoFocus />
      </>
    );
  }
  return (
    <>
      <p className="door-note__head">{COPY.door.pitch}</p>
      <p>{COPY.door.pitchMore}</p>
      <button
        ref={playRef}
        type="button"
        className="button door__go"
        disabled={!ready}
        onClick={onPlay}
      >
        {COPY.door.play}
      </button>
      <button
        type="button"
        className="button button--quiet door__go"
        onClick={() => setLogin(true)}
      >
        {canCreate ? COPY.login.logInOrCreate : COPY.login.haveAccount}
      </button>
      <p className="door__local">
        {COPY.settings.localOnly}{' '}
        <a className="link-button" href={PRIVACY_URL} target="_blank">
          {COPY.login.privacy}
        </a>
      </p>
    </>
  );
}
