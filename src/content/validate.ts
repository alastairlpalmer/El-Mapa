/**
 * Cross-file checks on parsed content. Pure functions, browser-safe (no node imports).
 *
 * Input: a ContentBundle (see `parse.ts` for how it is built from JSON files).
 * Output: a list of issues with file, JSON path, rule name and message.
 * An "error" stops the build. A "warning" is printed only.
 */
import type {
  GrammarFile,
  ChallengeFile,
  PacksText,
  EchoFile,
  LanternFile,
  MessagesFile,
  PackChatTurn,
  TalkFile,
  WorkshopFile,
  PlayerFile,
  ProgressFile,
  Letter,
  Postcard,
  Quest,
  OpeningFile,
  VillageFile,
  RecapsFile,
  Step,
  Task,
  WordsFile,
  ZoneFile,
} from './schema';
import {
  isCultureQuestId,
  isPackQuestId,
  isSideQuestId,
  stepPrefixForQuest,
  zoneOfId,
} from './schema';
import { renderSpanish } from './template';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type Severity = 'error' | 'warning';

export interface ContentIssue {
  severity: Severity;
  /** Path of the content file, e.g. "content/zones/zone1/words.json". */
  file: string;
  /** JSON path inside the file, e.g. "steps[3].options". Empty = the whole file. */
  path: string;
  /** Short rule name, e.g. "unknown-word". */
  rule: string;
  message: string;
}

/** Parsed data plus the file it came from. */
export interface Sourced<T> {
  file: string;
  data: T;
}

/** The talk of a word pack, as it is in the pack file. */
export interface PackChat {
  /** The id of the pack: its quest. */
  id: string;
  zone: number;
  speaker: string;
  chat: PackChatTurn[];
}

export interface ZoneBundle {
  /** Zone number from the folder name (zone1 -> 1). */
  dirZone: number;
  zone?: Sourced<ZoneFile>;
  words?: Sourced<WordsFile>;
  quests: Sourced<Quest>[];
  letters: Sourced<Letter>[];
  postcards: Sourced<Postcard>[];
  /**
   * Kinds of files in this zone that exist but did not pass their schema.
   * Checks that depend on them are skipped, so one error is not reported 50 times.
   */
  broken?: ('zone' | 'words' | 'quests' | 'letters' | 'postcards')[];
}

export interface ContentBundle {
  zones: ZoneBundle[];
  grammar?: Sourced<GrammarFile>;
  lantern?: Sourced<LanternFile>;
  messages?: Sourced<MessagesFile>;
  talk?: Sourced<TalkFile>;
  /** The short talk at the end of each word pack, for the people of the region. */
  packChats?: PackChat[];
  workshop?: Sourced<WorkshopFile>;
  player?: Sourced<PlayerFile>;
  progress?: Sourced<ProgressFile>;
  echo?: Sourced<EchoFile>;
  recaps?: Sourced<RecapsFile>;
  opening?: Sourced<OpeningFile>;
  village?: Sourced<VillageFile>;
  challenge?: Sourced<ChallengeFile>;
  /** content/packs/packs.json: the shared words of the pack rounds. */
  packText?: Sourced<PacksText>;
  /** true = powers.json exists but did not pass its schema. */
  grammarBroken?: boolean;
}

export interface ValidateOptions {
  /**
   * Optional: tells if an asset file ("art/objects/mesa.svg") exists.
   * A missing asset is only a warning, because art comes after content.
   */
  assetExists?: (assetPath: string) => boolean;
}

/** Maximum number of new words one step (one screen) may introduce. */
export const MAX_NEW_WORDS_PER_STEP = 3;

// ---------------------------------------------------------------------------
// Text helpers
// ---------------------------------------------------------------------------

/**
 * Makes two texts comparable: lower case, no punctuation, single spaces.
 * Accents and ñ are kept. Used for tiles, model answers and glosses.
 */
