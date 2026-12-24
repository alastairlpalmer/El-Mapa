import { act, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { sceneController, useSceneStore } from '@/scenes/sceneStore';
import { useSoundWorld } from '@/sound/useSoundWorld';
import { useAuthStore } from '@/store/authStore';
import { useGameStore } from '@/store/gameStore';

function World() {
  useSoundWorld();
  return null;
}

let made = 0;
class NoDevice {
  constructor() {
    made += 1;
    throw new Error('no audio device');
  }
}

beforeEach(() => {
  made = 0;
  useGameStore.setState({ phase: 'loading' });
  useAuthStore.setState({ status: 'loading' });
});
afterEach(() => vi.unstubAllGlobals());

describe('the sound world', () => {
  it('does nothing in a browser with no Web Audio', () => {
    expect(sceneController.ready).toBe(false);
    const view = render(<World />);
    act(() => {
      useGameStore.setState({ phase: 'door' });
      useAuthStore.setState({ status: 'local' });
      useSceneStore.setState({ sceneId: 'plaza.main' });
      document.body.click();
    });
    expect(() => view.unmount()).not.toThrow();
  });

  it('waits until the player is in the game, and survives a device with no sound', () => {
    vi.stubGlobal('AudioContext', NoDevice);
    const view = render(<World />);
    act(() => document.body.click());
    expect(made).toBe(0);
    act(() => {
      useGameStore.setState({ phase: 'door' });
      useAuthStore.setState({ status: 'signedOut' });
      document.body.click();
    });
    expect(made).toBe(0);
    act(() => useAuthStore.setState({ status: 'local' }));
    expect(made).toBeGreaterThan(0);
    view.unmount();
  });
});
