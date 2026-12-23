import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { KeepsakeRow } from '@/player/KeepsakeRow';
import { useGameStore } from '@/store/gameStore';
import { bookContent } from '@/ui/contentLookup';

const FIRST = '2026-12-24T10:00:00.000Z';
const LATER = '2026-12-25T10:00:00.000Z';
const boss = bookContent().zones.find((z) => z.zone === 1)?.unlock.bossQuest ?? '';

function finish(questId: string, updatedAt = FIRST) {
  useGameStore.setState({
    questId,
    questProgress: [
      { questId, status: 'completed', bestAccuracy: 1, completedAt: FIRST, updatedAt },
    ],
  });
}

afterEach(cleanup);

describe('the keepsake on the summary', () => {
  it('shows after the last quest of a region, the first time', () => {
    finish(boss);
    expect(render(<KeepsakeRow />).container.textContent).toContain('New keepsake: a geranium');
  });
  it('does not show again when the player plays the quest again', () => {
    finish(boss, LATER);
    expect(render(<KeepsakeRow />).container.textContent).toBe('');
  });
  it('does not show after another quest', () => {
    finish('z1.p-llegada');
    expect(render(<KeepsakeRow />).container.textContent).toBe('');
  });
});
