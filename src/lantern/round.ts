/**
 * One walk with Rosa's lantern. Pure functions: no React, no clock, no saving.
 *
 * 1. `find`: the player hears a word and looks for the thing in the dark.
 * 2. `name`: the wind blows the lights out. The player says or types each name, in another
 *    order, to light it again. This is the real practice, so it gives most of the lights.
 *
 * Nothing is lost for an error. After two wrong names the game says the answer,
 * and the word comes back one more time at the end.
 */
import type { Word, WordId } from '@/content/schema';
import type { Rating, Verdict, WordProgress } from '@/engine/contracts';
import { seededShuffle } from '@/engine/tasks';
import { WEAK_BELOW_DAYS } from '@/learner/review';

/** Words to find in one walk. */
export const TARGETS = 5;
/** At least this many come from the zone of the place, when the player knows enough of them. */
const LOCAL_TARGETS = 3;
/** Other things in the dark, when the player knows enough words. */
export const DECOYS = 3;
/** With fewer picture words than this there is no game. */
export const MIN_WORDS = 4;
/** Targets come from this many of the words that need practice most. */
const POOL = 9;
/** Wrong names before the game says the answer. */
const NAME_TRIES = 2;

export const LIGHTS = { find: 2, findLater: 1, name: 5, nameHelped: 3, nameAgain: 1 } as const;

export type NamePart = 'ask' | 'shown';

export interface Round {
  phase: 'find' | 'name' | 'end';
  /** All things in the dark, in the order of their places. */
  things: WordId[];
  targets: WordId[];
  /** Words still to do in this phase. The first one is the task now. */
  queue: WordId[];
  /** `name`: `shown` = the answer is on the screen. */
  part: NamePart;
  tries: number;
  helped: boolean;
  /** Finds with no error, one after the other. The light grows with it. */
  streak: number;
  lights: number;
  found: WordId[];
  /** Words that the player named (their light burns to the end). */
  lit: WordId[];
  /** Words that come back at the end, or came back. */
  again: WordId[];
  /** The last wrong thing, for the message. */
  wrong: WordId | null;
  /** The first result of each name: one rating for each word. */
  results: { wordId: WordId; rating: Rating }[];
}

export interface PickInput {
  progress: readonly WordProgress[];
  words: ReadonlyMap<WordId, Word>;
  /** Words whose picture is not a thing: by tag, or one by one. */
  leaveOut: { tags: readonly string[]; words: readonly WordId[] };
  neverTogether: readonly (readonly WordId[])[];
  /** Words that the background of this place already shows. */
  painted?: readonly WordId[];
  /** The zone of the place. Most targets and the other things come from it, when there are enough. */
  zone?: number;
  now: Date;
  seed: number;
}

/** Things with a picture that the player met. Due words first, then the weakest. */
export function lanternWords(
  input: Omit<PickInput, 'seed' | 'neverTogether' | 'painted' | 'zone'>,
): WordProgress[] {
  const now = input.now.getTime();
  const due = (p: WordProgress) => (new Date(p.dueAt).getTime() <= now ? 0 : 1);
  const isThing = (id: WordId) => {
    const word = input.words.get(id);
    return (
      word?.image !== undefined &&
      !input.leaveOut.words.includes(id) &&
      !word.tags.some((tag) => input.leaveOut.tags.includes(tag))
    );
  };
  return input.progress
    .filter((p) => isThing(p.wordId))
    .sort((a, b) => due(a) - due(b) || a.stability - b.stability || (a.wordId < b.wordId ? -1 : 1));
}

/** Starts a walk, or null when the player knows too few words with a picture. */
export function createRound(input: PickInput): Round | null {
  const ranked = lanternWords(input)
    .map((p) => p.wordId)
    .filter((id) => !input.painted?.includes(id));
  const groupsOf = (id: WordId) => input.neverTogether.filter((g) => g.includes(id));
  const images = new Set<string>();
  const things: WordId[] = [];
  const add = (ids: readonly WordId[], max: number) => {
    for (const id of ids) {
      if (things.length >= max) return;
      const image = input.words.get(id)?.image ?? '';
      if (things.includes(id) || images.has(image)) continue;
      if (groupsOf(id).some((g) => g.some((other) => things.includes(other)))) continue;
      images.add(image);
      things.push(id);
    }
  };
  const isLocal = (id: WordId) => input.words.get(id)?.zone === input.zone;
  // Some words of the place first, so that the choice of the place counts.
  const local = ranked.filter(isLocal).slice(0, POOL);
  add(seededShuffle(local, `lantern-local:${input.seed}`), LOCAL_TARGETS);
  add(seededShuffle(ranked.slice(0, POOL), `lantern:${input.seed}`), TARGETS);
  add(ranked, TARGETS);
  const targets = seededShuffle(things, `lantern-order:${input.seed}`);
  const more = seededShuffle(ranked, `lantern-more:${input.seed}`);
  add([...more.filter(isLocal), ...more], TARGETS + DECOYS);
  if (things.length < MIN_WORDS) return null;
  return {
    phase: 'find',
    things: seededShuffle(things, `lantern-places:${input.seed}`),
    targets,
    queue: [...targets],
    part: 'ask',
    tries: 0,
    helped: false,
    streak: 0,
    lights: 0,
    found: [],
    lit: [],
    again: [],
    wrong: null,
    results: [],
  };
}

