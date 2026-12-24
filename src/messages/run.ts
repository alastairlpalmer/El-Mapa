/**
 * One round of "Los recados". Pure functions: no React, no clock, no saving.
 *
 * 1. `collect`: the player hears one sentence from each person.
 * 2. `deliver`: the player walks to the person who waits, finds the right message (`pick`),
 *    and says it (`say`). A new message has word tiles. A message that the player knows
 *    has none, so it comes from memory.
 *
 * Nothing is lost for an error. After two wrong tries the game shows the sentence.
 */
import type { Message, QuestId } from '@/content/schema';
import type { MessagesSave, Verdict } from '@/engine/contracts';
import { seededShuffle } from '@/engine/tasks';

/** With fewer messages than this there is no game. */
export const MIN_MESSAGES = 2;
/** New messages come from this many of the next ones in the story. */
const POOL = 6;
/** Wrong sentences before the game shows the answer. */
const SAY_TRIES = 2;
/** Tiles that are not in the sentence. */
const EXTRA_TILES = 2;

export const STAMPS = { memory: 5, clean: 3, helped: 2, shown: 1 } as const;
export type Result = keyof typeof STAMPS;

export const NO_STAMPS: MessagesSave = { stamps: 0, runs: 0, clean: [], storiesRead: 0 };

export interface Run {
  phase: 'collect' | 'deliver' | 'end';
  /** In the order of the people who give them. */
  bag: Message[];
  /** The bag in the order of the people who wait. */
  route: Message[];
  /** The place in `bag` (collect) or in `route` (deliver). */
  at: number;
  part: 'pick' | 'say' | 'done';
  tries: number;
  helped: boolean;
  /** The player says it with no tiles. */
  memory: boolean;
  /** Messages that the player picked by mistake for this person. The last one is new. */
  wrongPicks: string[];
  /** Messages that start with no tiles. */
  known: string[];
  results: { id: string; result: Result }[];
}

/** Messages that the player can carry: their quest is complete. */
export function openMessages(
  messages: readonly Message[],
  completed: ReadonlySet<QuestId>,
): Message[] {
  return messages.filter((m) => completed.has(m.after));
}

/** The zone of a message: the first number of its quest id. */
export function zoneOfMessage(message: Message): number {
  return Number(/^z(\d+)/.exec(message.after)?.[1] ?? 1);
}

/** A short first round, then more to remember. */
export function bagSize(runs: number): number {
  if (runs === 0) return 2;
  return runs < 6 ? 3 : 4;
}

export interface CreateInput {
  /** The open messages of one zone, in the order of the story. */
  messages: readonly Message[];
  save: Pick<MessagesSave, 'runs' | 'clean'>;
  seed: number;
}

/**
 * Starts a round, or null when there are too few messages. One place is for a message that
 * the player knows. The others are for new messages. Each person gives one message, so a face is enough
 * to remember it.
 */
export function createRun({ messages, save, seed }: CreateInput): Run | null {
  const size = bagSize(save.runs);
  const isKnown = (m: Message) => save.clean.includes(m.id);
  const fresh = messages.filter((m) => !isKnown(m));
  const next = seededShuffle(fresh.slice(0, POOL), `new:${seed}`);
  // `clean` has the message that the player said longest ago first. Those come back first.
  const oldest = messages
    .filter(isKnown)
    .sort((a, b) => save.clean.indexOf(a.id) - save.clean.indexOf(b.id));
  const soon = Math.max(size, Math.ceil(oldest.length / 2));
  const known = [...seededShuffle(oldest.slice(0, soon), `known:${seed}`), ...oldest.slice(soon)];
  // The known message must leave room for a new one from another person.
  const first = known.find((k) => next.some((n) => n.from !== k.from)) ?? known[0];
  const picked: Message[] = [];
  const add = (from: readonly Message[], max: number) => {
    for (const message of from) {
      if (picked.length >= max) return;
      if (!picked.some((m) => m.from === message.from)) picked.push(message);
    }
  };
  if (first) add([first], 1);
  add(next, size);
  add(fresh, size);
  add(known, size);
  const bag = seededShuffle(picked, `bag:${seed}`);
  if (bag.length < MIN_MESSAGES) return null;
  const route = seededShuffle(bag, `route:${seed}`);
  // The message that the player heard last is not the first to say.
  if (route[0] === bag.at(-1)) route.push(route.shift()!);
  return {
    phase: 'collect',
    bag,
    route,
    at: 0,
    part: 'pick',
    tries: 0,
    helped: false,
    memory: false,
    wrongPicks: [],
    known: bag.filter(isKnown).map((m) => m.id),
    results: [],
  };
}

/** The message that the player collects or delivers now. */
export function currentMessage(run: Run): Message | null {
  if (run.phase === 'end') return null;
  return (run.phase === 'collect' ? run.bag : run.route)[run.at] ?? null;
}

/** Messages that are still in the bag, in the order of the people who gave them. */
export function inBag(run: Run): Message[] {
  if (run.phase === 'collect') return run.bag.slice(0, run.at);
  const gone = new Set(run.results.map((r) => r.id));
  return run.bag.filter((m) => !gone.has(m.id));
}

