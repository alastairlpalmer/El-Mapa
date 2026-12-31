// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { checkContentFiles, formatJsonPath, parseContentFiles } from '../../src/content/parse';
import type { Quest, Step, TalkTurn, Task } from '../../src/content/schema';
import {
  canPay,
  normalizeText,
  tilesCanFormAnswer,
  validateContent,
} from '../../src/content/validate';
import { PLACE_IDS, RESIDENT_IDS } from '../../src/village/plan';
import {
  QUEST_FILE,
  WORDS_FILE,
  bundle,
  check,
  choiceTask,
  grammar,
  letter,
  quest,
  rules,
  word,
  zoneFile,
} from './fixtures';

/** Replaces the second step of the fixture quest with the given task. */
function questWithTask(task: Record<string, unknown>): Quest {
  const base = quest();
  const first = base.steps[0];
  if (!first) throw new Error('fixture has no steps');
  return {
    ...base,
    steps: [first, { kind: 'task', id: 'z1.q1.s2', words: ['z1.dos'], ...task } as Task],
  };
}

describe('the fixture', () => {
  it('passes every check with no errors and no warnings', () => {
    expect(check()).toEqual([]);
  });
});

describe('word references', () => {
  it('reports a task word that is not in words.json, with file and path', () => {
    const issues = check({
      quests: [quest({ steps: [...quest().steps, choiceTask('z1.q1.s3', ['z1.nueve'])] })],
    });
    expect(issues).toContainEqual({
      severity: 'error',
      file: QUEST_FILE,
      path: 'steps[2].words[0]',
      rule: 'unknown-word',
      message: 'word "z1.nueve" is not in any words.json',
    });
  });

  it('reports unknown words in name_object, match_pairs, introduces, lines and glosses', () => {
    expect(
      rules(
        check({
          quests: [questWithTask({ type: 'name_object', word: 'z1.nueve', objectId: 'hall.mesa' })],
        }),
      ),
    ).toContain('unknown-word');
    expect(
      rules(
        check({
          quests: [
            questWithTask({ type: 'match_pairs', matchWith: 'en', pairs: ['z1.dos', 'z1.nueve'] }),
          ],
        }),
      ),
    ).toContain('unknown-word');
    expect(
      rules(
        check({
          quests: [
            quest({
              steps: [
                ...quest().steps,
                {
                  kind: 'line',
                  id: 'z1.q1.s3',
                  speaker: 'ana',
                  es: 'uno',
                  en: 'one',
                  words: ['z1.nueve'],
                },
              ],
            }),
          ],
        }),
      ),
    ).toContain('unknown-word');
    expect(
      rules(
        check({
          letters: [
            letter({
              glosses: [
                ...letter().glosses.slice(0, 2),
                { text: 'tres', en: 'three', word: 'z1.nueve' },
              ],
            }),
          ],
        }),
      ),
    ).toEqual(['unknown-word']);
  });
});

describe('new words', () => {
  it('every new word must exist', () => {
    const issues = check({ quests: [quest({ newWords: ['z1.uno', 'z1.dos', 'z1.nueve'] })] });
    expect(issues.filter((i) => i.rule === 'unknown-word').map((i) => i.path)).toEqual([
      'newWords[2]',
    ]);
  });

  it('every new word must belong to the quest zone', () => {
    const issues = check({
      words: [
        word('uno', 'uno'),
        word('dos', 'dos'),
        word('tres', 'tres'),
        { ...word('x', 'x'), id: 'z2.cuatro', zone: 2 },
      ],
      quests: [quest({ newWords: ['z1.uno', 'z1.dos', 'z2.cuatro'] })],
    });
    expect(rules(issues)).toContain('new-word-zone');
  });

  it('every new word must be practised by at least one task', () => {
    const base = quest();
    const issues = check({ quests: [quest({ steps: base.steps.slice(0, 1) })] });
    expect(issues).toContainEqual(
      expect.objectContaining({
        rule: 'new-word-not-practised',
        path: 'newWords[1]',
        severity: 'error',
      }),
    );
  });

  it('a line step does not count as practice', () => {
    const base = quest();
    const first = base.steps[0];
    if (!first) throw new Error('no step');
    const issues = check({
      quests: [
        quest({
          steps: [
            first,
            {
              kind: 'line',
              id: 'z1.q1.s2',
              speaker: 'ana',
              es: 'dos',
              en: 'two',
              words: ['z1.dos'],
            },
          ],
        }),
      ],
    });
    expect(rules(issues)).toEqual(['new-word-not-practised']);
  });

  it('a word cannot be a new word of two quests', () => {
    const second = quest({
      id: 'z1.boss-test',
      requires: ['z1.q1-test'],
      newWords: ['z1.uno'],
      steps: [choiceTask('z1.boss.s1', ['z1.uno'], { introduces: ['z1.uno'] })],
    });
    const issues = check({
      quests: [quest(), second],
      questFiles: [QUEST_FILE, 'content/zones/zone1/quests/boss-test.json'],
    });
    expect(rules(issues)).toEqual(['new-word-twice']);
  });
});

