import { describe, expect, it } from 'vitest';
import type { Quest, Step, Word } from '@/content/schema';
import type { WordProgress } from '@/engine/contracts';
import {
  buildEchoQuest,
  ECHO_LINES,
  ECHO_MAX_LINE_WORDS,
  ECHO_WORDS,
  type EchoInput,
  echoLines,
  echoWordIds,
} from '@/learner/echo';
import { ECHO_QUEST_ID, isReviewQuest } from '@/learner/review';
import { createProgress, reviewProgress } from '@/learner/srs';

// Test data only.
const T0 = new Date(2026, 11, 1, 20, 0);
const word = (slug: string): Word => ({
  id: `z1.${slug}`,
  es: `la ${slug}`,
  en: `en-${slug}`,
  partOfSpeech: 'noun',
  zone: 1,
  tags: [],
  core: true,
});
const SLUGS = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const WORDS = new Map<string, Word>(SLUGS.map((s) => [`z1.${s}`, word(s)]));
const met = (id: string): WordProgress => createProgress(id, T0);
const strong = (id: string): WordProgress =>
  reviewProgress(createProgress(id, T0), 'good', new Date(T0.getTime() + 86_400_000));

function line(id: string, es: string, words: string[], speaker = 'tomas'): Step {
  return { kind: 'line', id, speaker, es, en: `en: ${es}`, words };
}
function quest(steps: Step[]): Quest {
  return {
    review: 'not_reviewed',
    id: 'z1.q1-plaza',
    zone: 1,
    title: { es: 'x', en: 'x' },
    place: 'plaza',
    requires: [],
    newWords: [],
    steps,
    passAccuracy: 0.7,
    rewards: [],
  };
}
const LINES = quest([
  line('z1.q1.s1', 'Hola, ¿qué tal?', ['z1.a']),
  line('z1.q1.s2', 'Me llamo {playerName}.', []),
  line('z1.q1.s3', 'Esta frase es muy larga y tiene demasiadas palabras para el eco.', []),
  line('z1.q1.s4', 'La z es nueva.', ['z1.z']),
  line('z1.q1.s5', 'Sin voz.', []),
  line('z1.q1.s6', 'Buenos días.', []),
  line('z1.q1.s7', 'Hola, ¿qué tal?', ['z1.a']),
]);
const noVoice = new Set(['Sin voz.']);

function input(overrides: Partial<EchoInput> = {}): EchoInput {
  return {
    progress: SLUGS.map((s) => met(`z1.${s}`)),
    words: WORDS,
    finished: [LINES],
    hasAudio: (_speaker, text) => !noVoice.has(text),
    title: { es: 'El Pozo', en: 'The Well' },
    seed: 1,
    ...overrides,
  };
}

describe('echoWordIds', () => {
  it('gives at most ECHO_WORDS met words', () => {
    const ids = echoWordIds(input());
    expect(ids).toHaveLength(ECHO_WORDS);
    for (const id of ids) expect(WORDS.has(id)).toBe(true);
  });

  it('prefers weak words to strong ones', () => {
    const progress = [
      ...SLUGS.slice(0, 3).map((s) => met(`z1.${s}`)),
      ...SLUGS.slice(3).map((s) => strong(`z1.${s}`)),
    ];
    const ids = echoWordIds(input({ progress }));
    expect(ids).toEqual(expect.arrayContaining(['z1.a', 'z1.b', 'z1.c']));
  });

  it('leaves out words with no voice file', () => {
    const ids = echoWordIds(input({ hasAudio: (_s, text) => text !== 'la a' }));
    expect(ids).not.toContain('z1.a');
  });

  it('the same seed gives the same words', () => {
    expect(echoWordIds(input())).toEqual(echoWordIds(input()));
  });
});

describe('echoLines', () => {
  it('keeps short lines with met words and a voice file, each text once', () => {
    const texts = echoLines(input()).map((l) => l.es);
    expect(texts.length).toBeLessThanOrEqual(ECHO_LINES);
    expect(new Set(texts).size).toBe(texts.length);
    expect(texts).not.toContain('Me llamo {playerName}.');
    expect(texts).not.toContain('La z es nueva.');
    expect(texts).not.toContain('Sin voz.');
    for (const text of texts)
      expect(text.split(' ').length).toBeLessThanOrEqual(ECHO_MAX_LINE_WORDS);
    expect(texts.sort()).toEqual(['Buenos días.', 'Hola, ¿qué tal?']);
  });

  it('asks for the voice of the speaker of the line', () => {
    const asked: string[] = [];
    echoLines(input({ hasAudio: (speaker) => (asked.push(speaker), true) }));
    expect(asked).toContain('tomas');
  });
});

describe('buildEchoQuest', () => {
  it('is a practice round: never saved, no pass mark, ends with a summary', () => {
    const q = buildEchoQuest(input());
    expect(q?.id).toBe(ECHO_QUEST_ID);
    expect(isReviewQuest(ECHO_QUEST_ID)).toBe(true);
    expect(q?.passAccuracy).toBe(0);
    expect(q?.steps.at(-1)?.kind).toBe('summary');
    expect(q?.title).toEqual({ es: 'El Pozo', en: 'The Well' });
  });

  it('every task is "listen, then type", heard only, with the text as the answer', () => {
    const steps = buildEchoQuest(input())?.steps ?? [];
    const taskSteps = steps.filter((s) => s.kind === 'task');
    expect(taskSteps.length).toBe(ECHO_WORDS + 2);
    for (const s of taskSteps) {
      expect(s.type).toBe('listen_type');
      if (s.type !== 'listen_type') continue;
      expect(s.prompt.audioOnly).toBe(true);
      expect(s.answer[0]).toBe(s.prompt.es);
    }
  });

  it('word echoes change word dates, line echoes do not', () => {
    const steps = (buildEchoQuest(input())?.steps ?? []).filter((s) => s.kind === 'task');
    const lines = steps.filter((s) => s.kind === 'task' && s.words.length === 0);
    expect(lines.length).toBe(2);
    for (const s of lines) if (s.type === 'listen_type') expect(s.prompt.speaker).toBe('tomas');
  });

  it('gives null when there is too little to hear', () => {
    expect(buildEchoQuest(input({ progress: [met('z1.a')], finished: [] }))).toBeNull();
    expect(buildEchoQuest(input({ hasAudio: () => false }))).toBeNull();
  });
});
