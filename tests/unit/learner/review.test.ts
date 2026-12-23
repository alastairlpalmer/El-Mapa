import { describe, expect, it } from 'vitest';
import type { Word } from '@/content/schema';
import type { QuestEvent, TaskView } from '@/engine/questRunner';
import { createQuestRun, currentView, questReducer } from '@/engine/questRunner';
import { createProgress, reviewProgress } from '@/learner/srs';
import {
  buildReviewQuest,
  isReviewQuest,
  REVIEW_MAX_WORDS,
  REVIEW_QUEST_ID,
  reviewSize,
} from '@/learner/review';
import type { WordProgress } from '@/engine/contracts';

// Test data only.
const word = (slug: string, image = true): Word => ({
  id: `z1.${slug}`,
  es: `es-${slug}`,
  en: `en-${slug}`,
  partOfSpeech: 'noun',
  zone: 1,
  tags: [],
  core: true,
  ...(image ? { image: `art/objects/${slug}.svg` } : {}),
});
const WORDS = new Map(
  ['a', 'b', 'c', 'd', 'e', 'f'].map((slug, i) => {
    const w = word(slug, i < 4);
    return [w.id, w] as const;
  }),
);

const DAY = 86_400_000;
const T0 = new Date('2026-12-01T10:00:00Z');
function learned(wordId: string): WordProgress {
  return reviewProgress(createProgress(wordId, T0), 'good', T0);
}

describe('daily review', () => {
  it('is empty when nothing is due', () => {
    const progress = [...WORDS.keys()].map(learned);
    expect(buildReviewQuest(progress, WORDS, T0)).toBeNull();
    expect(reviewSize(progress, WORDS, T0)).toBe(0);
  });

  it('holds every due word once, with a picture warm-up first', () => {
    const progress = [...WORDS.keys()].map(learned);
    const later = new Date(T0.getTime() + 60 * DAY);
    const quest = buildReviewQuest(progress, WORDS, later, 3);
    expect(quest?.id).toBe(REVIEW_QUEST_ID);
    expect(isReviewQuest(quest?.id ?? '')).toBe(true);
    const steps = quest?.steps ?? [];
    expect(steps[0]).toMatchObject({ type: 'match_pairs', matchWith: 'image' });
    const tasks = steps.filter((s) => s.kind === 'task' && s.type !== 'match_pairs');
    const practised = tasks.flatMap((t) => (t.kind === 'task' ? t.words : []));
    expect(practised.sort()).toEqual([...WORDS.keys()].sort());
    expect(new Set(tasks.map((t) => (t.kind === 'task' ? t.type : '')))).toEqual(
      new Set(['listen_type', 'fill_gap']),
    );
    expect(steps.at(-1)?.kind).toBe('summary');
    expect(quest).toEqual(buildReviewQuest(progress, WORDS, later, 3));
  });

  it('skips words that the content does not know, and keeps the limit', () => {
    const many = Array.from({ length: 30 }, (_, i) => word(`w${i}`, false));
    const words = new Map(many.map((w) => [w.id, w]));
    const progress = [...many.map((w) => learned(w.id)), learned('z1.gone')];
    const later = new Date(T0.getTime() + 60 * DAY);
    expect(reviewSize(progress, words, later)).toBe(REVIEW_MAX_WORDS);
    const quest = buildReviewQuest(progress, words, later);
    expect(JSON.stringify(quest)).not.toContain('z1.gone');
    expect(quest?.steps[0]).toMatchObject({ type: expect.stringMatching(/listen_type|fill_gap/) });
  });

  it('plays in the quest runner and rates each word', () => {
    const progress = [...WORDS.keys()].map(learned);
    const later = new Date(T0.getTime() + 60 * DAY);
    const quest = buildReviewQuest(progress, WORDS, later, 1);
    if (!quest) throw new Error('quest expected');
    const ctx = {
      quest,
      words: WORDS,
      letters: new Map(),
      checkAnswer: (input: string, accepted: readonly string[]) =>
        accepted.includes(input)
          ? { verdict: 'correct' as const, expected: input }
          : { verdict: 'wrong' as const, expected: accepted[0] ?? '' },
      knownWordIds: new Set(WORDS.keys()),
    };
    let { state } = createQuestRun(ctx, { playerName: 'Ana', addressForm: 'f' });
    const events: QuestEvent[] = [];
    for (let guard = 0; guard < 50 && !state.finished; guard += 1) {
      const view = currentView(state, ctx);
      let r;
      if (view.kind === 'task' && view.phase === 'answer') {
        const task = view as TaskView;
        if (task.response.mode === 'pairs') {
          for (const left of task.response.left) {
            r = questReducer(
              state,
              { type: 'match', wordId: left.wordId, withWordId: left.wordId },
              ctx,
            );
            state = r.state;
            events.push(...r.events);
          }
          continue;
        }
        if (task.response.mode === 'text' && task.response.gap) {
          expect(task.response.meaning).toMatch(/^en-/);
        }
        const step = quest.steps[view.stepIndex];
        const answer = step?.kind === 'task' && 'answer' in step ? (step.answer[0] ?? '') : '';
        r = questReducer(state, { type: 'submit', text: answer }, ctx);
      } else {
        r = questReducer(state, { type: 'continue' }, ctx);
      }
      state = r.state;
      events.push(...r.events);
    }
    expect(state.finished).toBe(true);
    const rated = events.filter((e) => e.type === 'word_reviewed');
    expect(new Set(rated.map((e) => (e.type === 'word_reviewed' ? e.wordId : '')))).toEqual(
      new Set(WORDS.keys()),
    );
    const done = events.find((e) => e.type === 'quest_completed');
    expect(done).toMatchObject({ newWords: [], rewards: [] });
  });
});

describe('words met but not rated', () => {
  it('wait some hours before they join the review', () => {
    const met = [...WORDS.keys()].map((id) => createProgress(id, T0));
    expect(reviewSize(met, WORDS, new Date(T0.getTime() + 60_000))).toBe(0);
    expect(reviewSize(met, WORDS, new Date(T0.getTime() + DAY))).toBe(WORDS.size);
  });
});
