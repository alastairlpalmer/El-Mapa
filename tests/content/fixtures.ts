/**
 * Small in-memory content for the negative tests. The Spanish here is only
 * test data ("uno", "dos"); real game text lives in content/.
 */
import type {
  GrammarFile,
  Letter,
  Quest,
  Step,
  Task,
  Word,
  ZoneFile,
} from '../../src/content/schema';
import type { ContentBundle, ContentIssue } from '../../src/content/validate';
import { validateContent } from '../../src/content/validate';

export const ZONE_FILE = 'content/zones/zone1/zone.json';
export const WORDS_FILE = 'content/zones/zone1/words.json';
export const QUEST_FILE = 'content/zones/zone1/quests/q1-test.json';
export const LETTER_FILE = 'content/zones/zone1/letters/test.json';
export const GRAMMAR_FILE = 'content/grammar/powers.json';

export function word(slug: string, es: string, extra: Partial<Word> = {}): Word {
  return {
    id: `z1.${slug}`,
    es,
    en: slug,
    partOfSpeech: 'other',
    zone: 1,
    tags: [],
    core: true,
    ...extra,
  };
}

export function choiceTask(id: string, words: string[], extra: Partial<Step> = {}): Task {
  return {
    kind: 'task',
    id,
    type: 'dialogue_choice',
    prompt: { speaker: 'ana', es: 'uno', en: 'one' },
    options: [
      { es: 'uno', correct: true },
      { es: 'dos', correct: false },
    ],
    words,
    ...extra,
  } as Task;
}

export function quest(extra: Partial<Quest> = {}): Quest {
  return {
    review: 'not_reviewed',
    id: 'z1.q1-test',
    zone: 1,
    title: { es: 'uno', en: 'One' },
    place: 'plaza',
    requires: [],
    newWords: ['z1.uno', 'z1.dos'],
    steps: [
      choiceTask('z1.q1.s1', ['z1.uno'], { introduces: ['z1.uno', 'z1.dos'] }),
      choiceTask('z1.q1.s2', ['z1.dos']),
    ],
    passAccuracy: 0.7,
    rewards: [],
    ...extra,
  };
}

export function zoneFile(extra: Partial<ZoneFile> = {}): ZoneFile {
  return {
    review: 'not_reviewed',
    id: 'z1',
    zone: 1,
    name: { es: 'uno', en: 'One' },
    cefr: 'A1',
    description: 'Test zone.',
    characters: [{ id: 'ana', name: 'Ana', kind: 'person', role: { en: 'Test speaker.' } }],
    quests: [
      {
        id: 'z1.q1-test',
        kind: 'main',
        title: { es: 'uno', en: 'One' },
        place: 'plaza',
        requires: [],
        status: 'ready',
      },
      {
        id: 'z1.boss-test',
        kind: 'boss',
        title: { es: 'dos', en: 'Two' },
        place: 'plaza',
        requires: ['z1.q1-test'],
        status: 'planned',
      },
    ],
    unlock: {
      zone: 1,
      bossQuest: 'z1.boss-test',
      minKnownShare: 0.8,
      listeningCheck: 'z1.boss-test',
    },
    ...extra,
  };
}

export function letter(extra: Partial<Letter> = {}): Letter {
  return {
    review: 'not_reviewed',
    id: 'z1.letter-test',
    zone: 1,
    from: 'ana',
    title: { en: 'Test letter' },
    lines: [{ es: 'Uno, {g:dos|tres} {playerName}.', en: 'One, two {playerName}.' }],
    glosses: [
      { text: 'uno', en: 'one', word: 'z1.uno' },
      { text: 'dos', en: 'two', word: 'z1.dos' },
      { text: 'tres', en: 'three', word: 'z1.tres' },
    ],
    ...extra,
  };
}

export function grammar(extra: Partial<GrammarFile> = {}): GrammarFile {
  return {
    review: 'not_reviewed',
    powers: [
      {
        id: 'la-voz',
        name: { es: 'uno', en: 'One' },
        grammar: 'Present',
        zone: 1,
        description: 'Test.',
      },
    ],
    toolCards: [
      { id: 'gender', title: { en: 'Gender' }, power: 'la-voz', zone: 1, status: 'planned' },
    ],
    ...extra,
  };
}

export interface BundleParts {
  zone?: ZoneFile;
  words?: Word[];
  quests?: Quest[];
  questFiles?: string[];
  letters?: Letter[];
  grammar?: GrammarFile;
}

/** A small bundle that passes every check. Override parts to break one rule. */
export function bundle(parts: BundleParts = {}): ContentBundle {
  const quests = parts.quests ?? [quest()];
  return {
    zones: [
      {
        dirZone: 1,
        zone: { file: ZONE_FILE, data: parts.zone ?? zoneFile() },
        words: {
          file: WORDS_FILE,
          data: {
            review: 'not_reviewed',
            zone: 1,
            words: parts.words ?? [word('uno', 'uno'), word('dos', 'dos'), word('tres', 'tres')],
          },
        },
        quests: quests.map((data, index) => ({
          file: parts.questFiles?.[index] ?? (index === 0 ? QUEST_FILE : `${QUEST_FILE}.${index}`),
          data,
        })),
        letters: (parts.letters ?? [letter()]).map((data) => ({ file: LETTER_FILE, data })),
        postcards: [],
      },
    ],
    grammar: { file: GRAMMAR_FILE, data: parts.grammar ?? grammar() },
  };
}

export function check(parts: BundleParts = {}): ContentIssue[] {
  return validateContent(bundle(parts));
}

export function rules(issues: ContentIssue[], severity: 'error' | 'warning' = 'error'): string[] {
  return issues.filter((issue) => issue.severity === severity).map((issue) => issue.rule);
}