/** The start with each person. */
const fresh = { tries: 0, helped: false, wrongPicks: [], part: 'pick' as const };

/** Messages that can be for this person: all in the bag, but not their own. */
export function choices(run: Run): Message[] {
  const to = currentMessage(run)?.to;
  return inBag(run).filter((m) => m.from !== to);
}

/** The player is with the next person. With only one possible message there is nothing to pick. */
function arrive(run: Run, at: number): Run {
  const next: Run = { ...run, ...fresh, phase: at < run.route.length ? 'deliver' : 'end', at };
  const [only, ...others] = choices(next);
  if (!only || others.length > 0) return next;
  return { ...next, part: 'say', memory: next.known.includes(only.id) };
}

export function stampsOf(run: Run): number {
  return run.results.reduce((sum, r) => sum + STAMPS[r.result], 0);
}

export type RunAction =
  /** The player heard the message, or read the thanks. */
  | { type: 'continue' }
  /** The player gives this message. */
  | { type: 'pick'; id: string }
  /** The player listens to the message again before saying it. */
  | { type: 'listen' }
  /** The player asks for the tiles. */
  | { type: 'tiles' }
  /** The player asks for the sentence. */
  | { type: 'show' }
  /** The answer checker looked at the sentence. */
  | { type: 'say'; verdict: Verdict };

export function runReducer(run: Run, action: RunAction): Run {
  const message = currentMessage(run);
  if (!message) return run;

  if (run.phase === 'collect') {
    if (action.type !== 'continue') return run;
    const at = run.at + 1;
    return at < run.bag.length ? { ...run, at } : arrive(run, 0);
  }

  const finish = (result: Result): Run => ({
    ...run,
    part: 'done',
    results: [...run.results, { id: message.id, result }],
  });

  if (run.part === 'done') {
    if (action.type !== 'continue') return run;
    return arrive(run, run.at + 1);
  }

  if (run.part === 'pick') {
    if (action.type !== 'pick' || run.wrongPicks.includes(action.id)) return run;
    if (action.id !== message.id)
      return { ...run, helped: true, wrongPicks: [...run.wrongPicks, action.id] };
    return { ...run, part: 'say', memory: run.known.includes(message.id) };
  }

  switch (action.type) {
    case 'listen':
      return { ...run, helped: true };
    case 'tiles':
      return { ...run, memory: false };
    case 'show':
      return finish('shown');
    case 'say': {
      if (action.verdict === 'correct' || action.verdict === 'correct_with_note')
        return finish(run.helped || run.tries > 0 ? 'helped' : run.memory ? 'memory' : 'clean');
      const tries = run.tries + 1;
      return tries >= SAY_TRIES ? finish('shown') : { ...run, tries };
    }
    default:
      return run;
  }
}

/**
 * The save after a finished round. A message that the player said goes to the end of `clean`,
 * so it does not come back soon. A message that the game had to show is new again.
 */
export function saveAfter(save: MessagesSave, run: Run): MessagesSave {
  const now = new Map(run.results.map((r) => [r.id, r.result]));
  const said = run.results.filter(
    ({ id, result }) =>
      result === 'memory' || result === 'clean' || (result === 'helped' && save.clean.includes(id)),
  );
  return {
    ...save,
    stamps: save.stamps + stampsOf(run),
    runs: save.runs + 1,
    clean: [...save.clean.filter((id) => !now.has(id)), ...said.map((r) => r.id)],
  };
}

/** The words of a sentence for the tiles: no punctuation, and no capital that shows the first word. */
export function sentenceWords(es: string, names: readonly string[]): string[] {
  let first = true;
  return es.split(/\s+/).flatMap((raw) => {
    const word = raw.replace(/[¿¡.,!?;:«»"()]/g, '');
    const starts = first || /^[¿¡]/.test(raw);
    first = /[.!?]$/.test(raw);
    if (word === '') return [];
    return [starts && !names.includes(word) ? word.charAt(0).toLowerCase() + word.slice(1) : word];
  });
}

export interface MessageTile {
  id: string;
  text: string;
}

/** The words of the sentence and two words from other messages in the round, mixed. */
export function tilesFor(run: Run, message: Message, names: readonly string[]): MessageTile[] {
  const own = sentenceWords(message.es, names);
  const others = run.bag
    .filter((m) => m.id !== message.id)
    .flatMap((m) => sentenceWords(m.es, names))
    .filter((w) => !own.includes(w));
  const extra = seededShuffle([...new Set(others)], `extra:${message.id}`).slice(0, EXTRA_TILES);
  return seededShuffle([...own, ...extra], `tiles:${message.id}`).map((text, i) => ({
    id: `m${i}`,
    text,
  }));
}

/** How many words at the start are right, for the most similar accepted sentence. */
export function rightStart(answer: string, accepted: readonly string[]): number {
  const said = sentenceWords(answer, []).map((w) => w.toLowerCase());
  return Math.max(
    0,
    ...accepted.map((es) => {
      const words = sentenceWords(es, []).map((w) => w.toLowerCase());
      const wrong = said.findIndex((w, i) => w !== words[i]);
      return wrong === -1 ? said.length : wrong;
    }),
  );
}
