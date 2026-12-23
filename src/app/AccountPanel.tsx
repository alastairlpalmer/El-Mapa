import { useEffect, useId, useState, type FormEvent } from 'react';
import { DeleteAccount } from '@/app/DeleteAccount';
import { signOut } from '@/services/auth';
import { loadProfile, saveProfile } from '@/services/profile';
import { isSupabaseConfigured } from '@/services/supabase';
import { useAuthStore } from '@/store/authStore';
import { EmailLogin } from '@/ui/components/EmailLogin';

/**
 * The account part of the settings panel: log in with email and a code,
 * or play on this device only. It also shows the content check.
 */
export function AccountPanel() {
  const status = useAuthStore((s) => s.status);
  const playLocal = useAuthStore((s) => s.playLocal);

  return (
    <div className="account">
      {status === 'loading' && <p role="status">Loading…</p>}
      {status === 'signedOut' && <EmailLogin onPlayLocal={playLocal} />}
      {status === 'signedIn' && <ProfileForm />}
      {status === 'signedIn' && <DeleteAccount />}
      {status === 'local' && <LocalPlay />}
      {status === 'local' && isSupabaseConfigured && <EmailLogin />}
      <ContentStatus />
    </div>
  );
}

type SaveState =
  { kind: 'idle' } | { kind: 'saving' } | { kind: 'saved' } | { kind: 'error'; message: string };

function ProfileForm() {
  const user = useAuthStore((s) => s.user);
  const nameId = useId();
  const [playerName, setPlayerName] = useState('');
  const [addressForm, setAddressForm] = useState<'m' | 'f'>('f');
  const [save, setSave] = useState<SaveState>({ kind: 'idle' });

  useEffect(() => {
    let active = true;
    void loadProfile().then((result) => {
      if (!active || !result.ok || !result.profile) return;
      setPlayerName(result.profile.playerName ?? '');
      if (result.profile.addressForm) setAddressForm(result.profile.addressForm);
    });
    return () => {
      active = false;
    };
  }, [user?.id]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setSave({ kind: 'saving' });
    const result = await saveProfile({ playerName: playerName.trim(), addressForm });
    setSave(result.ok ? { kind: 'saved' } : { kind: 'error', message: result.message });
  }

  return (
    <form onSubmit={(event) => void submit(event)}>
      <p className="muted">Logged in as {user?.email ?? 'unknown'}.</p>
      <div className="field">
        <label htmlFor={nameId}>Your name</label>
        <input
          id={nameId}
          type="text"
          autoComplete="given-name"
          required
          maxLength={40}
          value={playerName}
          onChange={(event) => setPlayerName(event.target.value)}
        />
      </div>
      <fieldset className="field">
        <legend>How should characters talk to you?</legend>
        <label className="choice">
          <input
            type="radio"
            name="addressForm"
            checked={addressForm === 'f'}
            onChange={() => setAddressForm('f')}
          />
          Feminine forms
        </label>
        <label className="choice">
          <input
            type="radio"
            name="addressForm"
            checked={addressForm === 'm'}
            onChange={() => setAddressForm('m')}
          />
          Masculine forms
        </label>
      </fieldset>
      {save.kind === 'saved' && (
        <div className="notice notice--ok" role="status">
          <span aria-hidden="true">✓</span>
          <span>Saved to Supabase.</span>
        </div>
      )}
      {save.kind === 'error' && (
        <div className="notice notice--warn" role="alert">
          <span aria-hidden="true">!</span>
          <span>Not saved. {save.message}</span>
        </div>
      )}
      <div className="actions">
        <button className="button" type="submit" disabled={save.kind === 'saving'}>
          {save.kind === 'saving' ? 'Saving…' : 'Save'}
        </button>
        <button className="button button--quiet" type="button" onClick={() => void signOut()}>
          Log out
        </button>
      </div>
    </form>
  );
}

function LocalPlay() {
  return (
    <>
      {!isSupabaseConfigured && (
        <div className="notice notice--warn" role="status">
          <span aria-hidden="true">!</span>
          <span>Supabase is not set up. See docs/supabase-setup.md.</span>
        </div>
      )}
      <p>You play on this device only. Progress does not sync.</p>
    </>
  );
}

/** Shows that the content files load and pass their checks in the browser. */
function ContentStatus() {
  const [text, setText] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void import('@/content').then(({ getContent, indexContent }) => {
      if (!active) return;
      const content = getContent();
      const index = indexContent(content);
      setText(
        content.ok
          ? `Content check: OK. ${index.words.size} words, ${index.quests.size} ${index.quests.size === 1 ? 'quest' : 'quests'}.`
          : 'Content check: errors. Run "npm run content:check".',
      );
    });
    return () => {
      active = false;
    };
  }, []);

  return (
    <p className="muted" role="status" data-testid="content-status">
      {text ?? 'Content check: loading…'}
    </p>
  );
}
