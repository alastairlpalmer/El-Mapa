import { useRef, useState, type FormEvent } from 'react';
import { PASSWORD_MIN_LENGTH, setNewPassword } from '@/services/auth';
import { useAuthStore } from '@/store/authStore';
import { PasswordField } from '@/ui/components/PasswordField';
import { COPY } from '@/ui/copy';
import { useModal } from '@/ui/useModal';

const C = COPY.login;

/** Shows when the player comes back from the "new password" email. */
export function NewPassword() {
  return useAuthStore((s) => s.recovery) ? <NewPasswordForm /> : null;
}

function NewPasswordForm() {
  const ref = useRef<HTMLDivElement>(null);
  useModal(ref);
  const setRecovery = useAuthStore((s) => s.setRecovery);
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    const result = await setNewPassword(password);
    setBusy(false);
    if (result.ok) setRecovery(false);
    else setError(result.message);
  }

  return (
    <div ref={ref} className="modal-backdrop modal-backdrop--centre">
      <section
        className="panel email-login"
        role="dialog"
        aria-modal="true"
        aria-labelledby="new-password-title"
      >
        <form className="email-login__form" onSubmit={(event) => void submit(event)}>
          <h2 id="new-password-title" className="email-login__title">
            {C.resetTitle}
          </h2>
          <PasswordField
            id="new-password"
            label={C.newPasswordLabel}
            isNew
            value={password}
            onChange={setPassword}
          />
          <button
            type="submit"
            className="button"
            disabled={busy || password.length < PASSWORD_MIN_LENGTH}
          >
            {busy ? C.saving : C.saveNewPassword}
          </button>
        </form>
        {error && (
          <p className="email-login__error" role="alert">
            {error}
          </p>
        )}
      </section>
    </div>
  );
}
