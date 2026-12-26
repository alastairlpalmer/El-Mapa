import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useNewVersion, watchForNewVersion } from '@/app/outdated';

function worker(controller: object | null) {
  const update = vi.fn(() => Promise.resolve());
  const container = Object.assign(new EventTarget(), {
    controller,
    getRegistration: () => Promise.resolve({ update }),
  });
  Object.defineProperty(navigator, 'serviceWorker', { value: container, configurable: true });
  return { update, change: () => container.dispatchEvent(new Event('controllerchange')) };
}

beforeEach(() => useNewVersion.setState({ ready: false }));
afterEach(() => {
  Reflect.deleteProperty(navigator, 'serviceWorker');
  vi.useRealTimers();
});

describe('watchForNewVersion', () => {
  it('loads the page again when a new version is ready and the player did nothing yet', () => {
    const { change } = worker({});
    const reload = vi.fn();
    watchForNewVersion(reload);
    change();
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('shows a note, and does not interrupt a player who has started', () => {
    const { change } = worker({});
    const reload = vi.fn();
    watchForNewVersion(reload);
    window.dispatchEvent(new Event('pointerdown'));
    change();
    expect(reload).not.toHaveBeenCalled();
    expect(useNewVersion.getState().ready).toBe(true);
  });

  it('does nothing on the first visit, when there is no older version', () => {
    const { change } = worker(null);
    const reload = vi.fn();
    watchForNewVersion(reload);
    change();
    expect(reload).not.toHaveBeenCalled();
    expect(useNewVersion.getState().ready).toBe(false);
  });

  it('asks for a new version when the player comes back after an hour', async () => {
    vi.useFakeTimers();
    const { update } = worker({});
    watchForNewVersion(vi.fn());
    document.dispatchEvent(new Event('visibilitychange'));
    await vi.advanceTimersByTimeAsync(0);
    expect(update).not.toHaveBeenCalled();
    vi.setSystemTime(Date.now() + 61 * 60_000);
    document.dispatchEvent(new Event('visibilitychange'));
    await vi.advanceTimersByTimeAsync(0);
    expect(update).toHaveBeenCalledTimes(1);
  });
});
