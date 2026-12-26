/**
 * One round of the word workshop. Pure functions: no React, no clock, no saving.
 *
 * 1. `find`: the player sees two pairs and finds what changes.
 * 2. `change`: the player makes Spanish words from English words. Words of older rules come back.
 * 3. `build`: the player says a sentence, and then the same idea with more words.
 *
 * Nothing is lost for an error. After two wrong tries the game shows the answer.
 */
import type { WorkshopRule, WorkshopSentence, WorkshopWord } from '@/content/schema';
import type { Verdict, WorkshopSave } from '@/engine/contracts';
import { seededShuffle } from '@/engine/tasks';

/** Words of rules that the player finished before. */
const OLD_WORDS = 2;
/** Wrong answers before the game shows the right one. */
const TRIES = 2;
const THREE_STARS = 0.9;
const TWO_STARS = 0.6;

export const NO_WORKSHOP: WorkshopSave = { rounds: 0, stars: {} };

export type Result = 'clean' | 'helped' | 'shown';

export type Item =
  | { kind: 'word'; key: string; rule: WorkshopRule; word: WorkshopWord }
  | { kind: 'sentence'; key: string; rule: WorkshopRule; sentence: WorkshopSentence };

export interface Round {
  rule: WorkshopRule;
  phase: 'find' | 'work' | 'end';
  /** The endings to choose from in `find`. */
  endings: string[];
  wrongEndings: string[];
  items: Item[];
  at: number;
  tries: number;
  /** The player asked for a hint for this item. */
  helped: boolean;
  /** The answer of this item is on the screen. */
  done: boolean;
  results: { key: string; result: Result }[];
}

export interface CreateInput {
  rules: readonly WorkshopRule[];
  ruleId: string;
  save: WorkshopSave;
  seed: number;
}

/** A rule is open when every rule before it is finished. */
export function openRules(rules: readonly WorkshopRule[], save: WorkshopSave): WorkshopRule[] {
  const next = rules.findIndex((r) => save.stars[r.id] === undefined);
  return next === -1 ? [...rules] : rules.slice(0, next + 1);
}

export function createRound({ rules, ruleId, save, seed }: CreateInput): Round | null {
  const rule = openRules(rules, save).find((r) => r.id === ruleId);
  if (!rule) return null;
  const word = (owner: WorkshopRule, w: WorkshopWord): Item => ({
    kind: 'word',
    key: w.slug,
    rule: owner,
    word: w,
  });
  const old = rules
    .filter((r) => r.id !== rule.id && save.stars[r.id] !== undefined)
    .flatMap((r) => r.words.map((w) => word(r, w)));
  const [first, ...fresh] = seededShuffle(rule.words, `words:${seed}`).map((w) => word(rule, w));
  const mixed = seededShuffle(
    [...fresh, ...seededShuffle(old, `old:${seed}`).slice(0, OLD_WORDS)],
    `mix:${seed}`,
  );
  return {
    rule,
    phase: 'find',
    endings: seededShuffle([rule.to, ...rule.wrong], `endings:${seed}`),
    wrongEndings: [],
    items: [
      // The new rule comes first. An old word can come at any place after it.
      ...(first ? [first] : []),
      ...mixed,
      ...rule.sentences.map((sentence, i): Item => ({
        kind: 'sentence',
        key: `${rule.id}:${i}`,
        rule,
        sentence,
      })),
    ],
    at: 0,
    tries: 0,
    helped: false,
    done: false,
    results: [],
  };
}

export function currentItem(round: Round): Item | null {
  return round.phase === 'work' ? (round.items[round.at] ?? null) : null;
}

export function acceptedAnswers(item: Item): string[] {
  const { es, also } = item.kind === 'word' ? item.word : item.sentence;
  return [es, ...(also ?? [])];
}

export type RoundAction =
  | { type: 'ending'; ending: string }
  | { type: 'answer'; verdict: Verdict }
  | { type: 'hint' }
  | { type: 'show' }
  | { type: 'continue' };

export function roundReducer(round: Round, action: RoundAction): Round {
  if (round.phase === 'end') return round;
  if (round.phase === 'find') {
    if (action.type === 'ending' && !round.done) {
      if (action.ending === round.rule.to) return { ...round, done: true };
      if (round.wrongEndings.includes(action.ending)) return round;
      return { ...round, wrongEndings: [...round.wrongEndings, action.ending] };
    }
    return action.type === 'continue' && round.done
      ? { ...round, phase: 'work', done: false }
      : round;
  }

  const item = currentItem(round);
  if (!item) return round;
  if (round.done) {
    if (action.type !== 'continue') return round;
    const at = round.at + 1;
    return {
      ...round,
      phase: at < round.items.length ? 'work' : 'end',
      at,
      tries: 0,
      helped: false,
      done: false,
    };
  }
  const finish = (result: Result): Round => ({
    ...round,
    done: true,
    results: [...round.results, { key: item.key, result }],
  });
  switch (action.type) {
    case 'hint':
      return { ...round, helped: true };
    case 'show':
      return finish('shown');
    case 'answer': {
      if (action.verdict === 'correct' || action.verdict === 'correct_with_note')
        return finish(round.helped || round.tries > 0 ? 'helped' : 'clean');
      const tries = round.tries + 1;
      return tries >= TRIES ? finish('shown') : { ...round, tries };
    }
    default:
      return round;
  }
}

/** The part of the answers that were right at the first try, with no hint. */
export function cleanShare(round: Round): number {
  if (round.results.length === 0) return 0;
  return round.results.filter((r) => r.result === 'clean').length / round.results.length;
}

export function starsOf(round: Round): 1 | 2 | 3 {
  const share = cleanShare(round);
  return share >= THREE_STARS ? 3 : share >= TWO_STARS ? 2 : 1;
}

/** The save after a finished round. Stars never go down. */
export function saveAfter(save: WorkshopSave, round: Round): WorkshopSave {
  const best = Math.max(save.stars[round.rule.id] ?? 1, starsOf(round)) as 1 | 2 | 3;
  return { rounds: save.rounds + 1, stars: { ...save.stars, [round.rule.id]: best } };
}

/** The word in two parts, so that the screen can mark the ending of the rule. */
export function splitEnding(text: string, endings: string): [start: string, end: string] {
  const end = endings
    .split(', ')
    .map((e) => e.slice(1))
    .find((e) => text.endsWith(e));
  return end ? [text.slice(0, -end.length), end] : [text, ''];
}
