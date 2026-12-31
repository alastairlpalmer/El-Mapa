/**
 * Every Spanish text that the game can say, with its speaker.
 * The voice generator makes one file for each. Browser-safe, no node imports.
 */
import { glossSources, wordSources } from '@/engine/dialogue';
import { fillGap } from '@/engine/tasks';
import type { Line, Quest, Step } from './schema';
import { renderSpanish, type AddressForm } from './template';
import type { ContentBundle } from './validate';
import { voiceKey } from './voiceKey';

export interface VoiceLine {
  key: string;
  /** Character id. '' = the narrator. */
  speaker: string;
  text: string;
  /** The player only hears this line, so it must have a voice file. */
  audioOnly: boolean;
  /**
   * Where the player first hears the line: a quest id, or a part of the game.
   * The build puts the voice files of one group in the same bundle (scripts/voices/bundle.ts).
   */
  group: string;
}

const FORMS: readonly AddressForm[] = ['m', 'f'];

export function collectVoiceLines(bundle: ContentBundle): VoiceLine[] {
  const lines = new Map<string, VoiceLine>();
  let group = 'misc';

  function add(speaker: string, es: string | undefined, audioOnly = false): void {
    if (es === undefined) return;
    for (const addressForm of FORMS) {
      // The player's name is not known here: it is left out of the voice file.
      const text = renderSpanish(es, { playerName: '', addressForm }).trim();
      if (!/\p{L}/u.test(text)) continue;
      const key = voiceKey(speaker, text);
      const old = lines.get(key);
      lines.set(key, {
        key,
        speaker,
        text,
        audioOnly: audioOnly || old?.audioOnly === true,
        group: old?.group ?? group,
      });
    }
  }
  const addLine = (line: Line | undefined) =>
    line && add(line.speaker, line.es, line.audioOnly === true);

  function addStep(step: Step): void {
    if (step.kind === 'line') addLine(step);
    else if (step.kind === 'setting') {
      for (const option of step.options ?? []) add('', option.examples.join(', '));
    } else if (step.kind === 'task') {
      addLine(step.prompt);
      if (step.type === 'say_repeat') add('', step.say.es);
      if ('options' in step) for (const option of step.options) add('', option.es);
      if ('answer' in step && Array.isArray(step.answer)) {
        for (const answer of step.answer) {
          add('', answer);
          if (step.type !== 'fill_gap') continue;
          for (const addressForm of FORMS) {
            add('', fillGap(step, answer, { playerName: '', addressForm }));
          }
        }
      }
    }
  }
  const addQuest = (quest: Quest) => {
    group = quest.id;
    quest.steps.forEach(addStep);
  };

  for (const zone of bundle.zones) {
    // A word goes with the quest that teaches it: the player hears both together.
    const words = zone.words?.data.words ?? [];
    const teaches = new Map<string, string>();
    for (const quest of zone.quests) {
      for (const id of quest.data.newWords ?? [])
        if (!teaches.has(id)) teaches.set(id, quest.data.id);
    }
    const zoneGroup = `zone${zone.dirZone}`;
    for (const word of words) {
      group = teaches.get(word.id) ?? `${zoneGroup}.words`;
      add('', word.es, true);
    }
    for (const source of wordSources(words)) {
      group = (source.wordId && teaches.get(source.wordId)) ?? `${zoneGroup}.words`;
      add('', source.phrase);
    }
    for (const quest of zone.quests) addQuest(quest.data);
    group = `${zoneGroup}.letters`;
    for (const { data: letter } of zone.letters) {
      for (const line of letter.lines) add(letter.from, line.es);
      for (const source of glossSources(letter.glosses)) add('', source.phrase);
    }
  }
  group = 'lantern';
  for (const clue of bundle.lantern?.data.clues ?? []) add('', clue.es, true);
  for (const secret of bundle.lantern?.data.secrets ?? []) add('rosa', secret.rosa.es);
  group = 'messages';
  const messages = bundle.messages?.data;
  // The player hears a message first and can read it only as help.
  for (const message of messages?.messages ?? []) {
    add(message.from, message.es, true);
    add(message.to, messages?.thanks.es);
  }
  for (const stamp of messages?.stamps ?? []) add('rosa', stamp.rosa.es);
  group = 'talk';
  const talkers = new Set(bundle.packChats?.map((c) => c.speaker));
  for (const chat of bundle.talk?.data.chats ?? []) {
    talkers.add(chat.who);
    for (const turn of chat.turns) {
      add(chat.who, turn.says.es);
      for (const reply of turn.replies) if (!reply.odd) add('', reply.es);
    }
  }
  for (const who of talkers) for (const line of bundle.talk?.data.puzzled ?? []) add(who, line.es);
  group = 'workshop';
  for (const rule of bundle.workshop?.data.rules ?? []) {
    for (const word of [...rule.examples, ...rule.words, ...rule.watch.examples]) add('', word.es);
    for (const sentence of rule.sentences) add('', sentence.es);
  }
  group = 'player';
  for (const option of [
    ...(bundle.player?.data.address ?? []),
    ...(bundle.player?.data.parts ?? []).flatMap((part) => part.options),
    ...(bundle.progress?.data.home ?? []),
  ]) {
    add('', option.line.es);
  }
  return [...lines.values()];
}