describe('maximum of 3 new words per step', () => {
  const four = ['z1.uno', 'z1.dos', 'z1.tres', 'z1.cuatro'];
  const words = [...four.map((id) => word(id.slice(3), id.slice(3)))];

  it('is an error when a step introduces 4 words', () => {
    const issues = check({
      words,
      letters: [],
      quests: [
        quest({ newWords: four, steps: [choiceTask('z1.q1.s1', four, { introduces: four })] }),
      ],
    });
    expect(rules(issues)).toEqual(['max-new-words']);
  });

  it('passes when the same 4 words are spread over two steps', () => {
    const steps = [
      choiceTask('z1.q1.s1', four.slice(0, 3), { introduces: four.slice(0, 3) }),
      choiceTask('z1.q1.s2', four.slice(3), { introduces: four.slice(3) }),
    ];
    expect(check({ words, letters: [], quests: [quest({ newWords: four, steps })] })).toEqual([]);
  });

  it('every new word must be introduced by a step', () => {
    const steps = [choiceTask('z1.q1.s1', ['z1.uno', 'z1.dos'], { introduces: ['z1.uno'] })];
    const issues = check({ quests: [quest({ steps })] });
    expect(rules(issues)).toEqual(['new-word-not-introduced']);
    expect(rules(issues, 'warning')).toEqual(['used-before-introduced']);
  });

  it('a step can only introduce words from newWords', () => {
    const steps = [
      choiceTask('z1.q1.s1', ['z1.uno', 'z1.dos'], { introduces: ['z1.uno', 'z1.dos', 'z1.tres'] }),
    ];
    expect(rules(check({ quests: [quest({ steps })] }))).toEqual(['introduces-not-new']);
  });

  it('warns when a new word is used before its introduction, or introduced twice', () => {
    const early = [
      choiceTask('z1.q1.s1', ['z1.dos'], { introduces: ['z1.uno'] }),
      choiceTask('z1.q1.s2', ['z1.uno'], { introduces: ['z1.dos'] }),
    ];
    expect(rules(check({ quests: [quest({ steps: early })] }), 'warning')).toEqual([
      'used-before-introduced',
    ]);
    const twice = [
      choiceTask('z1.q1.s1', ['z1.uno'], { introduces: ['z1.uno', 'z1.dos'] }),
      choiceTask('z1.q1.s2', ['z1.dos'], { introduces: ['z1.dos'] }),
    ];
    expect(rules(check({ quests: [quest({ steps: twice })] }), 'warning')).toEqual([
      'introduced-twice',
    ]);
  });
});

