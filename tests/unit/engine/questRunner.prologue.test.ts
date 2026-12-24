// @vitest-environment node
/**
 * Plays the REAL Prologue (content/zones/zone1/quests/p-llegada.json) from the
 * first step to quest_completed. No Spanish is written here: every answer is
 * read from the content through the engine's helpers.
 */
import { describe, expect, it } from 'vitest';
import { loadContent } from '@/content/load';
import type { Letter, Quest, Task, Word } from '@/content/schema';
import { practisedWords } from '@/content/validate';
import type { CheckAnswer } from '@/engine/contracts';
import type {
  QuestAction,
  QuestContext,
  QuestEvent,
  QuestRunState,
  QuestView,
  TaskView,
} from '@/engine/questRunner';
import { createQuestRun, currentView, questReducer, resumeQuestRun } from '@/engine/questRunner';
import { correctOptionIds, isChoiceTask, isTypedTask, modelAnswer } from '@/engine/tasks';

const content = loadContent({ checkAssets: false });
const zone1 = content.bundle.zones.find((zone) => zone.dirZone === 1);
const prologue = zone1?.quests.find((quest) => quest.data.id === 'z1.p-llegada')?.data as Quest;
const words = new Map<string, Word>((zone1?.words?.data.words ?? []).map((w) => [w.id, w]));
const letters = new Map<string, Letter>((zone1?.letters ?? []).map((l) => [l.data.id, l.data]));

