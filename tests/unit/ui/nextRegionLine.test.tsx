import { cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { useGameStore } from '@/store/gameStore';
import { NextRegionLine } from '@/ui/components/NextRegionLine';
import { bookContent } from '@/ui/contentLookup';

const start = useGameStore.getState();
const text = () => render(<NextRegionLine />).container.textContent;

beforeEach(() => useGameStore.setState({ zone: 1, openZones: [1], progress: {} }));
afterEach(() => {
  cleanup();
  useGameStore.setState(start, true);
});

describe('the line about the next region', () => {
  it('names the region and says how many words open it', () => {
    const next = bookContent().zones.find((z) => z.zone === 2)?.name.es ?? '?';
    expect(text()).toContain(`${next} opens when you know 80% of the words`);
    expect(text()).toContain('You know 0% now.');
  });
  it('is gone when the region is open', () => {
    useGameStore.setState({ openZones: [1, 2] });
    expect(text()).toBe('');
  });
  it('is gone in the last region', () => {
    const last = Math.max(...bookContent().zones.map((z) => z.zone));
    useGameStore.setState({ zone: last });
    expect(text()).toBe('');
  });
});