describe('quest references', () => {
  it('every quest in "requires" must exist', () => {
    const zone = zoneFile();
    const entry = zone.quests[0];
    if (!entry) throw new Error('no entry');
    entry.requires = ['z1.q9-nada'];
    const issues = check({ zone, quests: [quest({ requires: ['z1.q9-nada'] })] });
    expect(
      issues.filter((i) => i.rule === 'unknown-quest').map((i) => `${i.file} ${i.path}`),
    ).toEqual(['content/zones/zone1/zone.json quests[0].requires[0]', `${QUEST_FILE} requires[0]`]);
  });

  it('a planned quest (listed in zone.json, no file) can be required', () => {
    const zone = zoneFile();
    zone.quests.reverse();
    const first = zone.quests[1];
    const boss = zone.quests[0];
    if (!first || !boss) throw new Error('no entry');
    first.requires = ['z1.boss-test'];
    boss.requires = [];
    expect(check({ zone, quests: [quest({ requires: ['z1.boss-test'] })] })).toEqual([]);
  });

  it('a quest cannot require itself, and quests cannot require each other in a circle', () => {
    expect(rules(check({ quests: [quest({ requires: ['z1.q1-test'] })] }))).toContain(
      'unknown-quest',
    );
    const zone = zoneFile();
    const first = zone.quests[0];
    if (!first) throw new Error('no entry');
    first.requires = ['z1.boss-test'];
    expect(rules(check({ zone, quests: [quest({ requires: ['z1.boss-test'] })] }))).toContain(
      'requires-cycle',
    );
  });

  it('"requires" must be the same in zone.json and in the quest file', () => {
    expect(rules(check({ quests: [quest({ requires: ['z1.boss-test'] })] }))).toContain(
      'zone-list-mismatch',
    );
  });

  it('a ready quest needs a file; a quest file must be listed in zone.json', () => {
    expect(rules(check({ quests: [] }))).toEqual(['missing-quest-file']);
    const extra = quest({
      id: 'z1.q2-otro',
      newWords: [],
      steps: [choiceTask('z1.q2.s1', ['z1.uno'])],
    });
    const issues = check({
      quests: [quest(), extra],
      questFiles: [QUEST_FILE, 'content/zones/zone1/quests/q2-otro.json'],
    });
    expect(rules(issues)).toEqual(['unlisted-quest']);
  });

  it('the unlock rule must point at listed quests', () => {
    const zone = zoneFile({
      unlock: {
        zone: 1,
        bossQuest: 'z1.boss-nada',
        minKnownShare: 0.8,
        listeningCheck: 'z1.q8-nada',
      },
    });
    expect(rules(check({ zone }))).toEqual(['unknown-quest', 'unknown-quest']);
    const open = zoneFile({
      unlock: { zone: 1, bossQuest: 'z1.boss-test', minKnownShare: 0.8, listeningCheck: null },
    });
    expect(rules(check({ zone: open }))).toEqual([]);
    expect(rules(check({ zone: open }), 'warning')).toEqual(['open-decision']);
  });

  it('journal pages need a listed quest, known words and unique ids', () => {
    const page = {
      id: 'hola',
      after: 'z1.q1-test',
      en: 'Say hello.',
      starter: 'Hola',
      example: 'Hola.',
      words: ['z1.uno'],
    };
    expect(rules(check({ zone: zoneFile({ journal: [page] }) }))).toEqual([]);
    const bad = zoneFile({
      journal: [page, { ...page, after: 'z1.q9-nada', words: ['z1.nada'] }],
    });
    expect(rules(check({ zone: bad }))).toEqual(['duplicate-id', 'unknown-quest', 'unknown-word']);
  });

  it('letter prompts need a listed quest, a character, known words and unique ids', () => {
    const letter = {
      id: 'carta-ana',
      to: 'ana',
      after: 'z1.q1-test',
      en: 'Write to Ana.',
      starter: 'Hola, Ana:',
      example: 'Hola, Ana.',
      words: ['z1.uno'],
    };
    expect(rules(check({ zone: zoneFile({ letterPrompts: [letter] }) }))).toEqual([]);
    const bad = zoneFile({
      letterPrompts: [letter, { ...letter, to: 'nadie', after: 'z1.q9-nada', words: ['z1.nada'] }],
    });
    expect(rules(check({ zone: bad }))).toEqual([
      'duplicate-id',
      'unknown-quest',
      'unknown-speaker',
      'unknown-word',
    ]);
  });
});