/** Fake checker: the same text (capitals and punctuation ignored) is correct; all other text is wrong. */
const fakeCheck: CheckAnswer = (input, accepted) => {
  const norm = (s: string): string =>
    s
      .toLowerCase()
      .replace(/[¿?¡!.,;:]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  const match = accepted.find((answer) => norm(answer) === norm(input));
  return match === undefined
    ? { verdict: 'wrong', expected: accepted[0] ?? '' }
    : { verdict: 'correct', expected: match };
};

const NOT_AN_ANSWER = 'zzzz';
const PLAYER = 'Alex';

function context(extra: Partial<QuestContext> = {}): QuestContext {
  return { quest: prologue, words, letters, checkAnswer: fakeCheck, ...extra };
}

function taskOf(view: TaskView): Task {
  const step = prologue.steps[view.stepIndex];
  if (step?.kind !== 'task') throw new Error('not a task');
  return step;
}

type Policy = 'all_correct' | 'all_wrong_first';

/** The next action of a player who answers every task correctly, or who makes every mistake first. */
function nextAction(view: QuestView, state: QuestRunState, policy: Policy): QuestAction {
  switch (view.kind) {
    case 'setting':
      return {
        type: 'answer_setting',
        setting: view.setting,
        value: view.setting === 'playerName' ? PLAYER : 'f',
      };
    case 'task': {
      if (view.phase === 'meet') {
        const card = view.newWords.find((c) => !c.met);
        return card ? { type: 'meet_word', wordId: card.wordId } : { type: 'continue' };
      }
      if (view.phase === 'feedback') return { type: 'continue' };
      const task = taskOf(view);
      const mistakes = policy === 'all_wrong_first' && view.pass === 'first';
      if (isChoiceTask(task) && view.response.mode === 'options') {
        const right = correctOptionIds(task);
        const wrong = view.response.options.find(
          (o) => o.state === 'active' && !right.includes(o.id),
        );
        if (mistakes && wrong) return { type: 'choose', optionId: wrong.id };
        return { type: 'choose', optionId: right[0] ?? '' };
      }
      if (isTypedTask(task)) {
        if (mistakes && view.phase === 'answer') return { type: 'submit', text: NOT_AN_ANSWER };
        const values = {
          playerName: state.playerName ?? '',
          addressForm: state.addressForm ?? 'm',
        };
        return { type: 'submit', text: modelAnswer(task, words, values) ?? '' };
      }
      throw new Error(`cannot play ${view.taskType}`);
    }
    case 'finished':
      throw new Error('the quest is finished');
    default:
      return { type: 'continue' };
  }
}

interface Playthrough {
  events: QuestEvent[];
  views: QuestView[];
  state: QuestRunState;
  actions: number;
}

function play(
  policy: Policy,
  ctx: QuestContext,
  options = { seed: 11 },
  stopAt?: (view: QuestView) => boolean,
): Playthrough {
  const first = createQuestRun(ctx, options);
  let state = first.state;
  const events = [...first.events];
  const views: QuestView[] = [];
  let actions = 0;
  for (;;) {
    const view = currentView(state, ctx);
    views.push(view);
    if (view.kind === 'finished' || stopAt?.(view) === true) break;
    actions += 1;
    if (actions > 500) throw new Error('dead end: the quest does not finish');

    const result = questReducer(state, nextAction(view, state, policy), ctx);
    expect(result.ignored, `${view.kind} ${'stepId' in view ? view.stepId : ''}`).toBeUndefined();
    events.push(...result.events);
    // Save and load after every action: the game must look the same.
    state = JSON.parse(JSON.stringify(result.state)) as QuestRunState;
    expect(currentView(state, ctx)).toEqual(currentView(result.state, ctx));
  }
  return { events, views, state, actions };
}

const ofType = <T extends QuestEvent['type']>(
  events: QuestEvent[],
  type: T,
): Extract<QuestEvent, { type: T }>[] =>
  events.filter((e): e is Extract<QuestEvent, { type: T }> => e.type === type);

const tasks = prologue.steps.filter((step): step is Task => step.kind === 'task');

/**
 * New words that get no rating in a clean first pass: their only practice is
 * on the step that introduces them, with the text and the English in view
 * (UX rating table: "first meeting: no rating"). name_object always rates.
 */
const firstMeetingOnly = prologue.newWords.filter(
  (wordId) =>
    !tasks.some(
      (task) =>
        practisedWords(task).includes(wordId) &&
        (task.type === 'name_object' || !(task.introduces ?? []).includes(wordId)),
    ),
);

describe('Prologue with real content: every answer correct', () => {
  const run = play('all_correct', context());

  it('reaches the summary and finishes', () => {
    expect(content.ok).toBe(true);
    expect(run.views.at(-1)).toEqual({ kind: 'finished', questId: prologue.id });
    expect(run.views.at(-2)?.kind).toBe('summary');
    expect(run.events.at(-1)).toEqual({ type: 'quest_finished', questId: prologue.id });
    expect(run.views.filter((v) => v.kind === 'unsupported')).toEqual([]);
  });

  it('introduces each of the 18 new words exactly one time', () => {
    const introduced = ofType(run.events, 'word_introduced').map((e) => e.wordId);
    expect(introduced).toHaveLength(18);
    expect(new Set(introduced).size).toBe(18);
    expect([...introduced].sort()).toEqual([...prologue.newWords].sort());
  });

  it('introduces a word before any rating of it', () => {
    const seen = new Set<string>();
    for (const event of run.events) {
      if (event.type === 'word_introduced') seen.add(event.wordId);
      if (event.type === 'word_reviewed') expect(seen.has(event.wordId), event.wordId).toBe(true);
    }
  });

  it('rates every new word that has a real retrieval, all "good"', () => {
    const reviews = ofType(run.events, 'word_reviewed');
    expect(reviews.every((e) => e.rating === 'good' && e.correct)).toBe(true);
    const rated = new Set(reviews.map((e) => e.wordId));
    const notRated = prologue.newWords.filter((wordId) => !rated.has(wordId));
    // Documented in docs/quest-runner.md: these words only have a first meeting in the Prologue.
    expect([...notRated].sort()).toEqual([...firstMeetingOnly].sort());
    expect(rated.size).toBe(18 - firstMeetingOnly.length);
    expect(rated.size).toBeGreaterThanOrEqual(10);
  });

  it('completes all 16 tasks on the first try', () => {
    const done = ofType(run.events, 'task_completed');
    expect(done.map((e) => e.stepId)).toEqual(tasks.map((task) => task.id));
    expect(
      done.every((e) => e.firstTryCorrect && e.tries === 1 && e.counted && e.pass === 'first'),
    ).toBe(true);
    expect(done.every((e) => e.supportUsed.length === 0)).toBe(true);
  });

  it('sends quest_completed one time: accuracy 1, the rewards, the 18 words', () => {
    const completed = ofType(run.events, 'quest_completed');
    expect(completed).toHaveLength(1);
    expect(completed[0]).toEqual({
      type: 'quest_completed',
      questId: prologue.id,
      accuracy: 1,
      passed: true,
      noMistakes: true,
      rewards: prologue.rewards,
      newWords: ofType(run.events, 'word_introduced').map((e) => e.wordId),
      reviewedWords: [],
      repeatedTasks: 0,
    });
  });

  it('asks for the name and the form of address, and uses them in the letter', () => {
    expect(ofType(run.events, 'setting_changed')).toEqual([
      { type: 'setting_changed', setting: 'playerName', value: PLAYER },
      { type: 'setting_changed', setting: 'addressForm', value: 'f' },
    ]);
    const letterViews = run.views.filter((v) => v.kind === 'letter');
    const letter = letters.get('z1.letter-rosa-01');
    expect(letterViews).toHaveLength(letter?.lines.length ?? 0);
    const firstLine = letterViews[0]?.kind === 'letter' ? letterViews[0].letter.lines[0]?.es : '';
    expect(firstLine).toContain(PLAYER);
    expect(firstLine).not.toContain('{');
  });

  it('shows at most 3 new words on one beat', () => {
    for (const view of run.views) {
      if ('newWords' in view && view.kind !== 'summary') {
        expect(view.newWords.length, view.stepId).toBeLessThanOrEqual(3);
      }
    }
  });

  it('presents the hall objects as one group of 3 cards, then asks for the names', () => {
    const meet = run.views.filter((v): v is TaskView => v.kind === 'task' && v.phase === 'meet');
    const groups = [...new Set(meet.map((v) => v.stepId))].map(
      (stepId) => meet.find((v) => v.stepId === stepId)?.newWords.length,
    );
    expect(groups).toEqual([1, 3, 1]); // the door, then table + chair + lamp, then the key
    const naming = run.views.filter(
      (v): v is TaskView =>
        v.kind === 'task' && v.taskType === 'name_object' && v.phase === 'answer',
    );
    expect(naming).toHaveLength(6);
    for (const view of naming) {
      const word = words.get(view.objects.find((o) => o.status === 'current')?.wordId ?? '');
      expect(word).toBeDefined();
      // The answer is not in the view while the player types.
      expect(JSON.stringify(view)).not.toContain(JSON.stringify(word?.es));
      expect(view.newWords).toEqual([]);
    }
  });

  it('hides the radio text until the answer', () => {
    const radio = run.views.filter(
      (v): v is TaskView => v.kind === 'task' && v.prompt?.speaker === 'radio',
    );
    expect(radio.filter((v) => v.phase === 'answer')).toHaveLength(5);
    for (const view of radio) {
      if (view.phase === 'answer') {
        expect(view.prompt).toMatchObject({ es: null, en: null, textHidden: true });
        expect(view.prompt?.speak).not.toBe('');
        expect(view.english.visible).toBe(false);
        expect(view.newWords).toEqual([]);
        // The 5 vowel buttons keep their order.
        expect(view.response.mode === 'options' && view.response.options.map((o) => o.id)).toEqual([
          'o0',
          'o1',
          'o2',
          'o3',
          'o4',
        ]);
      } else {
        expect(view.prompt?.es).not.toBeNull();
      }
    }
  });

  it('moves the ink path over 9 stops and never back', () => {
    let last = 0;
    for (const view of run.views) {
      if (view.kind === 'finished') continue;
      expect(view.progress.stops).toBe(9);
      expect(view.progress.done).toBeGreaterThanOrEqual(last);
      last = view.progress.done;
    }
    expect(run.views.at(-2)).toMatchObject({ progress: { done: 8, current: 8 } });
  });

  it('follows the scenes of the content and fills the summary text', () => {
    const scenes = [
      ...new Set(run.views.flatMap((v) => (v.kind === 'finished' ? [] : [v.sceneId]))),
    ];
    expect(scenes).toEqual([null, 'casa.outside', 'casa.hall']);
    const summary = run.views.at(-2);
    expect(summary?.kind === 'summary' && summary.newWords).toHaveLength(18);
    expect(summary?.kind === 'summary' && summary.newWords).toHaveLength(18);
    expect(summary?.kind === 'summary' && summary.rewards).toEqual(prologue.rewards);
  });

  it('skips the setting steps when the profile has the values', () => {
    const again = play('all_correct', context(), {
      seed: 2,
      playerName: PLAYER,
      addressForm: 'm',
    } as never);
    expect(again.views.some((v) => v.kind === 'setting')).toBe(false);
    expect(ofType(again.events, 'quest_completed')[0]).toMatchObject({ accuracy: 1 });
  });

  it('a second play with all words known introduces nothing', () => {
    const replay = play('all_correct', context({ knownWordIds: new Set(prologue.newWords) }));
    expect(ofType(replay.events, 'word_introduced')).toEqual([]);
    const done = ofType(replay.events, 'quest_completed')[0];
    expect(done?.newWords).toEqual([]);
    expect([...(done?.reviewedWords ?? [])].sort()).toEqual([...prologue.newWords].sort());
    expect(replay.views.some((v) => v.kind === 'task' && v.phase === 'meet')).toBe(false);
  });
});

describe('Prologue with real content: a mistake on every task', () => {
  const run = play('all_wrong_first', context());
  const firstPass = ofType(run.events, 'task_completed').filter((e) => e.pass === 'first');
  const secondPass = ofType(run.events, 'task_completed').filter((e) => e.pass === 'again');

  it('has no dead end: the quest still completes', () => {
    expect(run.views.at(-1)?.kind).toBe('finished');
    expect(ofType(run.events, 'quest_completed')).toHaveLength(1);
    expect(ofType(run.events, 'quest_completed')[0]).toMatchObject({
      accuracy: 0,
      passed: false,
      rewards: prologue.rewards,
      repeatedTasks: 16,
    });
  });

  it('walks the full ladder on every task: answer shown or one option left, rating "again"', () => {
    expect(firstPass.map((e) => e.stepId)).toEqual(tasks.map((task) => task.id));
    for (const event of firstPass) {
      const task = tasks.find((t) => t.id === event.stepId);
      expect(event.firstTryCorrect, event.stepId).toBe(false);
      expect(event.rating, event.stepId).toBe('again');
      expect(event.supportUsed).toContain('hint1');
      if (task && isTypedTask(task)) {
        expect(event.tries, event.stepId).toBe(4);
        expect(event.supportUsed).toEqual(['hint1', 'hint2', 'answer_shown']);
      } else if (task && isChoiceTask(task)) {
        expect(event.tries, event.stepId).toBe(Math.min(4, task.options.length));
      }
    }
    const copies = run.views.filter((v): v is TaskView => v.kind === 'task' && v.phase === 'copy');
    expect(copies.length).toBeGreaterThanOrEqual(7);
    for (const view of copies) {
      expect(view.hint.level).toBe(3);
      expect(view.hint.answer).not.toBeNull();
      expect(view.feedback).toMatchObject({ kind: 'answer_shown', answer: view.hint.answer });
    }
  });

  it('raises the hint level by one for each wrong typed try', () => {
    const levels = run.views
      .filter(
        (v): v is TaskView => v.kind === 'task' && v.pass === 'first' && v.stepId === 'z1.p.s3',
      )
      .map((v) => `${v.phase}:${v.hint.level}`);
    expect(levels).toEqual(['answer:0', 'answer:1', 'answer:2', 'copy:3', 'feedback:3']);
  });

  it('gives more support after the first mistakes', () => {
    const later = run.views.filter(
      (v): v is TaskView => v.kind === 'task' && v.pass === 'first' && v.stepIndex > 8,
    );
    expect(later.every((v) => v.supportMode === 'more' && v.hint.level >= 1)).toBe(true);
  });

  it('brings every missed task back one time with support, then rates all 18 words', () => {
    expect(secondPass.map((e) => e.stepId)).toEqual(tasks.map((task) => task.id));
    expect(secondPass.every((e) => e.firstTryCorrect && !e.counted)).toBe(true);
    expect(secondPass.every((e) => e.rating === 'hard')).toBe(true); // hint level 1 was in view
    const rated = new Set(ofType(run.events, 'word_reviewed').map((e) => e.wordId));
    expect([...rated].sort()).toEqual([...prologue.newWords].sort());
    const repeats = run.views.filter((v): v is TaskView => v.kind === 'task' && v.pass === 'again');
    expect(repeats.every((v) => v.supportMode === 'more' && v.phase !== 'meet')).toBe(true);
  });

  it('still introduces each word one time and never moves the ink path back', () => {
    const introduced = ofType(run.events, 'word_introduced').map((e) => e.wordId);
    expect([...introduced].sort()).toEqual([...prologue.newWords].sort());
    let last = 0;
    for (const view of run.views) {
      if (view.kind === 'finished') continue;
      expect(view.progress.done).toBeGreaterThanOrEqual(last);
      last = view.progress.done;
    }
  });
});

describe('Prologue with real content: stop and resume', () => {
  it('resumes in the middle and reaches the same end', () => {
    const ctx = context();
    const half = play(
      'all_correct',
      ctx,
      { seed: 11 },
      (view) => view.kind === 'task' && view.stepId === 'z1.p.s6.3',
    );
    expect(ofType(half.events, 'quest_completed')).toEqual([]);

    const resumed = resumeQuestRun(JSON.parse(JSON.stringify(half.state)), ctx);
    expect(resumed.ok).toBe(true);
    if (!resumed.ok) return;
    let state = resumed.state;
    const events = [...half.events];
    for (let i = 0; i < 200; i += 1) {
      const view = currentView(state, ctx);
      if (view.kind === 'finished') break;
      const result = questReducer(state, nextAction(view, state, 'all_correct'), ctx);
      state = result.state;
      events.push(...result.events);
    }
    const full = play('all_correct', ctx, { seed: 11 });
    expect(events).toEqual(full.events);
    expect(state).toEqual(full.state);
  });

  it('shows the same option order after a reload at every step', () => {
    const ctx = context();
    const a = play('all_correct', ctx, { seed: 5 });
    const b = play('all_correct', ctx, { seed: 5 });
    expect(a.views).toEqual(b.views);
  });

  it('refuses a saved run when the quest lost a step', () => {
    const ctx = context();
    const half = play('all_correct', ctx, { seed: 1 }, (view) => view.kind === 'letter');
    const changed: Quest = {
      ...prologue,
      steps: prologue.steps.filter((step) => step.id !== 'z1.p.s8'),
    };
    expect(resumeQuestRun(half.state, { ...ctx, quest: changed })).toEqual({
      ok: false,
      reason: 'content_changed',
    });
    expect(resumeQuestRun(half.state, ctx).ok).toBe(true);
  });
});
