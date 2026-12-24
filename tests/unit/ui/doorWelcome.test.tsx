import { cleanup, fireEvent, render, screen } from '@testing-library/react';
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

import { DoorWelcome } from '@/ui/components/DoorWelcome';

afterEach(cleanup);
beforeEach(() => {
  auth.signUpOpen.mockResolvedValue(false);
  auth.openedWithOldLink = false;
});

describe('DoorWelcome', () => {
  it('starts the game without an account, and says where the progress is', () => {
    const onPlay = vi.fn();
    render(<DoorWelcome onPlay={onPlay} ready />);
    const play = screen.getByRole('button', { name: 'Play' });
    expect(play).toHaveFocus();
    expect(screen.queryByLabelText('Your email')).toBeNull();
    expect(screen.getByText(/stays on this device/)).toBeVisible();
    fireEvent.click(play);
    expect(onPlay).toHaveBeenCalledOnce();
  });

  it('offers a new account when the server accepts them', async () => {
    auth.signUpOpen.mockResolvedValue(true);
    render(<DoorWelcome onPlay={vi.fn()} ready />);
    expect(
      await screen.findByRole('button', { name: 'Log in or create an account' }),
    ).toBeVisible();
  });

  it('waits until the save is read', () => {
    render(<DoorWelcome onPlay={vi.fn()} ready={false} />);
    expect(screen.getByRole('button', { name: 'Play' })).toBeDisabled();
  });

  it('opens the login, and goes back', () => {
    render(<DoorWelcome onPlay={vi.fn()} ready />);
    fireEvent.click(screen.getByRole('button', { name: 'I have an account' }));
    expect(screen.getByLabelText('Your email')).toHaveFocus();
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(screen.getByRole('button', { name: 'Play' })).toHaveFocus();
  });

  it('shows the login first after an old email link', () => {
    auth.openedWithOldLink = true;
    render(<DoorWelcome onPlay={vi.fn()} ready />);
    expect(screen.getByRole('alert')).toHaveTextContent('too old');
  });
});