export function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .replace(/[¿?¡!.,;:"“”«»…()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokens(text: string): string[] {
  const normalized = normalizeText(text);
  return normalized === '' ? [] : normalized.split(' ');
}

/**
 * true if the answer can be built from the tiles: each tile used at most once,
 * tiles kept whole, punctuation and capitals ignored. Extra tiles are allowed.
 */
export function tilesCanFormAnswer(tiles: readonly string[], answer: string): boolean {
  const target = tokens(answer);
  const tileTokens = tiles.map(tokens);
  const used = tileTokens.map(() => false);

  const fits = (tile: string[], at: number): boolean =>
    tile.length > 0 &&
    at + tile.length <= target.length &&
    tile.every((token, offset) => token === target[at + offset]);

  const build = (at: number): boolean => {
    if (at === target.length) return true;
    for (const [index, tile] of tileTokens.entries()) {
      if (used[index] || !fits(tile, at)) continue;
      used[index] = true;
      if (build(at + tile.length)) return true;
      used[index] = false;
    }
    return false;
  };

  return target.length > 0 && build(0);
}

function containsSequence(haystack: readonly string[], needle: readonly string[]): number[] {
  const starts: number[] = [];
  if (needle.length === 0) return starts;
  for (let at = 0; at + needle.length <= haystack.length; at += 1) {
    if (needle.every((token, offset) => token === haystack[at + offset])) starts.push(at);
  }
  return starts;
}

// ---------------------------------------------------------------------------
// Small accessors
// ---------------------------------------------------------------------------

function isTask(step: Step): step is Task {
  return step.kind === 'task';
}

/** Word ids that a task practises: `words`, plus the task's own word fields. */
export function practisedWords(task: Task): string[] {
  const ids = [...task.words];
  if (task.type === 'name_object') ids.push(task.word);
  if (task.type === 'match_pairs') ids.push(...task.pairs);
  return [...new Set(ids)];
}

function baseName(file: string): string {
  const name = file.split('/').pop() ?? file;
  return name.replace(/\.json$/, '');
}

/** Rosa's lantern: every quest and word exists, and the pages open in order. */
function lanternIssues(bundle: ContentBundle): ContentIssue[] {
  const lantern = bundle.lantern;
  if (!lantern) return [];
  const issues: ContentIssue[] = [];
  const error = (path: string, rule: string, message: string) =>
    issues.push({ severity: 'error', file: lantern.file, path, rule, message });
  const quests = new Set(bundle.zones.flatMap((z) => z.quests.map((q) => q.data.id)));
  const words = new Set(bundle.zones.flatMap((z) => z.words?.data.words.map((w) => w.id) ?? []));
  for (const [i, place] of lantern.data.places.entries()) {
    if (!quests.has(place.after))
      error(`places[${i}].after`, 'unknown-quest', `no quest "${place.after}"`);
    for (const wordId of place.painted ?? []) {
      if (!words.has(wordId)) error(`places[${i}].painted`, 'unknown-word', `no word "${wordId}"`);
    }
  }
  for (const [i, group] of lantern.data.neverTogether.entries()) {
    for (const wordId of group) {
      if (!words.has(wordId)) error(`neverTogether[${i}]`, 'unknown-word', `no word "${wordId}"`);
    }
  }
  for (const wordId of lantern.data.leaveOut.words) {
    if (!words.has(wordId)) error('leaveOut.words', 'unknown-word', `no word "${wordId}"`);
  }
  const tags = new Set(
    bundle.zones.flatMap((z) => z.words?.data.words.flatMap((w) => w.tags) ?? []),
  );
  for (const tag of lantern.data.leaveOut.tags) {
    if (!tags.has(tag)) error('leaveOut.tags', 'unknown-tag', `no word has the tag "${tag}"`);
  }
  const spanish = new Map(
    bundle.zones.flatMap((z) => z.words?.data.words.map((w) => [w.id, w.es] as const) ?? []),
  );
  for (const [i, clue] of lantern.data.clues.entries()) {
    const es = spanish.get(clue.word);
    if (es === undefined) error(`clues[${i}].word`, 'unknown-word', `no word "${clue.word}"`);
    else if (containsSequence(tokens(clue.es), tokens(es).slice(-1)).length > 0)
      error(`clues[${i}].es`, 'clue-answer', 'the clue must not say the word');
  }
  let last = 0;
  for (const [i, secret] of lantern.data.secrets.entries()) {
    if (secret.lights <= last)
      error(`secrets[${i}].lights`, 'secret-order', 'must be more than on the page before it');
    last = secret.lights;
  }
  return issues;
}

/** Los recados: every quest and person exists, no message is there twice, stamps are in order. */
function messageIssues(bundle: ContentBundle): ContentIssue[] {
  const messages = bundle.messages;
  if (!messages) return [];
  const issues: ContentIssue[] = [];
  const error = (path: string, rule: string, message: string) =>
    issues.push({ severity: 'error', file: messages.file, path, rule, message });
  const quests = new Set(bundle.zones.flatMap((z) => z.quests.map((q) => q.data.id)));
  const people = new Set(
    bundle.zones.flatMap((z) => z.zone?.data.characters.map((c) => c.id) ?? []),
  );
  const homes = new Set<string>();
  for (const [i, home] of messages.data.homes.entries()) {
    if (!people.has(home.who))
      error(`homes[${i}].who`, 'unknown-character', `no character "${home.who}"`);
    if (homes.has(home.who))
      error(`homes[${i}].who`, 'duplicate-id', `"${home.who}" is there twice`);
    homes.add(home.who);
  }
  const ids = new Set<string>();
  const texts = new Set<string>();
  for (const [i, message] of messages.data.messages.entries()) {
    const at = `messages[${i}]`;
    if (!quests.has(message.after))
      error(`${at}.after`, 'unknown-quest', `no quest "${message.after}"`);
    for (const who of [message.from, message.to]) {
      if (!homes.has(who)) error(at, 'unknown-character', `"${who}" has no place in "homes"`);
    }
    if (message.from === message.to) error(at, 'same-person', 'a message goes to another person');
    if (ids.has(message.id)) error(`${at}.id`, 'duplicate-id', `"${message.id}" is there twice`);
    if (texts.has(message.es)) error(`${at}.es`, 'duplicate-text', 'this sentence is there twice');
    ids.add(message.id);
    texts.add(message.es);
  }
  let last = 0;
  for (const [i, stamp] of messages.data.stamps.entries()) {
    if (stamp.stamps <= last)
      error(`stamps[${i}].stamps`, 'stamp-order', 'must be more than on the stamp before it');
    last = stamp.stamps;
  }
  return issues;
}

/** The conversations: every way through a talk has an end, and every turn can be reached. */
function talkIssues(bundle: ContentBundle): ContentIssue[] {
  const talk = bundle.talk;
  if (!talk) return [];
  const issues: ContentIssue[] = [];
  const error = (path: string, rule: string, message: string) =>
    issues.push({ severity: 'error', file: talk.file, path, rule, message });
  const quests = new Set(bundle.zones.flatMap((z) => z.quests.map((q) => q.data.id)));
  const people = new Set(
    bundle.zones.flatMap((z) => z.zone?.data.characters.map((c) => c.id) ?? []),
  );
  const ids = new Set<string>();
  for (const [i, chat] of talk.data.chats.entries()) {
    const at = `chats[${i}]`;
    if (ids.has(chat.id)) error(`${at}.id`, 'duplicate-id', `"${chat.id}" is there twice`);
    ids.add(chat.id);
    if (!quests.has(chat.after)) error(`${at}.after`, 'unknown-quest', `no quest "${chat.after}"`);
    if (!people.has(chat.who))
      error(`${at}.who`, 'unknown-character', `no character "${chat.who}"`);
    const place = new Map(chat.turns.map((turn, k) => [turn.id, k]));
    if (place.size < chat.turns.length) error(at, 'duplicate-id', 'a turn id is there twice');
    const reached = new Set([chat.turns[0]?.id]);
    for (const [k, turn] of chat.turns.entries()) {
      const here = `${at}.turns[${k}]`;
      if (turn.replies.every((r) => r.odd)) error(here, 'no-way-on', 'no reply fits');
      const texts = turn.replies.flatMap((r) => [r.es, ...(r.also ?? [])]).map(normalizeText);
      if (new Set(texts).size < texts.length)
        error(here, 'duplicate-text', 'two replies are the same');
      for (const reply of turn.replies) {
        if (reply.to === undefined) continue;
        const next = place.get(reply.to);
        // Only forward: a talk can never go round in a circle.
        if (next === undefined) error(here, 'unknown-turn', `no turn "${reply.to}"`);
        else if (next <= k)
          error(here, 'turn-order', `"${reply.to}" must come after "${turn.id}" in the file`);
        reached.add(reply.to);
      }
      if (!reached.has(turn.id)) error(here, 'lost-turn', `no reply goes to "${turn.id}"`);
    }
  }
  return issues;
}

/** The word workshop: the words follow their rule, nothing is there twice, sentences grow. */
function workshopIssues(bundle: ContentBundle): ContentIssue[] {
  const workshop = bundle.workshop;
  if (!workshop) return [];
  const issues: ContentIssue[] = [];
  const error = (path: string, rule: string, message: string) =>
    issues.push({ severity: 'error', file: workshop.file, path, rule, message });
  const { after, rules } = workshop.data;
  const quests = new Set(bundle.zones.flatMap((z) => z.quests.map((q) => q.data.id)));
  if (!quests.has(after)) error('after', 'unknown-quest', `no quest "${after}"`);
  const endings = (text: string) => text.split(', ').map((e) => e.slice(1));
  const ids = new Set<string>();
  const slugs = new Set<string>();
  for (const [i, rule] of rules.entries()) {
    const at = `rules[${i}]`;
    if (ids.has(rule.id)) error(`${at}.id`, 'duplicate-id', `"${rule.id}" is there twice`);
    ids.add(rule.id);
    if (rule.wrong.includes(rule.to))
      error(`${at}.wrong`, 'right-answer', 'the right ending cannot be a wrong choice');
    if (endings(rule.from).length !== endings(rule.to).length)
      error(`${at}.to`, 'ending-count', '"from" and "to" need the same number of endings');
    const pairs = endings(rule.from).map((from, k) => [from, endings(rule.to)[k] ?? ''] as const);
    for (const word of [...rule.examples, ...rule.words]) {
      if (slugs.has(word.slug)) error(at, 'duplicate-id', `"${word.slug}" is there twice`);
      slugs.add(word.slug);
      if (!pairs.some(([from, to]) => word.from.endsWith(from) && word.es.endsWith(to)))
        error(at, 'not-the-rule', `"${word.from}" → "${word.es}" does not follow the rule`);
    }
    for (const [k, sentence] of rule.sentences.entries()) {
      const before = rule.sentences[k - 1];
      if (before && sentence.es.split(' ').length <= before.es.split(' ').length)
        error(`${at}.sentences[${k}]`, 'sentence-order', 'must be longer than the one before it');
    }
  }
  return issues;
}

/** The story page: every recap belongs to a quest that is ready. A quest can have no recap. */
function recapIssues(bundle: ContentBundle): ContentIssue[] {
  const recaps = bundle.recaps;
  // A zone with a broken quest file: its quest ids are not all known.
  if (!recaps || bundle.zones.some((z) => z.broken?.includes('quests'))) return [];
  const quests = new Set(bundle.zones.flatMap((z) => z.quests.map((q) => q.data.id)));
  return Object.keys(recaps.data.recaps)
    .filter((id) => !quests.has(id))
    .map((id) => ({
      severity: 'error',
      file: recaps.file,
      path: `recaps["${id}"]`,
      rule: 'unknown-quest',
      message: `no quest "${id}"`,
    }));
}

/** The opening film shows real words of the game, spelled the same. */
function openingIssues(bundle: ContentBundle): ContentIssue[] {
  const opening = bundle.opening;
  if (!opening || bundle.zones.some((z) => z.broken?.includes('words'))) return [];
  const known = new Set(bundle.zones.flatMap((z) => z.words?.data.words.map((w) => w.es) ?? []));
  return opening.data.words.flatMap((word, i) =>
    known.has(word)
      ? []
      : {
          severity: 'error' as const,
          file: opening.file,
          path: `words[${i}]`,
          rule: 'unknown-word',
          message: `no word "${word}" in the game`,
        },
  );
}

/** The names on the village map are real words of the game, so they have a voice and a meaning. */
function villageIssues(bundle: ContentBundle): ContentIssue[] {
  const village = bundle.village;
  if (!village || bundle.zones.some((z) => z.broken?.includes('words'))) return [];
  const known = new Set(bundle.zones.flatMap((z) => z.words?.data.words.map((w) => w.es) ?? []));
  return (['places', 'residents'] as const).flatMap((part) =>
    Object.entries(village.data[part])
      .filter(([, word]) => !known.has(word))
      .map(([id, word]) => ({
        severity: 'error' as const,
        file: village.file,
        path: `${part}.${id}`,
        rule: 'unknown-word',
        message: `no word "${word}" in the game`,
      })),
  );
}

// ---------------------------------------------------------------------------
// Main entry
// ---------------------------------------------------------------------------

export function validateContent(
  bundle: ContentBundle,
  options: ValidateOptions = {},
): ContentIssue[] {
  const issues: ContentIssue[] = [
    ...lanternIssues(bundle),
    ...messageIssues(bundle),
    ...talkIssues(bundle),
    ...workshopIssues(bundle),
    ...recapIssues(bundle),
    ...openingIssues(bundle),
    ...villageIssues(bundle),
  ];
  const add = (severity: Severity, file: string, path: string, rule: string, message: string) => {
    issues.push({ severity, file, path, rule, message });
  };
  const error = (file: string, path: string, rule: string, message: string) =>
    add('error', file, path, rule, message);
  const warn = (file: string, path: string, rule: string, message: string) =>
    add('warning', file, path, rule, message);

  // ---- Global indexes and duplicate ids ----------------------------------

  const firstSeen = new Map<string, string>();
  const claim = (kind: string, idValue: string, file: string, path: string): boolean => {
    const key = `${kind}:${idValue}`;
    const earlier = firstSeen.get(key);
    if (earlier !== undefined) {
      error(
        file,
        path,
        'duplicate-id',
        `duplicate ${kind} id "${idValue}" (first used in ${earlier})`,
      );
      return false;
    }
    firstSeen.set(key, path === '' ? file : `${file} at ${path}`);
    return true;
  };

  const wordZone = new Map<string, number>();
  const wordHasImage = new Map<string, boolean>();
  const questIds = new Set<string>();
  const letterById = new Map<string, Letter>();
  const postcardIds = new Set<string>();
  const toolCardIds = new Set<string>();
  const powerIds = new Set<string>();

  const anyBroken = (kind: NonNullable<ZoneBundle['broken']>[number]) =>
    bundle.zones.some((z) => z.broken?.includes(kind));
  const wordsComplete = !anyBroken('words');
  const questsComplete = !anyBroken('quests');
  const lettersComplete = !anyBroken('letters');
  const postcardsComplete = !anyBroken('postcards');
  const grammarComplete = bundle.grammarBroken !== true;

  for (const zone of bundle.zones) {
    if (zone.words) {
      const { file, data } = zone.words;
      if (data.zone !== zone.dirZone) {
        error(
          file,
          'zone',
          'zone-mismatch',
          `"zone" is ${data.zone} but the file is in zone${zone.dirZone}/`,
        );
      }
      data.words.forEach((word, index) => {
        const path = `words[${index}]`;
        if (claim('word', word.id, file, `${path}.id`)) {
          wordZone.set(word.id, word.zone);
          wordHasImage.set(word.id, word.image !== undefined);
        }
        if (word.zone !== data.zone) {
          error(
            file,
            `${path}.zone`,
            'zone-mismatch',
            `word "${word.id}" has zone ${word.zone} in a file for zone ${data.zone}`,
          );
        }
        if (zoneOfId(word.id) !== word.zone) {
          error(
            file,
            `${path}.id`,
            'zone-mismatch',
            `word id "${word.id}" must start with "z${word.zone}."`,
          );
        }
        for (const [field, asset] of [
          ['image', word.image],
          ['audio', word.audio],
        ] as const) {
          if (asset !== undefined && options.assetExists && !options.assetExists(asset)) {
            warn(
              file,
              `${path}.${field}`,
              'missing-asset',
              `asset file "${asset}" does not exist yet`,
            );
          }
        }
      });
    }
    for (const { file, data } of zone.quests) {
      if (claim('quest', data.id, file, 'id')) questIds.add(data.id);
    }
    for (const { file, data } of zone.letters) {
      if (claim('letter', data.id, file, 'id')) letterById.set(data.id, data);
    }
    for (const { file, data } of zone.postcards) {
      if (claim('postcard', data.id, file, 'id')) postcardIds.add(data.id);
    }
  }

  if (bundle.grammar) {
    const { file, data } = bundle.grammar;
    data.powers.forEach((power, index) => {
      if (claim('grammar power', power.id, file, `powers[${index}].id`)) powerIds.add(power.id);
    });
    data.toolCards.forEach((card, index) => {
      if (claim('tool card', card.id, file, `toolCards[${index}].id`)) toolCardIds.add(card.id);
    });
    data.toolCards.forEach((card, index) => {
      if (!powerIds.has(card.power)) {
        error(
          file,
          `toolCards[${index}].power`,
          'unknown-grammar',
          `grammar power "${card.power}" does not exist`,
        );
      }
    });
  }

  /** Quest ids listed in any zone file (ready or planned). */
  const listedQuests = new Map<string, 'planned' | 'ready'>();
  for (const zone of bundle.zones) {
    for (const entry of zone.zone?.data.quests ?? []) listedQuests.set(entry.id, entry.status);
  }
  const questKnown = (questId: string) => questIds.has(questId) || listedQuests.has(questId);

  const checkWord = (file: string, path: string, wordId: string) => {
    if (wordsComplete && !wordZone.has(wordId)) {
      error(file, path, 'unknown-word', `word "${wordId}" is not in any words.json`);
    }
  };

  // ---- Per zone ------------------------------------------------------------

  /** word id -> quest id that lists it in newWords */
  const newWordOwner = new Map<string, string>();

  for (const zone of bundle.zones) {
    const zoneFile = zone.zone;
    const zoneBroken = zone.broken?.includes('zone') === true;
    const zoneLabel = `content/zones/zone${zone.dirZone}`;

    if (!zoneFile && !zoneBroken) {
      error(`${zoneLabel}/zone.json`, '', 'missing-file', 'every zone folder needs a zone.json');
    }
    if (!zone.words && !zone.broken?.includes('words')) {
      error(`${zoneLabel}/words.json`, '', 'missing-file', 'every zone folder needs a words.json');
    }

    const characters = new Set(zoneFile?.data.characters.map((c) => c.id) ?? []);
    const checkSpeaker = (file: string, path: string, speaker: string) => {
      if (zoneFile && !characters.has(speaker)) {
        error(
          file,
          path,
          'unknown-speaker',
          `speaker "${speaker}" is not in the "characters" list of ${zoneFile.file}`,
        );
      }
    };

    if (zoneFile) checkZoneFile(zone, zoneFile);

    for (const quest of zone.quests) checkQuest(zone, quest, checkSpeaker);
    for (const letter of zone.letters) checkLetter(zone, letter, characters);
    for (const postcard of zone.postcards) {
      checkFileId(postcard.file, postcard.data.id, 'postcard');
      checkZoneField(postcard.file, postcard.data.id, postcard.data.zone, zone.dirZone);
      checkAsset(postcard.file, 'image', postcard.data.image);
    }
  }

  detectRequireCycles();

  return issues;

  // ---- Helpers (function declarations are hoisted) ---------------------------

  function checkAsset(file: string, path: string, asset: string | undefined) {
    if (asset !== undefined && options.assetExists && !options.assetExists(asset)) {
      warn(file, path, 'missing-asset', `asset file "${asset}" does not exist yet`);
    }
  }

  function checkZoneField(file: string, idValue: string, zoneField: number, dirZone: number) {
    if (zoneField !== dirZone) {
      error(
        file,
        'zone',
        'zone-mismatch',
        `"zone" is ${zoneField} but the file is in zone${dirZone}/`,
      );
    }
    if (zoneOfId(idValue) !== zoneField) {
      error(file, 'id', 'zone-mismatch', `id "${idValue}" must start with "z${zoneField}."`);
    }
  }

  /** The file name must be the id without its prefix: z1.p-llegada -> p-llegada.json */
  function checkFileId(file: string, idValue: string, kind: 'quest' | 'letter' | 'postcard') {
    const afterZone = idValue.slice(idValue.indexOf('.') + 1);
    const expected = kind === 'quest' ? afterZone : afterZone.replace(/^(letter|postcard)-/, '');
    if (baseName(file) !== expected) {
      error(
        file,
        'id',
        'file-name',
        `the file for ${kind} "${idValue}" must be named "${expected}.json"`,
      );
    }
  }

  function checkZoneFile(zone: ZoneBundle, zoneFile: Sourced<ZoneFile>) {
    const { file, data } = zoneFile;
    if (data.zone !== zone.dirZone) {
      error(
        file,
        'zone',
        'zone-mismatch',
        `"zone" is ${data.zone} but the file is in zone${zone.dirZone}/`,
      );
    }
    if (data.id !== `z${data.zone}`) {
      error(file, 'id', 'zone-mismatch', `"id" must be "z${data.zone}"`);
    }
    const seenCharacters = new Set<string>();
    data.characters.forEach((character, index) => {
      if (seenCharacters.has(character.id)) {
        error(
          file,
          `characters[${index}].id`,
          'duplicate-id',
          `duplicate character id "${character.id}"`,
        );
      }
      seenCharacters.add(character.id);
    });

    const filesById = new Map(zone.quests.map((q) => [q.data.id, q]));
    const seenEntries = new Set<string>();
    data.quests.forEach((entry, index) => {
      const path = `quests[${index}]`;
      if (seenEntries.has(entry.id)) {
        error(file, `${path}.id`, 'duplicate-id', `quest "${entry.id}" is listed twice`);
      }
      seenEntries.add(entry.id);
      if (zoneOfId(entry.id) !== data.zone) {
        error(
          file,
          `${path}.id`,
          'zone-mismatch',
          `quest id "${entry.id}" must start with "z${data.zone}."`,
        );
      }
      entry.requires.forEach((required, r) => {
        if (required === entry.id) {
          error(file, `${path}.requires[${r}]`, 'unknown-quest', 'a quest cannot require itself');
        } else if (!questKnown(required)) {
          error(
            file,
            `${path}.requires[${r}]`,
            'unknown-quest',
            `required quest "${required}" does not exist`,
          );
        }
      });
      const questFile = filesById.get(entry.id);
      if (entry.status === 'ready' && !questFile && questsComplete) {
        error(
          file,
          `${path}.status`,
          'missing-quest-file',
          `quest "${entry.id}" is "ready" but has no file in quests/`,
        );
      }
      if (entry.status === 'planned' && questFile) {
        warn(
          file,
          `${path}.status`,
          'quest-status',
          `quest "${entry.id}" has a file (${questFile.file}) but is still "planned"`,
        );
      }
      if (questFile) {
        const quest = questFile.data;
        if (quest.title.es !== entry.title.es || quest.title.en !== entry.title.en) {
          warn(
            questFile.file,
            'title',
            'zone-list-mismatch',
            `title is not the same as in ${file}`,
          );
        }
        if (quest.place !== entry.place) {
          warn(
            questFile.file,
            'place',
            'zone-list-mismatch',
            `place "${quest.place}" is not the same as in ${file} ("${entry.place}")`,
          );
        }
        const a = [...quest.requires].sort().join(',');
        const b = [...entry.requires].sort().join(',');
        if (a !== b) {
          error(
            questFile.file,
            'requires',
            'zone-list-mismatch',
            `"requires" is not the same as in ${file}`,
          );
        }
      }
      if ((entry.kind === 'side') !== isSideQuestId(entry.id)) {
        error(
          file,
          `${path}.kind`,
          'side',
          'kind "side" and an "f<number>-" quest id must go together',
        );
      }
      if ((entry.kind === 'pack') !== isPackQuestId(entry.id)) {
        error(
          file,
          `${path}.kind`,
          'pack',
          'kind "pack" and a "v<number>-" quest id must go together',
        );
      }
      if ((entry.kind === 'culture') !== isCultureQuestId(entry.id)) {
        error(
          file,
          `${path}.kind`,
          'culture',
          'kind "culture" and a "c<number>-" quest id must go together',
        );
      }
    });

    for (const quest of zone.quests) {
      if (!seenEntries.has(quest.data.id)) {
        error(
          quest.file,
          'id',
          'unlisted-quest',
          `quest "${quest.data.id}" is not in the "quests" list of ${file}`,
        );
      }
    }

    const unlock = data.unlock;
    if (unlock.zone !== data.zone) {
      error(file, 'unlock.zone', 'zone-mismatch', `the unlock rule must be for zone ${data.zone}`);
    }
    if (!seenEntries.has(unlock.bossQuest)) {
      error(
        file,
        'unlock.bossQuest',
        'unknown-quest',
        `boss quest "${unlock.bossQuest}" is not in the "quests" list`,
      );
    }
    if (unlock.listeningCheck === null) {
      warn(
        file,
        'unlock.listeningCheck',
        'open-decision',
        'the listening check quest is not decided yet (null)',
      );
    } else if (!questKnown(unlock.listeningCheck)) {
      error(
        file,
        'unlock.listeningCheck',
        'unknown-quest',
        `listening check quest "${unlock.listeningCheck}" does not exist`,
      );
    }

    const journalIds = new Set<string>();
    (data.journal ?? []).forEach((page, index) => {
      const path = `journal[${index}]`;
      if (journalIds.has(page.id)) {
        error(file, `${path}.id`, 'duplicate-id', `journal page "${page.id}" is listed twice`);
      }
      journalIds.add(page.id);
      if (!seenEntries.has(page.after)) {
        error(file, `${path}.after`, 'unknown-quest', `quest "${page.after}" is not in this zone`);
      }
      page.words.forEach((wordId, w) => checkWord(file, `${path}.words[${w}]`, wordId));
    });

    const characterIds = new Set(data.characters.map((c) => c.id));
    const letterIds = new Set<string>();
    (data.letterPrompts ?? []).forEach((letter, index) => {
      const path = `letterPrompts[${index}]`;
      if (letterIds.has(letter.id) || journalIds.has(letter.id)) {
        error(file, `${path}.id`, 'duplicate-id', `letter prompt "${letter.id}" is listed twice`);
      }
      letterIds.add(letter.id);
      if (!seenEntries.has(letter.after)) {
        error(
          file,
          `${path}.after`,
          'unknown-quest',
          `quest "${letter.after}" is not in this zone`,
        );
      }
      if (!characterIds.has(letter.to)) {
        error(
          file,
          `${path}.to`,
          'unknown-speaker',
          `character "${letter.to}" is not in this zone`,
        );
      }
      letter.words.forEach((wordId, w) => checkWord(file, `${path}.words[${w}]`, wordId));
    });
  }

  function checkQuest(
    zone: ZoneBundle,
    sourced: Sourced<Quest>,
    checkSpeaker: (file: string, path: string, speaker: string) => void,
  ) {
    const { file, data: quest } = sourced;
    checkFileId(file, quest.id, 'quest');
    checkZoneField(file, quest.id, quest.zone, zone.dirZone);

    // requires
    quest.requires.forEach((required, index) => {
      if (required === quest.id) {
        error(file, `requires[${index}]`, 'unknown-quest', 'a quest cannot require itself');
      } else if (!questKnown(required) && (questsComplete || zone.zone)) {
        error(
          file,
          `requires[${index}]`,
          'unknown-quest',
          `required quest "${required}" does not exist`,
        );
      }
    });

    // culture lessons
    const isCulture = isCultureQuestId(quest.id);
    if (isCulture && !quest.culture) {
      error(
        file,
        'culture',
        'culture',
        'a culture lesson (quest id "c<number>-...") needs "culture" with a rights value and at least one source',
      );
    }
    if (!isCulture && quest.culture) {
      error(
        file,
        'culture',
        'culture',
        'only culture lessons (quest id "c<number>-...") can have "culture"',
      );
    }
    if (quest.culture && quest.culture.sources.length === 0) {
      error(file, 'culture.sources', 'culture', 'a culture lesson needs at least one source');
    }

    // newWords
    const newWords = new Set<string>();
    quest.newWords.forEach((wordId, index) => {
      const path = `newWords[${index}]`;
      if (newWords.has(wordId))
        error(file, path, 'duplicate-id', `"${wordId}" is listed twice in newWords`);
      newWords.add(wordId);
      checkWord(file, path, wordId);
      const zoneOfWord = wordZone.get(wordId);
      if (zoneOfWord !== undefined && zoneOfWord !== quest.zone) {
        error(
          file,
          path,
          'new-word-zone',
          `new word "${wordId}" belongs to zone ${zoneOfWord}, not to this quest's zone ${quest.zone}`,
        );
      }
      const owner = newWordOwner.get(wordId);
      if (owner !== undefined && owner !== quest.id) {
        error(
          file,
          path,
          'new-word-twice',
          `"${wordId}" is already a new word of quest "${owner}"`,
        );
      } else {
        newWordOwner.set(wordId, quest.id);
      }
    });

    // steps
    const prefix = stepPrefixForQuest(quest.id);
    const introduced = new Set<string>();
    const practised = new Set<string>();
    const warnedEarly = new Set<string>();

    const spanishInstructions = (zone.zone?.data.instructions ?? 'en') !== 'en';

    quest.steps.forEach((step, index) => {
      const path = `steps[${index}]`;
      claim('step', step.id, file, `${path}.id`);
      if (
        spanishInstructions &&
        step.kind === 'task' &&
        step.instruction !== undefined &&
        step.instructionEs === undefined
      ) {
        error(
          file,
          `${path}.instructionEs`,
          'missing-spanish-instruction',
          'this zone shows instructions in Spanish: add "instructionEs"',
        );
      }
      if (prefix !== undefined && !step.id.startsWith(prefix)) {
        error(
          file,
          `${path}.id`,
          'step-id-prefix',
          `step id "${step.id}" must start with "${prefix}" (quest "${quest.id}")`,
        );
      }

      // New words on this step (the "3 new words per screen" rule).
      const introduces = step.introduces ?? [];
      if (introduces.length > MAX_NEW_WORDS_PER_STEP) {
        error(
          file,
          `${path}.introduces`,
          'max-new-words',
          `a step can introduce a maximum of ${MAX_NEW_WORDS_PER_STEP} new words (this one has ${introduces.length})`,
        );
      }
      introduces.forEach((wordId, i) => {
        const p = `${path}.introduces[${i}]`;
        checkWord(file, p, wordId);
        if (!newWords.has(wordId)) {
          error(
            file,
            p,
            'introduces-not-new',
            `"${wordId}" is introduced here but is not in the quest's newWords`,
          );
        }
        if (introduced.has(wordId)) {
          warn(
            file,
            p,
            'introduced-twice',
            `"${wordId}" was already introduced by an earlier step`,
          );
        }
        introduced.add(wordId);
      });

      const used: string[] = [];
      if (step.kind === 'line') {
        checkSpeaker(file, `${path}.speaker`, step.speaker);
        checkAsset(file, `${path}.audio`, step.audio);
        (step.words ?? []).forEach((wordId, i) => {
          checkWord(file, `${path}.words[${i}]`, wordId);
          used.push(wordId);
        });
      } else if (step.kind === 'note') {
        if (step.toolCard !== undefined && grammarComplete && !toolCardIds.has(step.toolCard)) {
          error(
            file,
            `${path}.toolCard`,
            'unknown-grammar',
            `tool card "${step.toolCard}" is not in content/grammar/powers.json`,
          );
        }
      } else if (step.kind === 'letter') {
        checkLetterRef(file, `${path}.letter`, step.letter);
      } else if (isTask(step)) {
        checkTask(file, path, step, checkSpeaker);
        for (const wordId of practisedWords(step)) {
          practised.add(wordId);
          used.push(wordId);
        }
      }

      for (const wordId of used) {
        if (newWords.has(wordId) && !introduced.has(wordId) && !warnedEarly.has(wordId)) {
          warnedEarly.add(wordId);
          warn(
            file,
            path,
            'used-before-introduced',
            `new word "${wordId}" is used here before any step introduces it`,
          );
        }
      }
    });

    quest.newWords.forEach((wordId, index) => {
      if (!practised.has(wordId)) {
        error(
          file,
          `newWords[${index}]`,
          'new-word-not-practised',
          `new word "${wordId}" is not practised by any task in this quest`,
        );
      }
      if (!introduced.has(wordId)) {
        error(
          file,
          `newWords[${index}]`,
          'new-word-not-introduced',
          `new word "${wordId}" is not in the "introduces" list of any step`,
        );
      }
    });

    // rewards
    quest.rewards.forEach((reward, index) => {
      const path = `rewards[${index}]`;
      if (reward.kind === 'tool_card' && grammarComplete && !toolCardIds.has(reward.grammarId)) {
        error(
          file,
          `${path}.grammarId`,
          'unknown-grammar',
          `tool card "${reward.grammarId}" is not in content/grammar/powers.json`,
        );
      }
      if (reward.kind === 'grammar_power' && grammarComplete && !powerIds.has(reward.powerId)) {
        error(
          file,
          `${path}.powerId`,
          'unknown-grammar',
          `grammar power "${reward.powerId}" is not in content/grammar/powers.json`,
        );
      }
      if (reward.kind === 'postcard' && postcardsComplete && !postcardIds.has(reward.postcardId)) {
        error(
          file,
          `${path}.postcardId`,
          'unknown-postcard',
          `postcard "${reward.postcardId}" does not exist`,
        );
      }
      if (
        reward.kind === 'friend' &&
        zone.zone &&
        !zone.zone.data.characters.some((c) => c.id === reward.characterId)
      ) {
        error(
          file,
          `${path}.characterId`,
          'unknown-speaker',
          `character "${reward.characterId}" is not in ${zone.zone.file}`,
        );
      }
    });
  }

  function checkLetterRef(file: string, path: string, letterId: string) {
    if (lettersComplete && !letterById.has(letterId)) {
      error(file, path, 'unknown-letter', `letter "${letterId}" does not exist`);
    }
  }

  function checkTask(
    file: string,
    path: string,
    task: Task,
    checkSpeaker: (file: string, path: string, speaker: string) => void,
  ) {
    task.words.forEach((wordId, i) => checkWord(file, `${path}.words[${i}]`, wordId));
    if (task.prompt) {
      checkSpeaker(file, `${path}.prompt.speaker`, task.prompt.speaker);
      checkAsset(file, `${path}.prompt.audio`, task.prompt.audio);
    }

    if ('options' in task) {
      if (!task.options.some((option) => option.correct)) {
        error(
          file,
          `${path}.options`,
          'options-correct',
          'at least one option must have "correct": true',
        );
      }
      if (task.options.every((option) => option.correct)) {
        warn(
          file,
          `${path}.options`,
          'options-correct',
          'every option is correct, so the player cannot make a mistake',
        );
      }
      task.options.forEach((option, i) => {
        if ('image' in option) checkAsset(file, `${path}.options[${i}].image`, option.image);
      });
    }

    switch (task.type) {
      case 'name_object':
        checkWord(file, `${path}.word`, task.word);
        break;
      case 'read_choose':
        if (task.letter !== undefined) checkLetterRef(file, `${path}.letter`, task.letter);
        break;
      case 'say_repeat': {
        const model = normalizeText(task.say.es);
        if (!task.answer.some((accepted) => normalizeText(accepted) === model)) {
          error(
            file,
            `${path}.answer`,
            'answer-model',
            'the accepted answers must include the "say" text',
          );
        }
        checkAsset(file, `${path}.say.audio`, task.say.audio);
        break;
      }
      case 'build_sentence':
        task.answer.forEach((accepted, i) => {
          // Both forms of address need their tiles.
          const forms = (['m', 'f'] as const).map((addressForm) =>
            renderSpanish(accepted, { playerName: '', addressForm }),
          );
          if (!forms.every((form) => tilesCanFormAnswer(task.tiles, form))) {
            error(
              file,
              `${path}.answer[${i}]`,
              'tiles-form-answer',
              `the tiles cannot form the answer "${accepted}"`,
            );
          }
        });
        break;
      case 'match_pairs':
        task.pairs.forEach((wordId, i) => {
          checkWord(file, `${path}.pairs[${i}]`, wordId);
          if (task.matchWith === 'image' && wordHasImage.get(wordId) === false) {
            error(
              file,
              `${path}.pairs[${i}]`,
              'pair-needs-image',
              `word "${wordId}" has no image, so it cannot be matched with a picture`,
            );
          }
        });
        if (new Set(task.pairs).size !== task.pairs.length) {
          error(file, `${path}.pairs`, 'duplicate-id', 'a word is used twice in "pairs"');
        }
        break;
      case 'pay_coins':
        if (task.wallet && !canPay(task.wallet, task.priceCents)) {
          error(
            file,
            `${path}.wallet`,
            'cannot-pay',
            `the coins in "wallet" cannot make the exact price of ${task.priceCents} cents`,
          );
        }
        break;
      default:
        break;
    }
  }

  function checkLetter(zone: ZoneBundle, sourced: Sourced<Letter>, characters: Set<string>) {
    const { file, data: letter } = sourced;
    checkFileId(file, letter.id, 'letter');
    checkZoneField(file, letter.id, letter.zone, zone.dirZone);
    checkAsset(file, 'audio', letter.audio);
    if (zone.zone && !characters.has(letter.from)) {
      error(
        file,
        'from',
        'unknown-speaker',
        `character "${letter.from}" is not in ${zone.zone.file}`,
      );
    }

    // Each line in both address forms, as tokens. The player's name is one token.
    const NAME = 'playername';
    const renderings = letter.lines.flatMap((line) =>
      (['m', 'f'] as const).map((addressForm) =>
        tokens(renderSpanish(line.es, { playerName: NAME, addressForm })),
      ),
    );
    const covered = renderings.map((line) => line.map((token) => token === NAME));

    const seenGloss = new Set<string>();
    letter.glosses.forEach((gloss, index) => {
      const path = `glosses[${index}]`;
      const needle = tokens(gloss.text);
      const key = needle.join(' ');
      if (seenGloss.has(key))
        error(file, `${path}.text`, 'duplicate-id', `"${gloss.text}" has two glosses`);
      seenGloss.add(key);
      if (gloss.word !== undefined) checkWord(file, `${path}.word`, gloss.word);
      let found = false;
      renderings.forEach((line, lineIndex) => {
        for (const start of containsSequence(line, needle)) {
          found = true;
          const flags = covered[lineIndex];
          if (flags) needle.forEach((_, offset) => (flags[start + offset] = true));
        }
      });
      if (!found) {
        error(
          file,
          `${path}.text`,
          'gloss-not-in-letter',
          `"${gloss.text}" does not appear in the letter`,
        );
      }
    });

    const missing = new Set<string>();
    renderings.forEach((line, lineIndex) => {
      line.forEach((token, at) => {
        if (covered[lineIndex]?.[at] !== true) missing.add(token);
      });
    });
    if (missing.size > 0) {
      warn(
        file,
        'glosses',
        'gloss-missing',
        `no gloss for: ${[...missing].join(', ')} (the player cannot tap these words to see the meaning)`,
      );
    }
  }

  function detectRequireCycles() {
    const requires = new Map<string, { file: string; ids: string[] }>();
    for (const zone of bundle.zones) {
      for (const entry of zone.zone?.data.quests ?? []) {
        requires.set(entry.id, { file: zone.zone?.file ?? '', ids: entry.requires });
      }
      for (const quest of zone.quests) {
        requires.set(quest.data.id, { file: quest.file, ids: quest.data.requires });
      }
    }
    const state = new Map<string, 'visiting' | 'done'>();
    const reported = new Set<string>();
    const visit = (questId: string, trail: string[]): void => {
      const current = state.get(questId);
      if (current === 'done') return;
      if (current === 'visiting') {
        const cycle = [...trail.slice(trail.indexOf(questId)), questId];
        const key = [...cycle].sort().join('|');
        if (!reported.has(key)) {
          reported.add(key);
          error(
            requires.get(questId)?.file ?? '',
            'requires',
            'requires-cycle',
            `quests require each other in a circle: ${cycle.join(' -> ')}`,
          );
        }
        return;
      }
      state.set(questId, 'visiting');
      for (const next of requires.get(questId)?.ids ?? []) {
        if (next !== questId && requires.has(next)) visit(next, [...trail, questId]);
      }
      state.set(questId, 'done');
    };
    for (const questId of requires.keys()) visit(questId, []);
  }
}

/** true if some of the coins add up to exactly the price (each coin used once). */
export function canPay(wallet: readonly number[], priceCents: number): boolean {
  const reachable = new Set<number>([0]);
  for (const coin of wallet) {
    for (const sum of [...reachable]) {
      if (sum + coin <= priceCents) reachable.add(sum + coin);
    }
  }
  return reachable.has(priceCents);
}

// ---------------------------------------------------------------------------
// Summary (used by the check script)
// ---------------------------------------------------------------------------

export interface ContentSummary {
  zones: number;
  words: number;
  questsReady: number;
  questsPlanned: number;
  steps: number;
  tasksByType: Record<string, number>;
  letters: number;
  postcards: number;
  grammarPowers: number;
  toolCards: number;
  filesReviewed: number;
  filesNotReviewed: number;
}

export function summarizeContent(bundle: ContentBundle): ContentSummary {
  const summary: ContentSummary = {
    zones: bundle.zones.length,
    words: 0,
    questsReady: 0,
    questsPlanned: 0,
    steps: 0,
    tasksByType: {},
    letters: 0,
    postcards: 0,
    grammarPowers: bundle.grammar?.data.powers.length ?? 0,
    toolCards: bundle.grammar?.data.toolCards.length ?? 0,
    filesReviewed: 0,
    filesNotReviewed: 0,
  };
  const countReview = (review: 'reviewed' | 'not_reviewed') => {
    if (review === 'reviewed') summary.filesReviewed += 1;
    else summary.filesNotReviewed += 1;
  };
  if (bundle.grammar) countReview(bundle.grammar.data.review);
  if (bundle.lantern) countReview(bundle.lantern.data.review);
  if (bundle.messages) countReview(bundle.messages.data.review);
  if (bundle.talk) countReview(bundle.talk.data.review);
  if (bundle.workshop) countReview(bundle.workshop.data.review);
  if (bundle.player) countReview(bundle.player.data.review);
  if (bundle.progress) countReview(bundle.progress.data.review);
  if (bundle.echo) countReview(bundle.echo.data.review);
  if (bundle.recaps) countReview(bundle.recaps.data.review);
  if (bundle.opening) countReview(bundle.opening.data.review);
  if (bundle.village) countReview(bundle.village.data.review);
  if (bundle.challenge) countReview(bundle.challenge.data.review);
  if (bundle.packText) countReview(bundle.packText.data.review);
  for (const zone of bundle.zones) {
    if (zone.zone) {
      countReview(zone.zone.data.review);
      const fileIds = new Set(zone.quests.map((q) => q.data.id));
      summary.questsPlanned += zone.zone.data.quests.filter((q) => !fileIds.has(q.id)).length;
    }
    if (zone.words) {
      countReview(zone.words.data.review);
      summary.words += zone.words.data.words.length;
    }
    summary.questsReady += zone.quests.length;
    for (const { data } of zone.quests) {
      countReview(data.review);
      summary.steps += data.steps.length;
      for (const step of data.steps) {
        if (isTask(step)) {
          summary.tasksByType[step.type] = (summary.tasksByType[step.type] ?? 0) + 1;
        }
      }
    }
    summary.letters += zone.letters.length;
    summary.postcards += zone.postcards.length;
    for (const { data } of [...zone.letters, ...zone.postcards]) countReview(data.review);
  }
  return summary;
}