describe('duplicate ids', () => {
  it('reports duplicate word ids', () => {
    const issues = check({
      words: [word('uno', 'uno'), word('dos', 'dos'), word('tres', 'tres'), word('uno', 'uno')],
    });
    expect(issues).toContainEqual(
      expect.objectContaining({ rule: 'duplicate-id', file: WORDS_FILE, path: 'words[3].id' }),
    );
  });

  it('reports duplicate step ids', () => {
    const steps = [
      choiceTask('z1.q1.s1', ['z1.uno'], { introduces: ['z1.uno', 'z1.dos'] }),
      choiceTask('z1.q1.s1', ['z1.dos']),
    ];
    expect(rules(check({ quests: [quest({ steps })] }))).toEqual(['duplicate-id']);
  });

  it('reports duplicate quest, letter, power and tool card ids', () => {
    const twoQuests = check({ quests: [quest(), quest()] });
    expect(rules(twoQuests)).toContain('duplicate-id');
    expect(rules(check({ letters: [letter(), letter()] }))).toContain('duplicate-id');
    const g = grammar();
    expect(rules(check({ grammar: { ...g, powers: [...g.powers, ...g.powers] } }))).toEqual([
      'duplicate-id',
    ]);
    expect(
      rules(check({ grammar: { ...g, toolCards: [...g.toolCards, ...g.toolCards] } })),
    ).toEqual(['duplicate-id']);
  });
});

describe('ids, zones and file names', () => {
  it('step ids must start with the quest prefix', () => {
    const steps = [
      choiceTask('z1.q2.s1', ['z1.uno', 'z1.dos'], { introduces: ['z1.uno', 'z1.dos'] }),
    ];
    expect(rules(check({ quests: [quest({ steps })] }))).toEqual(['step-id-prefix']);
  });

  it('word zone, id prefix and folder must agree', () => {
    const issues = check({
      words: [
        word('uno', 'uno'),
        word('dos', 'dos'),
        word('tres', 'tres'),
        { ...word('x', 'x'), id: 'z2.cuatro' },
      ],
    });
    expect(rules(issues)).toEqual(['zone-mismatch']);
  });

  it('the file name must match the id', () => {
    const issues = check({ questFiles: ['content/zones/zone1/quests/wrong-name.json'] });
    expect(issues).toContainEqual(
      expect.objectContaining({
        rule: 'file-name',
        message: expect.stringContaining('q1-test.json'),
      }),
    );
  });

  it('speakers must be in the zone character list', () => {
    const steps = [
      choiceTask('z1.q1.s1', ['z1.uno', 'z1.dos'], {
        introduces: ['z1.uno', 'z1.dos'],
        prompt: { speaker: 'nadie', es: 'uno', en: 'one' },
      } as never),
    ];
    expect(rules(check({ quests: [quest({ steps })] }))).toEqual(['unknown-speaker']);
  });
});

