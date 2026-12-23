import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const auth = vi.hoisted(() => ({
  signInWithPassword: vi.fn(),
}));
vi.mock('@/services/auth', () => auth);

import { EmailLogin } from '@/ui/components/EmailLogin';
import { useAuthStore } from '@/store/authStore';

afterEach(cleanup);

beforeEach(() => {
  vi.resetAllMocks();
  localStorage.clear();
  useAuthStore.setState({ status: 'loading', user: null });
});

function fillIn(email: string, password: string) {
  fireEvent.change(screen.getByLabelText('Your email'), { target: { value: email } });
  fireEvent.change(screen.getByLabelText('Your password'), { target: { value: password } });
}

describe('EmailLogin', () => {
  it('logs in with the email and the password', async () => {
    auth.signInWithPassword.mockResolvedValue({ ok: true });
    render(<EmailLogin />);
    fillIn('ana@example.com', 'secret');
    fireEvent.click(screen.getByRole('button', { name: 'Log in' }));
    await waitFor(() =>
      expect(auth.signInWithPassword).toHaveBeenCalledWith('ana@example.com', 'secret'),
    );
  });

  it('cannot log in until both fields have text', () => {
    render(<EmailLogin />);
    const button = screen.getByRole('button', { name: 'Log in' });
    expect(button).toBeDisabled();
    fireEvent.change(screen.getByLabelText('Your email'), { target: { value: 'ana@example.com' } });
    expect(button).toBeDisabled();
    fireEvent.change(screen.getByLabelText('Your password'), { target: { value: 'secret' } });
    expect(button).toBeEnabled();
  });

  it('shows a clear message when the login fails, and keeps the email', async () => {
    auth.signInWithPassword.mockResolvedValue({
      ok: false,
      message: 'The email or the password is not right.',
    });
    render(<EmailLogin />);
    fillIn('ana@example.com', 'wrong');
    fireEvent.click(screen.getByRole('button', { name: 'Log in' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('not right');
    expect(screen.getByLabelText('Your email')).toHaveValue('ana@example.com');
  });

  it('can show and hide the password', () => {
    render(<EmailLogin />);
    const field = screen.getByLabelText('Your password');
    expect(field).toHaveAttribute('type', 'password');
    fireEvent.click(screen.getByRole('button', { name: 'Show password' }));
    expect(field).toHaveAttribute('type', 'text');
    fireEvent.click(screen.getByRole('button', { name: 'Hide password' }));
    expect(field).toHaveAttribute('type', 'password');
  });

  it('has no sign-up and no "send code" step', () => {
    render(<EmailLogin />);
    expect(screen.queryByText(/sign up|send me a code|code/i)).toBeNull();
  });
});

describe('play on this device only', () => {
  it('is remembered after a reload, and forgotten at login', () => {
    useAuthStore.getState().playLocal();
    useAuthStore.setState({ status: 'loading' }); // a reload
    useAuthStore.getState().setUser(null);
    expect(useAuthStore.getState().status).toBe('local');

    useAuthStore.getState().setUser({ id: 'u1', email: 'ana@example.com' });
    expect(useAuthStore.getState().status).toBe('signedIn');
    useAuthStore.getState().setUser(null); // log out
    expect(useAuthStore.getState().status).toBe('signedOut');
  });
});
