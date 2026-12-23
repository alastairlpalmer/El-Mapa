import { useEffect, useState } from 'react';
import { signOut } from '@/services/auth';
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
      {status === 'signedIn' && <LoggedIn />}
      {status === 'local' && <LocalPlay />}
      {status === 'local' && isSupabaseConfigured && <EmailLogin />}
      <ContentStatus />
    </div>
  );
}

function LoggedIn() {
  const user = useAuthStore((s) => s.user);
  return (
    <>
      <p className="muted">Logged in as {user?.email ?? 'unknown'}.</p>
      <button className="button button--quiet" type="button" onClick={() => void signOut()}>
        Log out
      </button>
    </>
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
