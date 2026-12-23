import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const auth = vi.hoisted(() => ({
  sendLoginCode: vi.fn(),
  verifyLoginCode: vi.fn(),
}));
vi.mock('@/services/auth', () => ({ ...auth, LOGIN_CODE_LENGTH: 6 }));

import { EmailLogin } from '@/ui/components/EmailLogin';
import { useAuthStore } from '@/store/authStore';

afterEach(cleanup);

beforeEach(() => {
  vi.resetAllMocks();
  localStorage.clear();
  useAuthStore.setState({ status: 'loading', user: null });
});

describe('EmailLogin', () => {
  it('asks for the email, then for the code', async () => {
    auth.sendLoginCode.mockResolvedValue({ ok: true });
    auth.verifyLoginCode.mockResolvedValue({ ok: true });
    render(<EmailLogin />);

    fireEvent.change(screen.getByLabelText('Your email'), { target: { value: 'ana@example.com' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send me a code' }));
    const code = await screen.findByLabelText('The 6-digit code');
    expect(auth.sendLoginCode).toHaveBeenCalledWith('ana@example.com');
    expect(screen.getByRole('status')).toHaveTextContent('ana@example.com');

    fireEvent.change(code, { target: { value: '123456' } });
    fireEvent.click(screen.getByRole('button', { name: 'Log in' }));
    await waitFor(() =>
      expect(auth.verifyLoginCode).toHaveBeenCalledWith('ana@example.com', '123456'),
    );
  });

  it('shows the message of a failed step and stays on it', async () => {
    auth.sendLoginCode.mockResolvedValue({ ok: false, message: 'Too many emails.' });
    render(<EmailLogin />);
    fireEvent.change(screen.getByLabelText('Your email'), { target: { value: 'ana@example.com' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send me a code' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Too many emails.');
    expect(screen.getByLabelText('Your email')).toBeInTheDocument();
  });

  it('can go back to change the email', async () => {
    auth.sendLoginCode.mockResolvedValue({ ok: true });
    render(<EmailLogin />);
    fireEvent.change(screen.getByLabelText('Your email'), { target: { value: 'ana@example.com' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send me a code' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Use another email' }));
    expect(screen.getByLabelText('Your email')).toHaveValue('ana@example.com');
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
