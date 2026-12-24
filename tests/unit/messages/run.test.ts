import { describe, expect, it } from 'vitest';
import type { Message } from '@/content/schema';
import {
  bagSize,
  choices,
  createRun,
  currentMessage,
  inBag,
  NO_STAMPS,
  openMessages,
  rightStart,
  runReducer,
  saveAfter,
  sentenceWords,
  STAMPS,
  stampsOf,
  tilesFor,
  type Run,
  type RunAction,
} from '@/messages/run';

const message = (id: string, from: string, to: string, es: string, after = 'z1.q1'): Message => ({
  id,
  after,
  from,
  to,
  es,
  en: `${id} in English`,
});
const ALL = [
  message('z1-ana-1', 'ana', 'luis', 'La carta es para ti.'),
  message('z1-luis-2', 'luis', 'ana', 'Estoy bien, gracias.'),
  message('z1-ana-3', 'ana', 'eva', 'El pan está en la mesa.'),
  message('z1-eva-4', 'eva', 'ana', '¿Qué hora es? Son las dos.'),
  message('z1-paz-5', 'paz', 'eva', 'Vivo en la plaza.', 'z1.q2'),
];
const start = (runs = 1, clean: string[] = [], seed = 1) =>
  createRun({ messages: ALL, save: { runs, clean }, seed })!;
const play = (run: Run, ...actions: RunAction[]) => actions.reduce(runReducer, run);
const collected = (run: Run) => play(run, ...run.bag.map((): RunAction => ({ type: 'continue' })));
/** The player finds the message, when there is a choice. */
const picked = (run: Run) =>
  run.part === 'pick' ? play(run, { type: 'pick', id: currentMessage(run)!.id }) : run;
const right: RunAction = { type: 'say', verdict: 'correct' };
const wrong: RunAction = { type: 'say', verdict: 'wrong' };

describe('createRun', () => {
  it('starts small and grows', () => {
    expect([0, 1, 5, 6].map(bagSize)).toEqual([2, 3, 3, 4]);
    expect(start(0).bag).toHaveLength(2);
    expect(start(6).bag).toHaveLength(4);
  });

  it('takes one message from each person, for every seed', () => {
    for (let seed = 0; seed < 50; seed += 1) {
      const { bag, route } = start(6, [], seed);
      expect(new Set(bag.map((m) => m.from)).size).toBe(bag.length);
      expect(new Set(route)).toEqual(new Set(bag));
      expect(route[0]).not.toBe(bag.at(-1));
    }
  });

  it('keeps one place for a message that the player knows', () => {
    for (let seed = 0; seed < 20; seed += 1) {
      const run = start(1, ['z1-paz-5'], seed);
      expect(run.known).toEqual(['z1-paz-5']);
      // Also when the same person has new messages.
      expect(start(1, ['z1-ana-1'], seed).known).toEqual(['z1-ana-1']);
    }
  });

  it('brings back the message that the player said longest ago', () => {
    let save = { ...NO_STAMPS, runs: 1, clean: ALL.map((m) => m.id) };
    let before: string[] = [];
    for (let seed = 0; seed < 20; seed += 1) {
      let run = createRun({ messages: ALL, save, seed })!;
      // Four people and three places: one message, at least, is not from the last round.
      expect(run.bag.every((m) => before.includes(m.id))).toBe(false);
      before = run.bag.map((m) => m.id);
      run = collected(run);
      while (run.phase !== 'end') run = play(picked(run), right, { type: 'continue' });
      save = { ...saveAfter(save, run), runs: 1 };
      expect(save.clean.slice(-3).sort()).toEqual([...before].sort());
    }
  });

  it('makes a known message new again when the game had to show it', () => {
    let run = collected(
      start(
        1,
        ALL.map((m) => m.id),
      ),
    );
    const id = currentMessage(run)!.id;
    run = play(picked(run), { type: 'show' }, { type: 'continue' });
    run = play(picked(run), wrong, right, { type: 'continue' });
    const { clean } = saveAfter({ ...NO_STAMPS, clean: ALL.map((m) => m.id) }, run);
    expect(clean).not.toContain(id);
    expect(clean).toHaveLength(ALL.length - 1);
  });

  it('works when the player knows every message, and stops with too few', () => {
    expect(
      start(
        1,
        ALL.map((m) => m.id),
      ).known,
    ).toHaveLength(3);
    expect(createRun({ messages: [ALL[0]!, ALL[2]!], save: NO_STAMPS, seed: 1 })).toBeNull();
  });

  it('opens messages with their quest', () => {
    expect(openMessages(ALL, new Set(['z1.q1']))).toHaveLength(4);
  });
});

