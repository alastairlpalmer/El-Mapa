/**
 * Word packs: themed lists of everyday words. The loader turns each pack file into a
 * normal quest, its words and its entry in the zone file. Pure functions.
 *
 * Packs give the game its volume: the quests tell the story and teach about 120 words a
 * zone; packs add hundreds more at the same level, with no new scenes.
 *
 * All Spanish comes from the pack file and content/packs/packs.json. This file holds only
 * the shape of the round.
 *
 * The round, for each group of `GROUP` words:
 *
 * | Step          | Task                                                       |
 * | ------------- | ---------------------------------------------------------- |
 * | meet          | the word card, then choose its meaning (3 options)         |
 * | gap           | write the word in its example sentence                     |
 * | build         | one example sentence from word tiles                       |
 * | say           | say (or type) two example sentences aloud: for conversation  |
 * | recall        | write each word from its English meaning                   |
 *
 * Then, if the pack has a `chat`: a short talk with the speaker. The player chooses the
 * first answer (tap or say it), builds every second answer from word tiles, and for the
 * last line writes a pack word of the answer.
 *
 * - A word is met (card) before any task tests it.
 * - The wrong meanings come from other words of the same pack.
 * - A word whose gap form is not in its example exactly once has no gap task. The content
 *   check reports it (`packIssues`).
 * - The pack words are not core words: the zone rule (80% Known) does not count them.
 */
import { replyTiles } from '@/engine/tasks';
import type {
  PackChatTurn,
  PackFile,
  PackWord,
  PacksText,
  Quest,
  Step,
  Word,
  ZoneQuestEntry,
} from './schema';

/** Words in one group of the round. */
export const GROUP = 4;
/** Longest example (in words) that becomes word tiles. */
export const MAX_TILES = 9;
/** The tag of every pack word. */
export const PACK_TAG = 'pack';
const SCENE = 'casa.hall';
const ARTICLES = new Set(['el', 'la', 'los', 'las', 'un', 'una', 'unos', 'unas']);

export interface ExpandedPack {
  quest: Quest;
  words: Word[];
  entry: ZoneQuestEntry;
}

/** "el pan" -> "pan". A word with no article comes back as it is. */
export function withoutArticle(es: string): string {
  const [first, ...rest] = es.trim().split(/\s+/);
  return first && rest.length > 0 && ARTICLES.has(first.toLowerCase()) ? rest.join(' ') : es;
}

/**
 * Where the word is in its example: the text before and after it, and the form as written.
 * null = the form is not in the example exactly once.
 */
export function findGap(word: PackWord): { before: string; form: string; after: string } | null {
  return findIn(word.gap ?? withoutArticle(word.es), word.example.es);
}

const LETTER = /\p{L}/u;
const isLetter = (char: string | undefined): boolean => char !== undefined && LETTER.test(char);

/**
 * Where a form is in a sentence (whole words, once only, any case), or null.
 * A plain search: a new Unicode RegExp for each word made the content load slow.
 */
function findIn(
  form: string,
  sentence: string,
): { before: string; form: string; after: string } | null {
  const needle = form.toLowerCase();
  const hay = sentence.toLowerCase();
  if (needle === '' || hay.length !== sentence.length) return null;
  let found = -1;
  for (let at = hay.indexOf(needle); at !== -1; at = hay.indexOf(needle, at + 1)) {
    if (isLetter(hay[at - 1]) || isLetter(hay[at + needle.length])) continue;
    if (found !== -1) return null;
    found = at;
  }
  if (found === -1) return null;
  return {
    before: sentence.slice(0, found),
    form: sentence.slice(found, found + needle.length),
    after: sentence.slice(found + needle.length),
  };
}

/** The forms of a word to look for in a chat: the example form, then the word itself. */
const formsOf = (word: PackWord): string[] => [
  ...new Set([word.gap ?? withoutArticle(word.es), withoutArticle(word.es)]),
];

/** The pack words in a sentence, by their number in the pack. */
function wordsIn(pack: PackFile, sentence: string): number[] {
  return pack.words.flatMap((word, i) =>
    formsOf(word).some((form) => findIn(form, sentence)) ? [i] : [],
  );
}

/** The gap of the last chat answer: the first pack word in it. */
function chatGap(
  pack: PackFile,
  turn: PackChatTurn,
): { at: number; before: string; form: string; after: string } | null {
  for (const [at, word] of pack.words.entries()) {
    for (const form of formsOf(word)) {
      const gap = findIn(form, turn.reply.es);
      if (gap) return { at, ...gap };
    }
  }
  return null;
}