export function currentWord(round: Round): WordId | null {
  return round.phase === 'end' ? null : (round.queue[0] ?? null);
}

export type RoundAction =
  /** The player touched a thing in the light. */
  | { type: 'touch'; wordId: WordId }
  /** The player asked for help. */
  | { type: 'help' }
  /** The answer checker looked at a name. */
  | { type: 'name'; verdict: Verdict }
  /** After `shown`: the player goes on. */
  | { type: 'continue' };

const fresh = { tries: 0, helped: false, wrong: null, part: 'ask' as const };

function afterName(round: Round): Round {
  const queue = round.queue.slice(1);
  return { ...round, ...fresh, queue, phase: queue.length === 0 ? 'end' : 'name' };
}

export function roundReducer(round: Round, action: RoundAction): Round {
  const word = currentWord(round);
  if (word === null) return round;

  if (round.phase === 'find') {
    if (action.type === 'help') return { ...round, helped: true };
    if (action.type === 'touch') {
      if (round.found.includes(action.wordId)) return round;
      if (action.wordId !== word) {
        return { ...round, tries: round.tries + 1, streak: 0, wrong: action.wordId };
      }
      const clean = round.tries === 0 && !round.helped;
      const queue = round.queue.slice(1);
      const found = [...round.found, word];
      const next = {
        ...round,
        ...fresh,
        queue,
        found,
        streak: clean ? round.streak + 1 : 0,
        lights: round.lights + (clean ? LIGHTS.find : LIGHTS.findLater),
      };
      if (queue.length > 0) return next;
      // Another order: the last word found is not the first word to name.
      return { ...next, phase: 'name', queue: [...found.slice(1, -1), found[0]!, found.at(-1)!] };
    }
    return round;
  }

  const second = round.again.includes(word);
  const result = (rating: Rating) =>
    second ? round.results : [...round.results, { wordId: word, rating }];
  const show = (): Round => ({
    ...round,
    part: 'shown',
    results: result('again'),
    again: second ? round.again : [...round.again, word],
    // The word comes back one time, at the end.
    queue: second ? round.queue : [...round.queue, word],
  });

  if (round.part === 'shown') return action.type === 'continue' ? afterName(round) : round;
  if (action.type === 'help') return show();
  if (action.type !== 'name') return round;
  if (action.verdict === 'correct' || action.verdict === 'correct_with_note') {
    const clean = round.tries === 0;
    const gain = second ? LIGHTS.nameAgain : clean ? LIGHTS.name : LIGHTS.nameHelped;
    return afterName({
      ...round,
      lit: [...round.lit, word],
      lights: round.lights + gain,
      results: result(clean ? 'good' : 'hard'),
    });
  }
  const tries = round.tries + 1;
  return tries >= NAME_TRIES ? show() : { ...round, tries };
}

/** A word that is strong enough for a clue in place of its name. */
export function isStrong(progress: WordProgress | undefined): boolean {
  return progress !== undefined && progress.stability >= WEAK_BELOW_DAYS;
}

/**
 * The rating to save. When the player heard the word some minutes before, a correct name is
 * weaker proof than in a review: a strong word gets "hard" at most. After a clue the name
 * comes from memory, so it keeps its rating.
 */
export function savedRating(
  rating: Rating,
  before: WordProgress | undefined,
  heard = true,
): Rating {
  return heard && rating === 'good' && isStrong(before) ? 'hard' : rating;
}

export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** The space between two boxes. Less than 0 = they overlap. */
export function gap(a: Box, b: Box): number {
  return Math.max(
    Math.max(a.x, b.x) - Math.min(a.x + a.width, b.x + b.width),
    Math.max(a.y, b.y) - Math.min(a.y + a.height, b.y + b.height),
  );
}

/** Space that a thing keeps around it, in CSS pixels. */
export const ROOM = 8;

/**
 * Places `count` square things in the play area: anywhere, but not on a `taken` box
 * and not on each other. When the area is too full, they go where the room is largest.
 */
export function scatter(
  count: number,
  size: number,
  area: { width: number; height: number },
  taken: readonly Box[],
  seed: number,
): Box[] {
  const candidates: Box[] = [];
  const step = size / 3;
  for (let y = ROOM; y + size + ROOM <= area.height; y += step) {
    for (let x = ROOM; x + size + ROOM <= area.width; x += step)
      candidates.push({ x, y, width: size, height: size });
  }
  if (candidates.length === 0) candidates.push({ x: 0, y: 0, width: size, height: size });
  const order = seededShuffle(candidates, `scatter:${seed}`);
  const all = [...taken];
  const out: Box[] = [];
  for (let i = 0; i < count; i += 1) {
    let best = order[0]!;
    let bestRoom = -Infinity;
    for (const box of order) {
      const room = all.reduce((least, other) => Math.min(least, gap(box, other)), Infinity);
      if (room > bestRoom) {
        best = box;
        bestRoom = room;
      }
      if (room >= ROOM) break;
    }
    all.push(best);
    out.push(best);
  }
  return out;
}