describe('runReducer', () => {
  it('collects every message, then delivers', () => {
    const run = start();
    expect(inBag(run)).toEqual([]);
    const next = collected(run);
    expect(next).toMatchObject({ phase: 'deliver', part: 'pick', at: 0 });
    expect(inBag(next)).toEqual(run.bag);
    expect(currentMessage(next)).toBe(run.route[0]);
  });

  it('gives clean stamps for a sentence with tiles and goes on', () => {
    const said = play(picked(collected(start())), right);
    expect(said.part).toBe('done');
    expect(stampsOf(said)).toBe(STAMPS.clean);
    expect(inBag(said)).toHaveLength(2);
    expect(play(said, { type: 'continue' })).toMatchObject({
      at: 1,
      tries: 0,
      phase: 'deliver',
    });
  });

  it('asks who gave the message only when there is a choice', () => {
    for (let seed = 0; seed < 30; seed += 1) {
      let run = collected(start(6, [], seed));
      while (run.phase !== 'end') {
        const options = choices(run);
        expect(options).toContain(currentMessage(run));
        // Nobody waits for their own message.
        expect(options.some((m) => m.from === currentMessage(run)!.to)).toBe(false);
        expect(run.part).toBe(options.length > 1 ? 'pick' : 'say');
        run = play(picked(run), right, { type: 'continue' });
      }
    }
  });

  it('gives more for a message from memory, and less when the player asks for tiles', () => {
    const run = picked(
      collected(
        start(
          1,
          ALL.map((m) => m.id),
        ),
      ),
    );
    expect(run.memory).toBe(true);
    expect(stampsOf(play(run, right))).toBe(STAMPS.memory);
    expect(stampsOf(play(run, { type: 'tiles' }, right))).toBe(STAMPS.clean);
  });

  it('counts help: a wrong person, one more listen, one wrong sentence', () => {
    const run = collected(start());
    const other = run.route[1]!.id;
    const missed = play(run, { type: 'pick', id: other });
    expect(missed).toMatchObject({ part: 'pick', wrongPicks: [other] });
    expect(runReducer(missed, { type: 'pick', id: other })).toBe(missed);
    expect(stampsOf(play(picked(missed), right))).toBe(STAMPS.helped);
    expect(stampsOf(play(picked(run), { type: 'listen' }, right))).toBe(STAMPS.helped);
    expect(stampsOf(play(picked(run), wrong, right))).toBe(STAMPS.helped);
  });

  it('shows the sentence after two wrong tries', () => {
    const run = play(picked(collected(start())), wrong, wrong);
    expect(run.part).toBe('done');
    expect(run.results[0]!.result).toBe('shown');
    expect(runReducer(run, right)).toBe(run);
  });

  it('ends after the last person, and saves only clean messages as known', () => {
    let run = collected(start());
    run = play(picked(run), right, { type: 'continue' });
    run = play(picked(run), { type: 'show' }, { type: 'continue' });
    run = play(picked(run), right, { type: 'continue' });
    expect(run.phase).toBe('end');
    expect(currentMessage(run)).toBeNull();
    const save = saveAfter({ ...NO_STAMPS, stamps: 10, clean: [run.route[0]!.id] }, run);
    expect(save).toEqual({
      stamps: 17,
      runs: 1,
      clean: [run.route[0]!.id, run.route[2]!.id],
      storiesRead: 0,
    });
  });
});

describe('tiles', () => {
  it('removes punctuation and the capitals that show the start', () => {
    expect(sentenceWords('¿Qué hora es? Son las dos.', [])).toEqual(
      'qué hora es son las dos'.split(' '),
    );
    expect(sentenceWords('Santiago está lejos, Rosa.', ['Santiago'])).toEqual(
      'Santiago está lejos Rosa'.split(' '),
    );
  });

  it('has every word of the sentence and two others', () => {
    const run = start();
    const own = sentenceWords(run.bag[0]!.es, []);
    const texts = tilesFor(run, run.bag[0]!, []).map((t) => t.text);
    expect(texts).toHaveLength(own.length + 2);
    expect(texts).toEqual(expect.arrayContaining(own));
  });

  it('counts the words that are right at the start', () => {
    const accepted = ['Quiero pan y queso.', 'Quiero queso y pan.'];
    expect(rightStart('quiero queso pan', accepted)).toBe(2);
    expect(rightStart('el pan', accepted)).toBe(0);
    expect(rightStart('Quiero pan', accepted)).toBe(2);
  });
});