export const packWordId = (zone: number, slug: string): string => `z${zone}.${slug}`;

/** The zone of a pack id: "z3.v1-casa" -> 3. */
export const packZone = (id: string): number => Number(/^z(\d+)\./.exec(id)?.[1] ?? 0);

/** The accepted written answers for a word: with and without its article. */
function answersOf(word: PackWord): string[] {
  const plain = withoutArticle(word.es);
  return [
    ...new Set([word.es, ...(plain === word.es ? [] : [plain]), ...(word.alternatives ?? [])]),
  ];
}

/** Problems that the content check reports for one pack. */
export function packIssues(pack: PackFile): { path: string; message: string }[] {
  const issues: { path: string; message: string }[] = [];
  pack.words.forEach((word, i) => {
    if (!findGap(word)) {
      issues.push({
        path: `words[${i}].example.es`,
        message: `"${word.gap ?? withoutArticle(word.es)}" must be in the example exactly once (or set "gap" to the form in the example)`,
      });
    }
  });
  const last = pack.chat?.at(-1);
  if (last && !chatGap(pack, last)) {
    issues.push({
      path: `chat[${(pack.chat?.length ?? 1) - 1}].reply.es`,
      message: 'the last answer of the chat must use a word of the pack (the player writes it)',
    });
  }
  pack.chat?.forEach((turn, i) => {
    if (wordsIn(pack, `${turn.es} ${turn.reply.es}`).length === 0) {
      issues.push({ path: `chat[${i}]`, message: 'a chat turn must use a word of the pack' });
    }
  });
  const slugs = pack.words.map((w) => w.slug);
  const twice = slugs.filter((s, i) => slugs.indexOf(s) !== i);
  if (twice.length > 0) {
    issues.push({ path: 'words', message: `the slug "${twice[0]}" is in the pack twice` });
  }
  return issues;
}

