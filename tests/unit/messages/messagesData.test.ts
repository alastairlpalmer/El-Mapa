import { describe, expect, it } from 'vitest';
import type { Message } from '@/content';
import { isComplete, mixedRegion, type Region } from '@/messages/messagesData';

const region = (zone: number, count: number): Region => ({
  zone,
  messages: Array.from({ length: count }, (_, i): Message => ({
    id: `z${zone}-ana-${i}`,
    after: `z${zone}.q1`,
    from: 'ana',
    to: 'luis',
    es: `Hola ${i}.`,
    en: `Hello ${i}.`,
  })),
});
const ids = (r: Region, count: number) => r.messages.slice(0, count).map((m) => m.id);

describe('mixedRegion', () => {
  const [one, two] = [region(1, 10), region(2, 10)];

  it('needs eight known messages from two zones', () => {
    expect(mixedRegion([two, one], ids(one, 10))).toBeNull();
    expect(mixedRegion([two, one], [...ids(one, 5), ...ids(two, 2)])).toBeNull();
    const clean = [...ids(one, 6), ...ids(two, 2)];
    const mix = mixedRegion([two, one], clean)!;
    expect(mix.messages.map((m) => m.id).sort()).toEqual([...clean].sort());
  });

  it('knows when a zone is complete', () => {
    expect(isComplete(one, ids(one, 9))).toBe(false);
    expect(isComplete(one, ids(one, 10))).toBe(true);
  });
});
