import { describe, expect, it } from 'vitest';
import type { PackFile, PacksText } from '@/content/schema';
import { QuestSchema, StepSchema } from '@/content/schema';
import { expandPack, findGap, GROUP, packIssues, withoutArticle } from '@/content/packs';
import { loadContent } from '../../../src/content/load';

// Test data only.
const TEXT: PacksText = {
  review: 'not_reviewed',
  instructions: {
    meaning: { en: 'What does it mean?', es: '¿Qué significa?' },
    gap: { en: 'Fill the gap:', es: 'Escribe la palabra.' },
    recall: { en: 'Write it:', es: 'Escríbelo.' },
    build: { en: 'Build:', es: 'Ordena.' },
    say: { en: 'Say it.', es: 'Dilo.' },
  },
  intro: 'A new page.',
  summary: 'Page done.',
};
const word = (slug: string, es: string, example: string, gap?: string) => ({
  slug,
  es,
  en: `en ${slug}`,
  gender: 'm' as const,
  partOfSpeech: 'noun' as const,
  example: { es: example, en: `en: ${example}` },
  ...(gap ? { gap } : {}),
});
const PACK: PackFile = {
  review: 'not_reviewed',
  id: 'z1.v1-test',
  title: { es: 'Prueba', en: 'Test' },
  place: 'casa',
  speaker: 'carmen',
  after: 'z1.q2-panaderia',
  words: [
    word('el-a', 'el pan', 'Quiero pan.'),
    word('el-b', 'el vaso', 'El vaso está aquí.'),
    word('el-c', 'el plato', 'Un plato, por favor.'),
    word('el-d', 'el té', 'Tomo té.'),
    word('el-e', 'el zumo', 'Un zumo de naranja.'),
    word('el-f', 'comer', 'Yo como pan.', 'como'),
  ],
};

describe('helpers', () => {
  it('takes away the article', () => {
    expect(withoutArticle('el pan')).toBe('pan');
    expect(withoutArticle('Las manos')).toBe('manos');
    expect(withoutArticle('comer')).toBe('comer');
  });

  it('finds the gap once, as a whole word', () => {
    expect(findGap(PACK.words[0]!)).toEqual({ before: 'Quiero ', form: 'pan', after: '.' });
    expect(findGap(word('x', 'el pan', 'Pan, pan y pan.'))).toBeNull();
    expect(findGap(word('x', 'el mar', 'Mario está aquí.'))).toBeNull();
    expect(findGap(word('x', 'el vaso', 'Vaso grande.'))?.form).toBe('Vaso');
  });

  it('reports words with no gap and slugs twice', () => {
    const bad = { ...PACK, words: [...PACK.words, word('el-a', 'el mar', 'Sin palabra.')] };
    expect(packIssues(PACK)).toEqual([]);
    expect(packIssues(bad).map((i) => i.path)).toEqual(['words[6].example.es', 'words']);
  });
});

describe('expandPack', () => {
  const { quest, words, entry } = expandPack(PACK, TEXT);

  it('makes a valid quest with every word new', () => {
    expect(QuestSchema.safeParse(quest).success).toBe(true);
    for (const step of quest.steps) expect(StepSchema.safeParse(step).success).toBe(true);
    expect(quest.newWords).toEqual(words.map((w) => w.id));
    expect(quest.requires).toEqual(['z1.q2-panaderia']);
    expect(entry).toMatchObject({ id: 'z1.v1-test', kind: 'pack', status: 'ready' });
  });

  it('makes words that are not core', () => {
    expect(words[0]).toMatchObject({ id: 'z1.el-a', zone: 1, core: false, tags: ['pack'] });
  });

  it('shows each word before it is tested', () => {
    const met = new Set<string>();
    for (const step of quest.steps) {
      for (const id of step.introduces ?? []) met.add(id);
      if (step.kind === 'task')
        for (const id of step.words) expect(met.has(id), step.id).toBe(true);
    }
    expect(met.size).toBe(PACK.words.length);
  });

  it('gives each word a meaning, a gap and a recall task, and speaking tasks', () => {
    const tasks = quest.steps.filter((s) => s.kind === 'task');
    const count = (type: string) => tasks.filter((t) => t.type === type).length;
    expect(count('listen_choose')).toBe(6);
    expect(count('fill_gap')).toBe(12);
    expect(count('build_sentence')).toBe(Math.ceil(6 / GROUP));
    expect(count('say_repeat')).toBeGreaterThanOrEqual(2);
  });

  it('accepts a noun with or without its article', () => {
    const recall = quest.steps.find(
      (s) =>
        s.kind === 'task' && s.type === 'fill_gap' && s.text === '___' && s.words[0] === 'z1.el-a',
    );
    expect(recall).toMatchObject({ answer: ['el pan', 'pan'] });
  });
});

describe('with the real content', () => {
  const content = loadContent();

  it('has packs, each a quest of its zone', () => {
    const packs = content.bundle.zones.flatMap(
      (z) => z.zone?.data.quests.filter((q) => q.kind === 'pack') ?? [],
    );
    expect(packs.length).toBeGreaterThan(0);
    for (const entry of packs) {
      const zone = content.bundle.zones.find((z) => z.zone?.data.quests.includes(entry));
      expect(zone?.quests.some((q) => q.data.id === entry.id)).toBe(true);
    }
  });

  it('never repeats the Spanish of a word', () => {
    const fold = (s: string) =>
      withoutArticle(
        s
          .normalize('NFD')
          .replace(/\p{M}/gu, '')
          .toLowerCase()
          .replace(/[¿?¡!.,]/g, '')
          .trim(),
      );
    const seen = new Map<string, string>();
    const clashes: string[] = [];
    for (const zone of content.bundle.zones) {
      for (const w of zone.words?.data.words ?? []) {
        if (!w.tags.includes('pack')) continue;
        const key = fold(w.es);
        const other = seen.get(key);
        if (other) clashes.push(`${other} and ${w.id}`);
        else seen.set(key, w.id);
      }
    }
    for (const zone of content.bundle.zones) {
      for (const w of zone.words?.data.words ?? []) {
        if (w.tags.includes('pack')) continue;
        const other = seen.get(fold(w.es));
        if (other) clashes.push(`${other} repeats ${w.id}`);
      }
    }
    expect(clashes).toEqual([]);
  });
});