describe('task rules', () => {
  it('a task with options needs at least one correct option', () => {
    const options = [
      { es: 'uno', correct: false },
      { es: 'dos', correct: false },
    ];
    for (const task of [
      { type: 'dialogue_choice', prompt: { speaker: 'ana', es: 'uno', en: 'one' }, options },
      { type: 'listen_choose', prompt: { speaker: 'ana', es: 'uno', en: 'one' }, options },
      {
        type: 'read_choose',
        prompt: { speaker: 'ana', es: 'uno', en: 'one' },
        question: { en: 'Which?' },
        options,
      },
    ]) {
      const issues = check({ quests: [questWithTask(task)] });
      expect(issues, task.type).toContainEqual(
        expect.objectContaining({
          rule: 'options-correct',
          severity: 'error',
          path: 'steps[1].options',
        }),
      );
    }
  });

  it('warns when every option is correct', () => {
    const options = [
      { es: 'uno', correct: true },
      { es: 'dos', correct: true },
    ];
    const issues = check({
      quests: [
        questWithTask({
          type: 'dialogue_choice',
          prompt: { speaker: 'ana', es: 'uno', en: 'one' },
          options,
        }),
      ],
    });
    expect(rules(issues)).toEqual([]);
    expect(rules(issues, 'warning')).toEqual(['options-correct']);
  });

  it('build_sentence tiles must be able to form the answer for both forms of address', () => {
    const task = (tiles: string[]) =>
      questWithTask({ type: 'build_sentence', tiles, answer: ['Estoy {g:solo|sola}.'], en: 'x' });
    expect(rules(check({ quests: [task(['Estoy', 'solo.', 'sola.'])] }))).not.toContain(
      'tiles-form-answer',
    );
    expect(rules(check({ quests: [task(['Estoy', 'solo.', 'casa'])] }))).toContain(
      'tiles-form-answer',
    );
  });

  it('build_sentence tiles must be able to form every answer', () => {
    const task = (tiles: string[], answer: string[]) =>
      questWithTask({ type: 'build_sentence', tiles, answer, en: 'x' });
    expect(
      check({ quests: [task(['Dos', 'uno', '¿Y', 'tres?'], ['Dos, uno. ¿Y tres?'])] }),
    ).toEqual([]);
    const issues = check({ quests: [task(['dos', 'uno'], ['dos uno', 'dos tres'])] });
    expect(issues).toEqual([
      expect.objectContaining({ rule: 'tiles-form-answer', path: 'steps[1].answer[1]' }),
    ]);
  });

  it('say_repeat answers must include the model line', () => {
    const task = (answer: string[]) =>
      questWithTask({ type: 'say_repeat', say: { es: '¡Dos!', en: 'Two!' }, answer });
    expect(check({ quests: [task(['dos'])] })).toEqual([]);
    expect(rules(check({ quests: [task(['tres'])] }))).toEqual(['answer-model']);
  });

  it('match_pairs with pictures needs words that have an image', () => {
    const task = questWithTask({
      type: 'match_pairs',
      matchWith: 'image',
      pairs: ['z1.dos', 'z1.tres'],
    });
    expect(rules(check({ quests: [task] }))).toEqual(['pair-needs-image', 'pair-needs-image']);
    const withImages = [
      word('uno', 'uno'),
      word('dos', 'dos', { image: 'art/objects/dos.svg' }),
      word('tres', 'tres', { image: 'art/objects/tres.svg' }),
    ];
    expect(check({ quests: [task], words: withImages })).toEqual([]);
  });

  it('pay_coins: the wallet must be able to pay the exact price', () => {
    const task = (wallet: number[]) =>
      questWithTask({
        type: 'pay_coins',
        prompt: { speaker: 'ana', es: 'dos', en: 'two' },
        priceCents: 150,
        wallet,
      });
    expect(check({ quests: [task([100, 50, 20])] })).toEqual([]);
    expect(rules(check({ quests: [task([100, 20, 20])] }))).toEqual(['cannot-pay']);
  });
});

describe('culture lessons', () => {
  const culture = {
    person: 'Test Person',
    rights: 'public_domain' as const,
    sources: ['https://example.org/a'],
  };
  const cultureQuest = (extra: Partial<Quest>) =>
    quest({
      id: 'z1.c1-test',
      steps: [choiceTask('z1.c1.s1', ['z1.uno', 'z1.dos'], { introduces: ['z1.uno', 'z1.dos'] })],
      ...extra,
    });
  const zone = () => {
    const z = zoneFile();
    const first = z.quests[0];
    const boss = z.quests[1];
    if (!first || !boss) throw new Error('no entry');
    first.id = 'z1.c1-test';
    first.kind = 'culture';
    boss.requires = ['z1.c1-test'];
    return z;
  };
  const files = ['content/zones/zone1/quests/c1-test.json'];

  it('passes with a rights value and a source', () => {
    expect(check({ zone: zone(), quests: [cultureQuest({ culture })], questFiles: files })).toEqual(
      [],
    );
  });
  it('a culture lesson without "culture" is an error', () => {
    expect(rules(check({ zone: zone(), quests: [cultureQuest({})], questFiles: files }))).toEqual([
      'culture',
    ]);
  });
  it('a culture lesson without sources is an error', () => {
    expect(
      rules(
        check({
          zone: zone(),
          quests: [cultureQuest({ culture: { ...culture, sources: [] } })],
          questFiles: files,
        }),
      ),
    ).toEqual(['culture']);
  });
  it('a normal quest cannot have "culture"', () => {
    expect(rules(check({ quests: [quest({ culture })] }))).toEqual(['culture']);
  });
});

