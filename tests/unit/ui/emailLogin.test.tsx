import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const auth = vi.hoisted(() => ({
  signInWithPassword: vi.fn(),
  signUp: vi.fn(),
  signUpOpen: vi.fn(),
  sendPasswordReset: vi.fn(),
  PASSWORD_MIN_LENGTH: 8,
  openedWithOldLink: false,
}));
vi.mock('@/services/auth', () => auth);

import { EmailLogin } from '@/ui/components/EmailLogin';
import { useAuthStore } from '@/store/authStore';

afterEach(cleanup);

beforeEach(() => {
  vi.resetAllMocks();
  auth.signUpOpen.mockResolvedValue(false);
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

  it('has no "Create an account" while new accounts are closed', async () => {
    render(<EmailLogin />);
    await waitFor(() => expect(auth.signUpOpen).toHaveBeenCalled());
    await Promise.resolve();
    expect(screen.queryByRole('button', { name: 'Create an account' })).toBeNull();
  });

  it('creates an account after the player agrees, and asks to check the email', async () => {
    auth.signUpOpen.mockResolvedValue(true);
    auth.signUp.mockResolvedValue({ ok: true, confirmEmail: true });
    render(<EmailLogin />);
    fireEvent.click(await screen.findByRole('button', { name: 'Create an account' }));
    fireEvent.change(screen.getByLabelText('Your email'), { target: { value: 'ana@example.com' } });
    fireEvent.change(screen.getByLabelText('Choose a password'), {
      target: { value: 'long password' },
    });
    const create = screen.getByRole('button', { name: 'Create an account' });
    expect(create).toBeDisabled();
    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.click(create);
    expect(await screen.findByText(/We sent a link to ana@example.com/)).toBeVisible();
    expect(auth.signUp).toHaveBeenCalledWith('ana@example.com', 'long password');
  });

  it('sends a link for a forgotten password', async () => {
    auth.sendPasswordReset.mockResolvedValue({ ok: true });
    render(<EmailLogin />);
    fireEvent.click(screen.getByRole('button', { name: 'Forgot your password?' }));
    fireEvent.change(screen.getByLabelText('Your email'), { target: { value: 'ana@example.com' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send the link' }));
    expect(await screen.findByText(/a link is on its way/)).toBeVisible();
  });

  it('links to the privacy page', () => {
    render(<EmailLogin />);
    expect(screen.getByRole('link', { name: 'Privacy' })).toHaveAttribute('href', '/privacy/');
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
