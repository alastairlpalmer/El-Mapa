import { useEffect, useState } from 'react';
import { DeleteAccount } from '@/app/DeleteAccount';
import { signOut } from '@/services/auth';
import { isSupabaseConfigured } from '@/services/supabase';
import { useAuthStore } from '@/store/authStore';
import { EmailLogin } from '@/ui/components/EmailLogin';
import { COPY } from '@/ui/copy';

const C = COPY.settings;

/**
 * The account part of the settings panel: log in with email and a code,
 * or play on this device only.
 */
export function AccountPanel() {
  const status = useAuthStore((s) => s.status);
  const playLocal = useAuthStore((s) => s.playLocal);

  return (
    <div className="account">
      {status === 'loading' && <p role="status">Loading…</p>}
      {status === 'signedOut' && <EmailLogin onPlayLocal={playLocal} />}
      {status === 'signedIn' && <LoggedIn />}
      {status === 'signedIn' && <DeleteAccount />}
      {status === 'local' && <LocalPlay />}
      {status === 'local' && isSupabaseConfigured && <EmailLogin />}
    </div>
  );
}

function LoggedIn() {
  const user = useAuthStore((s) => s.user);
  return (
    <>
      <p className="muted">Logged in as {user?.email ?? 'unknown'}.</p>
      <div className="actions">
        <button className="button button--quiet" type="button" onClick={() => void signOut()}>
          Log out
        </button>
      </div>
    </>
  );
}

function LocalPlay() {
  return <p>{isSupabaseConfigured ? C.localLogIn : C.localOnly}</p>;
}

/** The last line of the settings: the size of the game. It also shows that the content loads. */
export function ContentStatus() {
  const [text, setText] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void import('@/content').then(({ getContent, indexContent }) => {
      if (!active) return;
      const content = getContent();
      const index = indexContent(content);
      setText(content.ok ? C.contentOk(index.words.size, index.quests.size) : C.contentError);
    });
    return () => {
      active = false;
    };
  }, []);

  return (
    <p className="muted settings__about" role="status" data-testid="content-status">
      {COPY.gameTitle}. {text ?? C.contentLoading}
    </p>
  );
}