describe('letters, rewards and grammar', () => {
  it('a letter step and a read_choose task must point at a letter that exists', () => {
    const steps = [
      ...quest().steps,
      { kind: 'letter' as const, id: 'z1.q1.s3', letter: 'z1.letter-nada' },
    ];
    expect(rules(check({ quests: [quest({ steps })] }))).toEqual(['unknown-letter']);
    const task = questWithTask({
      type: 'read_choose',
      letter: 'z1.letter-nada',
      question: { en: 'Which?' },
      options: [
        { en: 'A', correct: true },
        { en: 'B', correct: false },
      ],
    });
    expect(rules(check({ quests: [task] }))).toEqual(['unknown-letter']);
  });

  it('a gloss must appear in the letter; words without a gloss give a warning', () => {
    const extra = letter({ glosses: [...letter().glosses, { text: 'nueve', en: 'nine' }] });
    expect(rules(check({ letters: [extra] }))).toEqual(['gloss-not-in-letter']);
    const missing = check({ letters: [letter({ glosses: letter().glosses.slice(0, 2) })] });
    expect(rules(missing)).toEqual([]);
    expect(missing).toEqual([
      expect.objectContaining({
        rule: 'gloss-missing',
        severity: 'warning',
        message: expect.stringContaining('tres'),
      }),
    ]);
  });

  it('rewards must point at things that exist', () => {
    const rewards: Quest['rewards'] = [
      { kind: 'tool_card', grammarId: 'nada' },
      { kind: 'grammar_power', powerId: 'nada' },
      { kind: 'postcard', postcardId: 'z1.postcard-nada' },
      { kind: 'friend', characterId: 'nadie' },
    ];
    expect(rules(check({ quests: [quest({ rewards })] }))).toEqual([
      'unknown-grammar',
      'unknown-grammar',
      'unknown-postcard',
      'unknown-speaker',
    ]);
    const fine: Quest['rewards'] = [
      { kind: 'tool_card', grammarId: 'gender' },
      { kind: 'grammar_power', powerId: 'la-voz' },
      { kind: 'friend', characterId: 'ana' },
      { kind: 'map_piece', regionId: 'villaluz' },
    ];
    expect(check({ quests: [quest({ rewards: fine })] })).toEqual([]);
  });

  it('a note step and a tool card must point at grammar that exists', () => {
    const steps = [
      ...quest().steps,
      { kind: 'note' as const, id: 'z1.q1.s3', en: 'A note.', toolCard: 'nada' },
    ];
    expect(rules(check({ quests: [quest({ steps })] }))).toEqual(['unknown-grammar']);
    const g = grammar();
    const card = g.toolCards[0];
    if (!card) throw new Error('no card');
    expect(rules(check({ grammar: { ...g, toolCards: [{ ...card, power: 'nada' }] } }))).toEqual([
      'unknown-grammar',
    ]);
  });
});

describe('assets', () => {
  it('a missing asset is a warning, not an error', () => {
    const words = [
      word('uno', 'uno', { image: 'art/objects/uno.svg' }),
      word('dos', 'dos'),
      word('tres', 'tres'),
    ];
    const issues = validateContent(bundle({ words }), { assetExists: () => false });
    expect(issues).toEqual([
      expect.objectContaining({
        severity: 'warning',
        rule: 'missing-asset',
        path: 'words[0].image',
      }),
    ]);
    expect(validateContent(bundle({ words }), { assetExists: () => true })).toEqual([]);
  });
});

