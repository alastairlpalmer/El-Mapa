// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { loadContent } from '../../src/content/load';
import {
  MAX_NEW_WORDS_PER_STEP,
  practisedWords,
  summarizeContent,
} from '../../src/content/validate';

const content = loadContent();
const errors = content.issues.filter((issue) => issue.severity === 'error');
const zone1 = content.bundle.zones.find((zone) => zone.dirZone === 1);
const prologue = zone1?.quests.find((quest) => quest.data.id === 'z1.p-llegada')?.data;

describe('real content in content/', () => {
  it('passes every schema and every cross-file check', () => {
    expect(errors.map((e) => `${e.file} ${e.path} [${e.rule}] ${e.message}`)).toEqual([]);
    expect(content.ok).toBe(true);
  });

  it('has no warnings other than missing art/audio and open decisions', () => {
    const other = content.issues.filter(
      (issue) =>
        issue.severity === 'warning' && !['missing-asset', 'open-decision'].includes(issue.rule),
    );
    expect(other).toEqual([]);
  });

  it('gives every word its own English meaning, so a recall prompt has one answer', () => {
    const seen = new Map<string, string>();
    const clashes: string[] = [];
    for (const zone of content.bundle.zones) {
      for (const word of zone.words?.data.words ?? []) {
        const key = word.en.toLowerCase();
        const other = seen.get(key);
        if (other !== undefined) clashes.push(`${other} and ${word.id}: "${word.en}"`);
        else seen.set(key, word.id);
      }
    }
    expect(clashes).toEqual([]);
  });

  it('has the Zone 1 files that Phase 0 needs', () => {
    expect(zone1?.zone).toBeDefined();
    expect(zone1?.words).toBeDefined();
    expect(prologue).toBeDefined();
    expect(zone1?.letters.map((letter) => letter.data.id)).toContain('z1.letter-rosa-01');
    expect(content.bundle.grammar?.data.powers).toHaveLength(9);
  });

  it('lists the 9 quests, 3 culture lessons and the favours of Zone 1, all ready, Fiesta as listening check', () => {
    const all = zone1?.zone?.data.quests ?? [];
    const quests = all.filter(
      (quest) => quest.kind !== 'culture' && quest.kind !== 'side' && quest.kind !== 'pack',
    );
    expect(all.filter((quest) => quest.kind === 'side').length).toBeGreaterThan(0);
    expect(quests).toHaveLength(9);
    expect(all.filter((quest) => quest.kind === 'culture')).toHaveLength(3);
    expect(quests[0]?.id).toBe('z1.p-llegada');
    expect(quests.at(-1)?.kind).toBe('boss');
    expect(quests.every((quest) => quest.status === 'ready')).toBe(true);
    expect(zone1?.zone?.data.unlock.listeningCheck).toBe('z1.boss-fiesta');
  });

  it('every Zone 1 quest: new words introduced once, max 3 per step', () => {
    const files = (zone1?.quests ?? []).map((file) => file.data);
    const seen = new Set<string>();
    for (const quest of files) {
      const introduced = quest.steps.flatMap((step) => step.introduces ?? []);
      expect([...introduced].sort(), quest.id).toEqual([...quest.newWords].sort());
      for (const step of quest.steps) expect((step.introduces ?? []).length).toBeLessThanOrEqual(3);
      for (const id of quest.newWords) {
        expect(seen.has(id), `${id} is new in two quests`).toBe(false);
        seen.add(id);
      }
    }
  });

  it('the Fiesta has 5 audio-only items in its final check (the listening check)', () => {
    const boss = (zone1?.quests ?? []).find((file) => file.data.id === 'z1.boss-fiesta')?.data;
    const audio = (boss?.steps ?? []).filter(
      (step) => step.kind === 'task' && step.check === true && step.prompt?.audioOnly === true,
    );
    expect(audio).toHaveLength(5);
  });

  it('every noun has a gender, and every Prologue noun has an image', () => {
    const words = zone1?.words?.data.words ?? [];
    const prologueWords = new Set(prologue?.newWords ?? []);
    for (const word of words.filter((w) => w.partOfSpeech === 'noun')) {
      expect(word.gender, word.id).toBeDefined();
      if (prologueWords.has(word.id)) expect(word.image, word.id).toBeDefined();
    }
  });

  it('Prologue: 18 new words, each introduced once and practised, max 3 per step', () => {
    expect(prologue?.newWords).toHaveLength(18);
    expect(prologue?.passAccuracy).toBe(0.7);
    const introduced = (prologue?.steps ?? []).flatMap((step) => step.introduces ?? []);
    expect([...introduced].sort()).toEqual([...(prologue?.newWords ?? [])].sort());
    for (const step of prologue?.steps ?? []) {
      expect((step.introduces ?? []).length, step.id).toBeLessThanOrEqual(MAX_NEW_WORDS_PER_STEP);
    }
    const practised = new Set(
      (prologue?.steps ?? []).flatMap((step) => (step.kind === 'task' ? practisedWords(step) : [])),
    );
    for (const wordId of prologue?.newWords ?? []) expect(practised.has(wordId), wordId).toBe(true);
  });

  it('Prologue: the task counts match the plan', () => {
    const tasksByType: Record<string, number> = {};
    for (const step of prologue?.steps ?? []) {
      if (step.kind === 'task') tasksByType[step.type] = (tasksByType[step.type] ?? 0) + 1;
    }
    expect(tasksByType).toEqual({
      dialogue_choice: 2,
      listen_choose: 6, // Javi's job + 5 vowel rounds
      say_repeat: 1,
      read_choose: 1,
      name_object: 6,
    });
    expect(prologue?.steps.at(-1)?.kind).toBe('summary');
    expect(prologue?.rewards.map((reward) => reward.kind)).toEqual(['restore_place', 'map_piece']);
  });

  it('Quests 1 and 2: each uses the Phase 2 task types and ends with a summary', () => {
    const quests = ['z1.q1-plaza', 'z1.q2-panaderia'].map(
      (id) => zone1?.quests.find((quest) => quest.data.id === id)?.data,
    );
    const types = new Set(
      quests.flatMap((quest) =>
        (quest?.steps ?? []).flatMap((step) => (step.kind === 'task' ? [step.type] : [])),
      ),
    );
    for (const type of ['build_sentence', 'pay_coins', 'match_pairs', 'say_repeat']) {
      expect(types.has(type as never), type).toBe(true);
    }
    for (const quest of quests) expect(quest?.steps.at(-1)?.kind).toBe('summary');
  });

  it('marks every file with a review status', () => {
    const summary = summarizeContent(content.bundle);
    expect(summary.filesReviewed + summary.filesNotReviewed).toBe(content.fileCount);
  });
});
