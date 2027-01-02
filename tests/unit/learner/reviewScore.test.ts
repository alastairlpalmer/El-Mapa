import { describe, expect, it } from 'vitest';
import type { Step } from '@/content/schema';
import {
  addRound,
  answerTimes,
  MAX_ROUNDS,
  pointsOf,
  scoreAnswer,
  scoreRound,
  speedOf,
  type ScoredAnswer,
} from '@/learner/reviewScore';

type Task = Extract<Step, { kind: 'task' }>;
const times = { fastMs: 4000, slowMs: 12_000 };
const AT = '2027-01-02T10:00:00.000Z';
const answer = (right: boolean, speed = 1, ms = 3000): ScoredAnswer => ({ right, speed, ms });

const gap = (es: string): Task => ({
  kind: 'task',
  type: 'fill_gap',
  id: 'x.s1',
  text: '___',
  en: 'the table',
  answer: [es],
  words: [],
});

describe('speed', () => {
  it('is full up to the fast time, then goes down to 0', () => {
    expect(speedOf(1000, times)).toBe(1);
    expect(speedOf(4000, times)).toBe(1);
    expect(speedOf(8000, times)).toBe(0.5);
    expect(speedOf(12_000, times)).toBe(0);
    expect(speedOf(900_000, times)).toBe(0);
  });

  it('a longer answer gets more time', () => {
    expect(answerTimes(gap('la mesa grande')).fastMs).toBeGreaterThan(
      answerTimes(gap('la mesa')).fastMs,
    );
    const build: Task = {
      kind: 'task',
      type: 'build_sentence',
      id: 'x.s2',
      tiles: ['Quiero', 'un', 'café', 'té'],
      answer: ['Quiero un café'],
      en: 'I want a coffee',
      words: [],
    };
    expect(answerTimes(build).fastMs).toBe(2000 + 15 * 40 + 3 * 900);
  });

  it('a choice of replies gets the time to read them', () => {
    const choice: Task = {
      kind: 'task',
      type: 'dialogue_choice',
      id: 'x.s3',
      prompt: { speaker: 'rosa', es: '¿Qué tal?', en: 'How are you?' },
      options: [
        { es: 'Muy bien', en: 'Very well', correct: true },
        { es: 'Es azul', en: 'It is blue', correct: false },
      ],
      words: [],
    };
    expect(answerTimes(choice).fastMs).toBe(2000 + 9 * 70 + 15 * 70);
  });
});

describe('points of one answer', () => {
  const points = (input: { right: boolean; helped: boolean; ms: number }) =>
    pointsOf(scoreAnswer({ ...input, times }));

  it('right and fast is 100, right and slow is 70, wrong is 0', () => {
    expect(points({ right: true, helped: false, ms: 2000 })).toBe(100);
    expect(points({ right: true, helped: false, ms: 60_000 })).toBe(70);
    expect(points({ right: false, helped: false, ms: 2000 })).toBe(0);
  });

  it('an answer with a hint gets no speed points', () => {
    expect(points({ right: true, helped: true, ms: 2000 })).toBe(70);
  });
});

describe('the score of a round', () => {
  it('is 1,000 for a perfect round of any length', () => {
    for (const n of [5, 30]) {
      expect(scoreRound(Array(n).fill(answer(true)), AT)?.score).toBe(1000);
    }
  });

  it('gives the accuracy, the speed of the right answers, and the longest run', () => {
    const round = scoreRound(
      [answer(true), answer(true), answer(false, 0, 500), answer(true, 0.5, 5000), answer(true)],
      AT,
    );
    expect(round).toEqual({
      at: AT,
      accuracy: 0.8,
      speed: 0.875,
      seconds: 3,
      streak: 2,
      answers: 5,
      score: 770,
    });
  });

  it('one long break does not change the seconds', () => {
    const answers = [...Array(6).fill(answer(true)), answer(true, 0, 3_600_000)];
    expect(scoreRound(answers, AT)?.seconds).toBe(3);
  });

  it('a round with every answer wrong is 0, with no time', () => {
    const round = scoreRound(Array(5).fill(answer(false, 0)), AT);
    expect(round).toMatchObject({ score: 0, speed: 0, seconds: null, streak: 0 });
  });

  it('a very short round has no score', () => {
    expect(scoreRound(Array(4).fill(answer(true)), AT)).toBeNull();
  });
});

describe('the saved rounds', () => {
  const round = (score: number) => ({ ...scoreRound(Array(5).fill(answer(true)), AT)!, score });

  it('the first round is no record', () => {
    const { save, result } = addRound(undefined, round(600));
    expect(save.best).toBe(600);
    expect(result).toMatchObject({ previous: null, bestBefore: null, isRecord: false });
  });

  it('only a higher score is a record', () => {
    const { save } = addRound(undefined, round(600));
    expect(addRound(save, round(600)).result.isRecord).toBe(false);
    const next = addRound(save, round(700));
    expect(next.result).toMatchObject({ bestBefore: 600, isRecord: true });
    expect(next.result.previous?.score).toBe(600);
  });

  it('keeps the newest rounds, and the best score of all', () => {
    let save = addRound(undefined, round(990)).save;
    for (let i = 0; i < MAX_ROUNDS + 5; i += 1) save = addRound(save, round(500)).save;
    expect(save.rounds).toHaveLength(MAX_ROUNDS);
    expect(save.best).toBe(990);
  });
});
