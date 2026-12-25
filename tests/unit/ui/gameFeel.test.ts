import { describe, expect, it } from 'vitest';
import type { QuestView } from '@/engine/questRunner';
import { bookContent } from '@/ui/contentLookup';
import { chapterOf } from '@/ui/chapter';
import { goesOnAlone } from '@/ui/quickPace';
import { climbRatio } from '@/ui/sfx';

describe('chapterOf', () => {
  it('counts only the story quests of a region', () => {
    const zone = bookContent().zones[0]!;
    const story = zone.quests.filter(
      (q) => q.kind !== 'side' && q.kind !== 'culture' && q.kind !== 'pack',
    );
    expect(chapterOf(story[0]!.id)).toMatchObject({ kind: 'chapter', number: 1 });
    expect(chapterOf(story.at(-1)!.id)).toMatchObject({
      number: story.length,
      total: story.length,
    });
  });

  it('knows favours and lessons, and gives nothing for a review', () => {
    expect(chapterOf('z1.f1-recado')?.kind).toBe('favour');
    expect(chapterOf('z1.c1-meninas')?.kind).toBe('culture');
    expect(chapterOf('review')).toBeNull();
  });
});

describe('the sound of answers in a row', () => {
  it('climbs, then stays at one octave', () => {
    expect(climbRatio(0)).toBe(1);
    expect(climbRatio(2)).toBe(1);
    expect(climbRatio(3)).toBeGreaterThan(climbRatio(2));
    expect(climbRatio(50)).toBe(2);
  });
});

describe('quick pace', () => {
  const view = {
    kind: 'task',
    canContinue: true,
    response: { mode: 'options' },
    feedback: { kind: 'correct' },
    result: { firstTryCorrect: true, tries: 1 },
    newWords: [],
  };
  const check = (patch: object) => goesOnAlone({ ...view, ...patch } as unknown as QuestView);
  it('goes on only after an easy right choice', () => {
    expect(check({})).toBe(true);
    expect(check({ result: { firstTryCorrect: false, tries: 2 } })).toBe(false);
    expect(check({ response: { mode: 'text' } })).toBe(false);
    expect(check({ feedback: { kind: 'correct_with_note' } })).toBe(false);
    expect(check({ newWords: [{}] })).toBe(false);
    expect(goesOnAlone(null)).toBe(false);
  });
});
