import { afterEach, describe, expect, it } from 'vitest';
import {
  firstStage,
  rememberReducedMotion,
  skipOpeningAfterReload,
  useOpening,
  wantsStill,
} from '@/opening/openingStore';

const LIVE = 'production';

afterEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  useOpening.setState({ stage: 'done', on: true });
});

describe('when the opening film plays', () => {
  it('plays on every load of the page', () => {
    expect(firstStage('', LIVE)).toBe('film');
    expect(firstStage('', LIVE)).toBe('film');
  });

  it('does not play when the player turned it off', () => {
    useOpening.getState().setOn(false);
    expect(firstStage('', LIVE)).toBe('done');
    useOpening.getState().setOn(true);
    expect(firstStage('', LIVE)).toBe('film');
  });

  it('does not play again when the game loads its own page after an update', () => {
    skipOpeningAfterReload();
    expect(firstStage('', LIVE)).toBe('done');
    expect(firstStage('', LIVE)).toBe('film');
  });

  it('starts again when that update came in the middle of the film', () => {
    useOpening.setState({ stage: 'film' });
    skipOpeningAfterReload();
    expect(firstStage('', LIVE)).toBe('film');
  });

  it('stays away from the end-to-end tests that do not ask for it', () => {
    expect(firstStage('?renderer=canvas', 'e2e')).toBe('done');
    expect(firstStage('?opening=on', 'e2e')).toBe('film');
  });

  it('knows the reduced motion setting before the profile is loaded', () => {
    expect(wantsStill()).toBe(false);
    rememberReducedMotion(true);
    expect(wantsStill()).toBe(true);
  });
});