describe('helpers', () => {
  it('normalizeText ignores capitals and punctuation, keeps accents and ñ', () => {
    expect(normalizeText('  ¡Hola!  ¿Qué   tal? ')).toBe('hola qué tal');
    expect(normalizeText('Año')).toBe('año');
  });

  it('tilesCanFormAnswer uses each tile once and keeps tiles whole', () => {
    expect(tilesCanFormAnswer(['a', 'b'], 'a b')).toBe(true);
    expect(tilesCanFormAnswer(['a', 'b'], 'a a')).toBe(false);
    expect(tilesCanFormAnswer(['a b', 'c'], 'c a b')).toBe(true);
    expect(tilesCanFormAnswer(['a b', 'c'], 'a c b')).toBe(false);
    expect(tilesCanFormAnswer(['a', 'b', 'x'], 'b a')).toBe(true);
    expect(tilesCanFormAnswer(['a', 'a b', 'c'], 'a b c')).toBe(true);
    expect(tilesCanFormAnswer(['a'], '')).toBe(false);
  });

  it('canPay finds an exact sum of coins', () => {
    expect(canPay([200, 100, 50], 150)).toBe(true);
    expect(canPay([200, 100], 150)).toBe(false);
  });

  it('formatJsonPath writes a readable JSON path', () => {
    expect(formatJsonPath(['steps', 3, 'options', 0, 'es'])).toBe('steps[3].options[0].es');
    expect(formatJsonPath([])).toBe('');
  });
});

describe('parseContentFiles (raw JSON in, bundle and issues out)', () => {
  const raw = () => {
    const b = bundle();
    const zone = b.zones[0];
    if (!zone) throw new Error('no zone');
    return {
      'zones/zone1/zone.json': zone.zone?.data,
      'zones/zone1/words.json': zone.words?.data,
      'zones/zone1/quests/q1-test.json': zone.quests[0]?.data,
      'zones/zone1/letters/test.json': zone.letters[0]?.data,
      'grammar/powers.json': b.grammar?.data,
    } as Record<string, unknown>;
  };

  it('accepts valid files', () => {
    const result = checkContentFiles(raw());
    expect(result.issues).toEqual([]);
    expect(result.ok).toBe(true);
  });

  it('reports a schema error with file, JSON path and message', () => {
    const files = raw();
    const q = structuredClone(files['zones/zone1/quests/q1-test.json']) as {
      steps: { prompt: { es: string } }[];
    };
    const step = q.steps[1];
    if (!step) throw new Error('no step');
    step.prompt.es = 'uno {name}';
    files['zones/zone1/quests/q1-test.json'] = q;
    const result = checkContentFiles(files);
    expect(result.ok).toBe(false);
    expect(result.issues).toContainEqual({
      severity: 'error',
      file: 'content/zones/zone1/quests/q1-test.json',
      path: 'steps[1].prompt.es',
      rule: 'schema',
      message: expect.stringContaining('{name}'),
    });
  });

  it('does not report every word as unknown when words.json itself is broken', () => {
    const files = raw();
    files['zones/zone1/words.json'] = { review: 'not_reviewed', zone: 1, words: 'none' };
    const result = checkContentFiles(files);
    expect(result.issues.map((issue) => issue.rule)).toEqual(['schema']);
  });

  it('reports a zone folder without zone.json or words.json', () => {
    const files = raw();
    delete files['zones/zone1/zone.json'];
    expect(checkContentFiles(files).issues.map((i) => i.rule)).toContain('missing-file');
  });

  it('warns about a file in an unknown place', () => {
    const { issues } = parseContentFiles({ 'misc/notes.json': {} });
    expect(issues).toEqual([
      expect.objectContaining({ severity: 'warning', rule: 'unknown-file' }),
    ]);
  });
});

describe('Spanish instructions', () => {
  const steps = (es?: string) => [
    choiceTask('z1.q1.s1', ['z1.uno'], {
      introduces: ['z1.uno', 'z1.dos'],
      instruction: 'Answer Ana.',
      ...(es === undefined ? {} : { instructionEs: es }),
    } as Partial<Step>),
    choiceTask('z1.q1.s2', ['z1.dos']),
  ];

  it('an English-instruction zone needs no Spanish line', () => {
    expect(rules(check({ quests: [quest({ steps: steps() })] }))).toEqual([]);
  });

  it('a zone with Spanish instructions needs "instructionEs" on every task with an instruction', () => {
    const zone = zoneFile({ instructions: 'es_on_tap' });
    expect(rules(check({ zone, quests: [quest({ steps: steps() })] }))).toEqual([
      'missing-spanish-instruction',
    ]);
    expect(rules(check({ zone, quests: [quest({ steps: steps('Responde a Ana.') })] }))).toEqual(
      [],
    );
  });
});

