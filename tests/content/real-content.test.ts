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

  it('has the Zone 1 files that Phase 0 needs', () => {
    expect(zone1?.zone).toBeDefined();
    expect(zone1?.words).toBeDefined();
    expect(prologue).toBeDefined();
    expect(zone1?.letters.map((letter) => letter.data.id)).toContain('z1.letter-rosa-01');
    expect(content.bundle.grammar?.data.powers).toHaveLength(8);
  });

  it('lists the 9 quests of Zone 1 in order, with only the Prologue ready', () => {
    const quests = zone1?.zone?.data.quests ?? [];
    expect(quests).toHaveLength(9);
    expect(quests[0]?.id).toBe('z1.p-llegada');
    expect(quests.at(-1)?.kind).toBe('boss');
    expect(quests.filter((quest) => quest.status === 'ready').map((quest) => quest.id)).toEqual([
      'z1.p-llegada',
    ]);
  });

  it('has 18 Prologue words, and every noun has a gender and an image', () => {
    const words = zone1?.words?.data.words ?? [];
    expect(words).toHaveLength(18);
    for (const word of words.filter((w) => w.partOfSpeech === 'noun')) {
      expect(word.gender, word.id).toBeDefined();
      expect(word.image, word.id).toBeDefined();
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
    const summary = summarizeContent(content.bundle);
    expect(summary.tasksByType).toEqual({
      dialogue_choice: 2,
      listen_choose: 6, // Javi's job + 5 vowel rounds
      say_repeat: 1,
      read_choose: 1,
      name_object: 6,
    });
    expect(prologue?.steps.at(-1)?.kind).toBe('summary');
    expect(prologue?.rewards.map((reward) => reward.kind)).toEqual(['restore_place', 'map_piece']);
  });

  it('marks every file with a review status', () => {
    const summary = summarizeContent(content.bundle);
    expect(summary.filesReviewed + summary.filesNotReviewed).toBe(content.fileCount);
  });
});