/** The pack as a quest, its words and its zone entry. */
export function expandPack(pack: PackFile, text: PacksText): ExpandedPack {
  const zone = packZone(pack.id);
  const prefix = `${pack.id.split('-')[0]}.`;
  let n = 0;
  const stepId = () => `${prefix}s${(n += 1)}`;
  const ids = pack.words.map((w) => packWordId(zone, w.slug));
  const { instructions } = text;

  const steps: Step[] = [{ kind: 'narration', id: stepId(), scene: SCENE, en: text.intro }];

  for (let g = 0; g < pack.words.length; g += GROUP) {
    const group = pack.words.slice(g, g + GROUP);

    for (const [i, word] of group.entries()) {
      const at = g + i;
      const others = [1, 2].map((k) => pack.words[(at + k) % pack.words.length]!);
      steps.push({
        kind: 'task',
        type: 'listen_choose',
        id: stepId(),
        introduces: [ids[at]!],
        words: [ids[at]!],
        instruction: instructions.meaning.en,
        instructionEs: instructions.meaning.es,
        prompt: { speaker: pack.speaker, es: word.es, en: word.en },
        options: [
          { en: word.en, correct: true },
          ...others.map((o) => ({ en: o.en, correct: false })),
        ],
      });
    }

    for (const [i, word] of group.entries()) {
      const gap = findGap(word);
      if (!gap) continue;
      steps.push({
        kind: 'task',
        type: 'fill_gap',
        id: stepId(),
        words: [ids[g + i]!],
        instruction: `${instructions.gap.en} “${word.example.en}”`,
        instructionEs: instructions.gap.es,
        text: `${gap.before}___${gap.after}`,
        en: word.example.en,
        answer: [gap.form],
      });
    }

    const tiles = group
      .map((word, i) => ({ word, i }))
      .find(({ word }) => word.example.es.split(/\s+/).length <= MAX_TILES);
    if (tiles) {
      steps.push({
        kind: 'task',
        type: 'build_sentence',
        id: stepId(),
        words: [ids[g + tiles.i]!],
        instruction: `${instructions.build.en} “${tiles.word.example.en}”`,
        instructionEs: instructions.build.es,
        tiles: tiles.word.example.es.split(/\s+/),
        answer: [tiles.word.example.es],
        en: tiles.word.example.en,
      });
    }

    // Speaking: the goal of the game is conversation. A typed answer also works.
    for (const [i, word] of group.entries()) {
      if (i % 2 !== 1) continue;
      steps.push({
        kind: 'task',
        type: 'say_repeat',
        id: stepId(),
        words: [ids[g + i]!],
        instruction: instructions.say.en,
        instructionEs: instructions.say.es,
        say: { es: word.example.es, en: word.example.en },
        answer: [word.example.es],
      });
    }

    // Recall in the other order: the last word met is the first one asked.
    for (const [i, word] of [...group.entries()].reverse()) {
      steps.push({
        kind: 'task',
        type: 'fill_gap',
        id: stepId(),
        words: [ids[g + i]!],
        instruction: `${instructions.recall.en} “${word.en}”`,
        instructionEs: instructions.recall.es,
        text: '___',
        en: word.en,
        answer: answersOf(word),
      });
    }
  }

  // The chat: the new words in a real exchange. Conversation is the goal of the game.
  if (pack.chat) {
    steps.push({ kind: 'narration', id: stepId(), scene: SCENE, en: text.chatIntro });
    const turns = pack.chat;
    for (const [t, turn] of turns.entries()) {
      const prompt = { speaker: pack.speaker, es: turn.es, en: turn.en };
      const gap = t === turns.length - 1 ? chatGap(pack, turn) : null;
      if (gap) {
        steps.push({
          kind: 'task',
          type: 'fill_gap',
          id: stepId(),
          words: [ids[gap.at]!],
          instruction: `${instructions.chatGap.en} “${turn.reply.en}”`,
          instructionEs: instructions.chatGap.es,
          prompt,
          text: `${gap.before}___${gap.after}`,
          en: turn.reply.en,
          answer: [gap.form],
        });
        continue;
      }
      // Every second turn the player builds the answer from tiles: production, not choice.
      // Tiles hold no placeholders ({g:…}), so such an answer stays a choice.
      if (t % 2 === 1 && !/[{}]/.test(turn.reply.es)) {
        steps.push({
          kind: 'task',
          type: 'build_sentence',
          id: stepId(),
          words: wordsIn(pack, `${turn.es} ${turn.reply.es}`).map((i) => ids[i]!),
          instruction: `${instructions.chatBuild.en} “${turn.reply.en}”`,
          instructionEs: instructions.chatBuild.es,
          prompt,
          tiles: replyTiles(
            turn.reply.es,
            turn.wrong.map((o) => o.es),
            `${pack.id}:chat:${t}`,
          ),
          answer: [turn.reply.es],
          en: turn.reply.en,
        });
        continue;
      }
      // The right answer moves, so its place gives nothing away.
      const options = turn.wrong.map((o) => ({ es: o.es, en: o.en, correct: false }));
      options.splice(t % (options.length + 1), 0, {
        es: turn.reply.es,
        en: turn.reply.en,
        correct: true,
      });
      steps.push({
        kind: 'task',
        type: 'dialogue_choice',
        id: stepId(),
        words: wordsIn(pack, `${turn.es} ${turn.reply.es}`).map((i) => ids[i]!),
        instruction: instructions.chat.en,
        instructionEs: instructions.chat.es,
        prompt,
        options,
      });
    }
  }
  steps.push({ kind: 'summary', id: stepId(), en: text.summary });

  const requires = pack.after ? [pack.after] : [];
  const quest: Quest = {
    review: pack.review,
    id: pack.id,
    zone,
    title: pack.title,
    place: pack.place,
    minutes: Math.max(3, Math.round(pack.words.length * 0.7 + (pack.chat?.length ?? 0) * 0.5)),
    requires,
    newWords: ids,
    steps,
    passAccuracy: 0.7,
    rewards: [],
  };
  const words: Word[] = pack.words.map((w, i) => ({
    id: ids[i]!,
    es: w.es,
    en: w.en,
    ...(w.gender ? { gender: w.gender } : {}),
    partOfSpeech: w.partOfSpeech,
    ...(w.alternatives ? { alternatives: w.alternatives } : {}),
    ...(w.note ? { note: w.note } : {}),
    zone,
    tags: [PACK_TAG],
    core: false,
  }));
  const entry: ZoneQuestEntry = {
    id: pack.id,
    kind: 'pack',
    title: pack.title,
    place: pack.place,
    requires,
    status: 'ready',
  };
  return { quest, words, entry };
}
