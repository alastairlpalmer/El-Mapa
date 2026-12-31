import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PLACE_IDS, type PlaceId } from '@/village/plan';
import type { PlaceState } from '@/village/usePlaces';
import { Village } from '@/village/Village';

const { playSpanish } = vi.hoisted(() => ({ playSpanish: vi.fn(() => Promise.resolve(true)) }));
vi.mock('@/ui/audio', async (original) => ({
  ...(await original<object>()),
  playSpanish,
}));

const places = Object.fromEntries(
  PLACE_IDS.map((id): [PlaceId, PlaceState] => [id, { opens: id, closed: null }]),
) as Record<PlaceId, PlaceState>;
places.post = { opens: 'Messenger', closed: 'Opens after X.' };
places.world = { opens: 'Travel map', closed: null, mark: { short: '2', full: '2 to play' } };

describe('Village', () => {
  const onOpen = vi.fn();
  const onSelf = vi.fn();
  beforeEach(() => {
    vi.clearAllMocks();
    render(
      <Village
        colour={0.5}
        places={places}
        next="garden"
        testIds={{ post: 'open-messages', tower: 'book-stats' }}
        onOpen={onOpen}
        onSelf={onSelf}
      />,
    );
  });

  afterEach(cleanup);

  // jsdom has no animations, so each walk ends at once.
  it('says the name of a place and opens it', () => {
    fireEvent.click(screen.getByTestId('book-stats'));
    expect(playSpanish).toHaveBeenCalledWith({ speak: 'la torre' });
    expect(onOpen).toHaveBeenCalledExactlyOnceWith('tower');
  });

  it('keeps a closed place closed, and says what opens it', () => {
    const post = screen.getByRole('button', { name: /el correo,\s*Messenger\s*\. Closed/ });
    expect(post).toHaveAttribute('aria-disabled', 'true');
    expect(screen.queryByTestId('open-messages')).toBeNull();
    fireEvent.click(post);
    expect(onOpen).not.toHaveBeenCalled();
    expect(screen.getByRole('status')).toHaveTextContent('Opens after X.');
  });

  it('names the next step and what is new for a screen reader', () => {
    expect(screen.getByRole('button', { name: /Your next step:\s*el jardín/ })).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /el mundo,\s*Travel map.*2 to play/ }),
    ).toBeInTheDocument();
  });

  it('greets an animal with its name and its meaning', () => {
    fireEvent.click(screen.getByRole('button', { name: 'el burro' }));
    expect(screen.getByRole('status')).toHaveTextContent(/el burro\s*the donkey/);
    expect(onOpen).not.toHaveBeenCalled();
  });

  it('opens the character when the player taps it', () => {
    fireEvent.click(screen.getByTestId('open-character'));
    expect(onSelf).toHaveBeenCalledOnce();
  });
});
