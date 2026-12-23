import { useState, type FormEvent } from 'react';
import { deleteAccount } from '@/services/auth';
import { useAuthStore } from '@/store/authStore';
import { db, eraseDevice } from '@/store/db';
import { useGameStore } from '@/store/gameStore';
import { PasswordField } from '@/ui/components/PasswordField';
import { COPY } from '@/ui/copy';

const C = COPY.deleteAccount;

/** Settings, Account: deletes the login and all progress. The password is asked first. */
export function DeleteAccount() {
  const user = useAuthStore((s) => s.user);
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!user?.email) return null;
  const { id, email } = user;

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    await useGameStore.getState().flush();
    const result = await deleteAccount(email ?? '', password);
    if (!result.ok) {
      setBusy(false);
      setError(result.message);
      return;
    }
    await eraseDevice(db, id);
    // Start again from the front door, with nothing in memory.
    window.location.reload();
  }

  if (!open) {
    return (
      <button type="button" className="link-button" onClick={() => setOpen(true)}>
        {C.open}
      </button>
    );
  }
  return (
    <form
      className="email-login email-login__form"
      aria-label={C.title}
      onSubmit={(event) => void submit(event)}
    >
      <h4 className="email-login__title">{C.title}</h4>
      <p>{C.help}</p>
      <p>{C.keep}</p>
      <PasswordField
        id="delete-password"
        label={C.password}
        value={password}
        onChange={setPassword}
      />
      {error && (
        <p className="email-login__error" role="alert">
          {error}
        </p>
      )}
      <button type="button" className="button" disabled={busy} onClick={() => setOpen(false)}>
        {C.cancel}
      </button>
      <button type="submit" className="button button--quiet" disabled={busy || password === ''}>
        {busy ? C.deleting : C.confirm}
      </button>
    </form>
  );
}