describe('story/recaps.json', () => {
  const recaps = (id: string, text = 'You came home.') =>
    parseContentFiles({ 'story/recaps.json': { review: 'not_reviewed', recaps: { [id]: text } } });

  it('needs a quest for each recap, but not a recap for each quest', () => {
    const { bundle, issues } = recaps('z1.q9-nobody');
    expect(issues).toEqual([]);
    expect(validateContent(bundle)).toContainEqual(
      expect.objectContaining({ rule: 'unknown-quest', severity: 'error' }),
    );
  });

  it('refuses an id that is not a quest id, and a placeholder', () => {
    expect(recaps('the-plaza').issues[0]?.rule).toBe('schema');
    expect(recaps('z1.q1-plaza', 'Hello {playerName}.').issues[0]?.rule).toBe('schema');
  });
});

describe('village/village.json', () => {
  it('needs a name for each place, and each name must be a word of the game', () => {
    const places = Object.fromEntries(PLACE_IDS.map((id) => [id, 'la casa']));
    const residents = Object.fromEntries(RESIDENT_IDS.map((id) => [id, 'el gato']));
    const village = (data: object) =>
      parseContentFiles({ 'village/village.json': { review: 'not_reviewed', ...data } });
    const { bundle, issues } = village({ places, residents });
    expect(issues).toEqual([]);
    expect(validateContent(bundle).filter((i) => i.rule === 'unknown-word')).toHaveLength(
      PLACE_IDS.length + RESIDENT_IDS.length,
    );
    expect(village({ places: { plaza: 'la plaza' }, residents }).issues[0]?.rule).toBe('schema');
  });
});

describe('story/opening.json', () => {
  const opening = (words: string[]) =>
    parseContentFiles({ 'story/opening.json': { review: 'not_reviewed', words } });

  it('takes three words, and each one must be a word of the game', () => {
    const { bundle, issues } = opening(['hola', 'la casa', 'el sol']);
    expect(issues).toEqual([]);
    expect(validateContent(bundle).filter((i) => i.rule === 'unknown-word')).toHaveLength(3);
    expect(opening(['hola']).issues[0]?.rule).toBe('schema');
  });
});

describe('conversations', () => {
  const talk = (change: (turns: TalkTurn[]) => void) => {
    const turns: TalkTurn[] = [
      {
        id: 'start',
        says: { es: 'Hola.', en: 'Hello.' },
        replies: [
          { es: 'Sí.', en: 'Yes.', to: 'next' },
          { es: 'No.', en: 'No.' },
        ],
      },
      {
        id: 'next',
        says: { es: '¿Sí?', en: 'Yes?' },
        replies: [
          { es: 'Sí.', en: 'Yes.' },
          { es: 'No.', en: 'No.' },
        ],
      },
    ];
    change(turns);
    const base = bundle();
    const { id } = base.zones[0]!.quests[0]!.data;
    const who = base.zones[0]!.zone!.data.characters[0]!.id;
    const says = { es: '¿Cómo?', en: 'Sorry?' };
    const chats = [{ id: 'z1-ana-1', after: id, who, turns }];
    const data = { review: 'not_reviewed' as const, title: says, puzzled: [says], chats };
    return validateContent({ ...base, talk: { file: 'talk.json', data } })
      .filter((issue) => issue.file === 'talk.json')
      .map((issue) => issue.rule);
  };

  it('takes a talk where every way has an end', () => {
    expect(talk(() => {})).toEqual([]);
  });

  it('finds a lost turn, a circle, an unknown turn and a turn with no way on', () => {
    expect(talk((t) => delete t[0]!.replies[0]!.to)).toEqual(['lost-turn']);
    expect(talk((t) => (t[1]!.replies[0]!.to = 'start'))).toEqual(['turn-order']);
    expect(talk((t) => (t[1]!.replies[0]!.to = 'away'))).toEqual(['unknown-turn']);
    expect(talk((t) => t[1]!.replies.forEach((r) => (r.odd = true)))).toEqual(['no-way-on']);
  });

  it('finds two replies that are the same for the answer checker', () => {
    expect(talk((t) => (t[1]!.replies[1]!.es = '¡sí!'))).toEqual(['duplicate-text']);
  });
});
