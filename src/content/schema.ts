/**
 * Zod schemas for every content file in `content/`. Browser-safe (no node imports).
 *
 * These schemas check the shape of ONE file. Checks that need more than one
 * object (does this word id exist? can these tiles form the answer?) are in
 * `validate.ts`. The guide for content authors is `docs/content-schema.md`.
 */
import { z } from 'zod';
import { PLACE_IDS, RESIDENT_IDS } from '../village/plan';
import { templateErrors } from './template';

// ---------------------------------------------------------------------------
// Ids
// ---------------------------------------------------------------------------

const SLUG = '[a-z0-9]+(?:-[a-z0-9]+)*';
const ZONE = 'z[1-9]\\d*';
/**
 * Quest code: p = prologue, q1..qN = main quest, boss = final event, c1..cN = culture lesson,
 * f1..fN = favour (a side quest).
 */
const QUEST_CODE = '(?:p|q[1-9]\\d*|boss|c[1-9]\\d*|f[1-9]\\d*|v[1-9]\\d*)';

export const ID_PATTERNS = {
  /** `z1` */
  zoneKey: new RegExp(`^${ZONE}$`),
  /** `z1.la-mesa` */
  wordId: new RegExp(`^${ZONE}\\.${SLUG}$`),
  /** `z1.p-llegada`, `z1.q1-plaza`, `z1.boss-fiesta`, `z1.c1-meninas` */
  questId: new RegExp(`^${ZONE}\\.${QUEST_CODE}-${SLUG}$`),
  /** `z1.p.s1`, `z1.q1.s8.2` (second task of plan step 8) */
  stepId: new RegExp(`^${ZONE}\\.${QUEST_CODE}\\.s\\d+(?:\\.[1-9]\\d*)?$`),
  /** `z1.letter-rosa-01` */
  letterId: new RegExp(`^${ZONE}\\.letter-${SLUG}$`),
  /** `z1.postcard-plaza` */
  postcardId: new RegExp(`^${ZONE}\\.postcard-${SLUG}$`),
  /** `javi`, `la-voz`, `tu-usted`, `villaluz` */
  slug: new RegExp(`^${SLUG}$`),
  /** `casa.hall`, `hall.mesa` (slugs joined by dots) */
  dottedSlug: new RegExp(`^${SLUG}(?:\\.${SLUG})*$`),
  imagePath: /^art\/[a-z0-9][a-z0-9/_-]*\.(?:svg|png|webp|avif|jpg)$/,
  audioPath: /^audio\/[a-z0-9][a-z0-9/_-]*\.(?:mp3|ogg|m4a|wav)$/,
} as const;

/** `z1.p-llegada` -> 1. Works for every id that starts with a zone key. */
export function zoneOfId(id: string): number | undefined {
  const match = /^z([1-9]\d*)\./.exec(id);
  return match?.[1] === undefined ? undefined : Number(match[1]);
}

/** `z1.q1-plaza` -> `z1.q1.` (every step id of that quest starts with this). */
export function stepPrefixForQuest(questId: string): string | undefined {
  const match = new RegExp(`^(${ZONE})\\.(${QUEST_CODE})-`).exec(questId);
  return match ? `${match[1]}.${match[2]}.` : undefined;
}

/** `z1.c1-meninas` -> true. Culture lessons use the quest code c1, c2, ... */
export function isCultureQuestId(questId: string): boolean {
  return new RegExp(`^${ZONE}\\.c[1-9]\\d*-`).test(questId);
}

/** `z1.f1-recado` -> true. Favours (side quests) use the quest code f1, f2, ... */
export function isSideQuestId(questId: string): boolean {
  return new RegExp(`^${ZONE}\\.f[1-9]\\d*-`).test(questId);
}

/** A word pack: `z2.v1-comida`. */
export function isPackQuestId(questId: string): boolean {
  return new RegExp(`^${ZONE}\\.v[1-9]\\d*-`).test(questId);
}

const id = (pattern: RegExp, example: string) =>
  z.string().regex(pattern, `must look like "${example}"`);

export const WordIdSchema = id(ID_PATTERNS.wordId, 'z1.la-mesa');
export const QuestIdSchema = id(ID_PATTERNS.questId, 'z1.q1-plaza');
export const StepIdSchema = id(ID_PATTERNS.stepId, 'z1.p.s1');
export const LetterIdSchema = id(ID_PATTERNS.letterId, 'z1.letter-rosa-01');
export const PostcardIdSchema = id(ID_PATTERNS.postcardId, 'z1.postcard-plaza');
/** Characters, places, regions, grammar powers, tool cards. */
export const SlugSchema = id(ID_PATTERNS.slug, 'la-voz');
/** Scenes and scene objects: `casa.hall`, `hall.mesa`. */
export const SceneIdSchema = id(ID_PATTERNS.dottedSlug, 'casa.hall');
export const ImagePathSchema = id(ID_PATTERNS.imagePath, 'art/objects/mesa.svg');
export const AudioPathSchema = id(ID_PATTERNS.audioPath, 'audio/z1/la-mesa.mp3');

// ---------------------------------------------------------------------------
// Text
// ---------------------------------------------------------------------------

function count(text: string, char: string): number {
  return text.split(char).length - 1;
}

const baseText = z
  .string()
  .min(1, 'must not be empty')
  .refine((s) => s === s.trim(), 'must not start or end with a space')
  .refine((s) => s === s.normalize('NFC'), 'must use precomposed (NFC) accented letters');

/**
 * Spanish text shown or spoken in the game. May hold {playerName} and
 * {g:masculine|feminine}. Question and exclamation marks must come in pairs.
 */
export const SpanishTextSchema = baseText.superRefine((text, ctx) => {
  for (const message of templateErrors(text, 'es')) ctx.addIssue({ code: 'custom', message });
  if (count(text, '¿') !== count(text, '?')) {
    ctx.addIssue({ code: 'custom', message: 'every "?" needs an opening "¿" (and the reverse)' });
  }
  if (count(text, '¡') !== count(text, '!')) {
    ctx.addIssue({ code: 'custom', message: 'every "!" needs an opening "¡" (and the reverse)' });
  }
});

/** English text (hints, narration, interface). May hold {playerName} and {newWordCount}. */
export const EnglishTextSchema = baseText.superRefine((text, ctx) => {
  for (const message of templateErrors(text, 'en')) ctx.addIssue({ code: 'custom', message });
});

/** One word tile for build_sentence. A tile can be part of a sentence, e.g. "¿Y". */
export const TileSchema = baseText.refine((s) => !/[{}]/.test(s), 'tiles cannot hold placeholders');

export const LocalizedSchema = z.strictObject({ es: SpanishTextSchema, en: EnglishTextSchema });

/** Native-speaker review status. Every content file carries it. */
export const ReviewStatusSchema = z.enum(['not_reviewed', 'reviewed']);

const zoneNumber = z.number().int().min(1);

// ---------------------------------------------------------------------------
// Words
// ---------------------------------------------------------------------------

export const PartOfSpeechSchema = z.enum(['noun', 'verb', 'adj', 'chunk', 'number', 'other']);

export const WordSchema = z
  .strictObject({
    id: WordIdSchema,
    /** With the article for nouns: "la mesa". */
    es: SpanishTextSchema,
    en: EnglishTextSchema,
    gender: z.enum(['m', 'f']).optional(),
    partOfSpeech: PartOfSpeechSchema,
    image: ImagePathSchema.optional(),
    audio: AudioPathSchema.optional(),
    /** Other accepted answers when the player must produce this word. */
    alternatives: z.array(SpanishTextSchema).optional(),
    zone: zoneNumber,
    tags: z.array(SlugSchema),
    /** Core words count for the zone unlock rule (80% Known). Default: true. */
    core: z.boolean().default(true),
    /** Short English note for the word card, e.g. an unusual gender. */
    note: EnglishTextSchema.optional(),
  })
  .refine((w) => w.partOfSpeech !== 'noun' || w.gender !== undefined, {
    message: 'a noun needs a gender ("m" or "f")',
    path: ['gender'],
  });

export const WordsFileSchema = z.strictObject({
  review: ReviewStatusSchema,
  zone: zoneNumber,
  words: z.array(WordSchema).min(1),
});

// ---------------------------------------------------------------------------
// Lines and steps
// ---------------------------------------------------------------------------

const lineFields = {
  /** Character id from the zone file: "javi". */
  speaker: SlugSchema,
  es: SpanishTextSchema,
  en: EnglishTextSchema,
  /** true = no text is shown; the player only hears the line. Captions stay available. */
  audioOnly: z.boolean().optional(),
  audio: AudioPathSchema.optional(),
};

/** A spoken line, used as the `prompt` of a task. */
export const LineSchema = z.strictObject(lineFields);

const stepFields = {
  id: StepIdSchema,
  /** Scene to show from this step on, e.g. "casa.hall". */
  scene: SceneIdSchema.optional(),
  /**
   * New words that the player meets for the first time on this step. The game
   * shows a word card (picture, audio, text) for each one. Maximum 3 per step.
   */
  introduces: z.array(WordIdSchema).optional(),
};

/** A character says something. No answer is needed. */
export const LineStepSchema = z.strictObject({
  kind: z.literal('line'),
  ...stepFields,
  ...lineFields,
  /** Known words in this line (for tap-to-see-meaning). */
  words: z.array(WordIdSchema).optional(),
});

/** Narration in English (Zone 1). `es` is for later zones. */
export const NarrationStepSchema = z.strictObject({
  kind: z.literal('narration'),
  ...stepFields,
  en: EnglishTextSchema,
  es: SpanishTextSchema.optional(),
});

/** A short grammar or culture note. Can open a tool card in the journal. */
export const NoteStepSchema = z.strictObject({
  kind: z.literal('note'),
  ...stepFields,
  en: EnglishTextSchema,
  /** Tool card id from content/grammar/powers.json. */
  toolCard: SlugSchema.optional(),
});

/** Shows a letter from content/zones/zoneN/letters/. */
export const LetterStepSchema = z.strictObject({
  kind: z.literal('letter'),
  ...stepFields,
  letter: LetterIdSchema,
});

/** Asks the player for a setting that the content needs. */
export const SettingStepSchema = z
  .strictObject({
    kind: z.literal('setting'),
    ...stepFields,
    setting: z.enum(['playerName', 'addressForm']),
    /** The question, in English. */
    en: EnglishTextSchema,
    /** addressForm only: one option for "m" and one for "f", with example words. */
    options: z
      .array(
        z.strictObject({
          value: z.enum(['m', 'f']),
          examples: z.array(SpanishTextSchema).min(1),
          /** What the choice means, for a player who knows no Spanish yet. */
          en: EnglishTextSchema.optional(),
        }),
      )
      .optional(),
  })
  .superRefine((step, ctx) => {
    if (step.setting === 'addressForm') {
      const values = (step.options ?? []).map((o) => o.value).sort();
      if (values.length !== 2 || values[0] !== 'f' || values[1] !== 'm') {
        ctx.addIssue({
          code: 'custom',
          path: ['options'],
          message: 'the addressForm setting needs exactly two options: "m" and "f"',
        });
      }
    } else if (step.options !== undefined) {
      ctx.addIssue({
        code: 'custom',
        path: ['options'],
        message: 'only the addressForm setting has options',
      });
    }
  });

/** End-of-session summary. `en` may hold {newWordCount}. */
export const SummaryStepSchema = z.strictObject({
  kind: z.literal('summary'),
  ...stepFields,
  en: EnglishTextSchema,
});

// ---------------------------------------------------------------------------
// Tasks
// ---------------------------------------------------------------------------

export const TASK_TYPES = [
  'name_object',
  'listen_choose',
  'listen_type',
  'read_choose',
  'read_find',
  'say_repeat',
  'dialogue_choice',
  'fill_gap',
  'build_sentence',
  'match_pairs',
  'pay_coins',
  'free_write',
] as const;
export const TaskTypeSchema = z.enum(TASK_TYPES);

const taskFields = {
  kind: z.literal('task'),
  ...stepFields,
  /** Words this task practises (for spaced repetition). */
  words: z.array(WordIdSchema),
  /** One short English instruction. The plan allows 3 short lines per screen. */
  instruction: EnglishTextSchema.max(120).optional(),
  /** The same instruction in Spanish. Required in zones whose `instructions` is not "en". */
  instructionEs: SpanishTextSchema.max(120).optional(),
  /** English hint shown after a mistake. */
  hint: EnglishTextSchema.optional(),
  /**
   * true = this task is part of the quest's final check. If no task in a quest
   * has `check`, all tasks count for `passAccuracy`.
   */
  check: z.boolean().optional(),
};

/** Accepted answers for typed or spoken tasks. The first one is shown as the model answer. */
const answer = z.array(SpanishTextSchema).min(1);

/** An answer option. It needs text (es or en) or a picture. A picture needs `en` as alt text. */
export const ChoiceOptionSchema = z
  .strictObject({
    es: SpanishTextSchema.optional(),
    en: EnglishTextSchema.optional(),
    image: ImagePathSchema.optional(),
    correct: z.boolean(),
  })
  .refine((o) => o.es !== undefined || o.en !== undefined, {
    message: 'an option needs "es" or "en" (a picture option needs "en" as its description)',
  });

/** An option the player says aloud: Spanish is required. */
export const SpokenOptionSchema = z.strictObject({
  es: SpanishTextSchema,
  en: EnglishTextSchema.optional(),
  correct: z.boolean(),
});

/** Says or types the name of an object in the scene. Accepted answers come from the word. */
export const NameObjectTaskSchema = z.strictObject({
  ...taskFields,
  type: z.literal('name_object'),
  prompt: LineSchema.optional(),
  /** The word to produce. Its `es` and `alternatives` are the accepted answers. */
  word: WordIdSchema,
  /** The object in the scene, e.g. "hall.mesa". */
  objectId: SceneIdSchema,
});

/** Hears audio, chooses the correct picture or text. */
export const ListenChooseTaskSchema = z.strictObject({
  ...taskFields,
  type: z.literal('listen_choose'),
  prompt: LineSchema,
  options: z.array(ChoiceOptionSchema).min(2),
});

/** Hears audio, types what was said (dictation). */
export const ListenTypeTaskSchema = z.strictObject({
  ...taskFields,
  type: z.literal('listen_type'),
  prompt: LineSchema,
  answer,
});

/** Reads a line or a letter, chooses an answer or an action. */
export const ReadChooseTaskSchema = z
  .strictObject({
    ...taskFields,
    type: z.literal('read_choose'),
    /** The text to read: a line ... */
    prompt: LineSchema.optional(),
    /** ... or a letter. */
    letter: LetterIdSchema.optional(),
    question: z.strictObject({ en: EnglishTextSchema, es: SpanishTextSchema.optional() }),
    options: z.array(ChoiceOptionSchema).min(2),
  })
  .refine((t) => t.prompt !== undefined || t.letter !== undefined, {
    message: 'read_choose needs something to read: "prompt" or "letter"',
  });

/** Reads an instruction (a sign, a list, a note), taps the correct place in the scene. */
export const ReadFindTaskSchema = z.strictObject({
  ...taskFields,
  type: z.literal('read_find'),
  prompt: LineSchema.optional(),
  /** The written text to read. */
  text: LocalizedSchema,
  /** The correct scene object. */
  target: SceneIdSchema,
  /** Other scene objects the player can tap. Empty = every object in the scene. */
  distractors: z.array(SceneIdSchema).optional(),
});

/** Repeats a line. `say` is the model; `prompt` is the character line before it. */
export const SayRepeatTaskSchema = z.strictObject({
  ...taskFields,
  type: z.literal('say_repeat'),
  prompt: LineSchema.optional(),
  say: z.strictObject({
    es: SpanishTextSchema,
    en: EnglishTextSchema,
    audio: AudioPathSchema.optional(),
  }),
  answer,
});

/** Chooses (by tap or voice) what to say in a conversation. */
export const DialogueChoiceTaskSchema = z.strictObject({
  ...taskFields,
  type: z.literal('dialogue_choice'),
  prompt: LineSchema,
  options: z.array(SpokenOptionSchema).min(2),
});

/** Types the missing word in a chunk. `text` holds exactly one gap: "___". */
export const FillGapTaskSchema = z.strictObject({
  ...taskFields,
  type: z.literal('fill_gap'),
  prompt: LineSchema.optional(),
  text: SpanishTextSchema.refine((s) => s.split('___').length === 2 && !/_{4,}/.test(s), {
    message: 'must hold exactly one gap, written as three underscores: ___',
  }),
  /** English meaning of the full sentence. */
  en: EnglishTextSchema,
  /** Accepted words for the gap. Use "{playerName}" when the gap is the player's name. */
  answer,
});

/** Puts word tiles in the correct order. */
export const BuildSentenceTaskSchema = z.strictObject({
  ...taskFields,
  type: z.literal('build_sentence'),
  prompt: LineSchema.optional(),
  /** Tiles in any order (the game shuffles them). Extra tiles are distractors. */
  tiles: z.array(TileSchema).min(2),
  /** Full accepted sentences, with punctuation. */
  answer,
  en: EnglishTextSchema,
});

/** Matches Spanish words to their picture, audio or English meaning. */
export const MatchPairsTaskSchema = z.strictObject({
  ...taskFields,
  type: z.literal('match_pairs'),
  prompt: LineSchema.optional(),
  matchWith: z.enum(['image', 'audio', 'en']),
  pairs: z.array(WordIdSchema).min(2).max(8),
});

/** Hears or reads a price, pays with coins. */
export const PayCoinsTaskSchema = z.strictObject({
  ...taskFields,
  type: z.literal('pay_coins'),
  /** The line that gives the price. Use audioOnly for listening. */
  prompt: LineSchema,
  /** Price in euro cents: 150 = 1,50 €. */
  priceCents: z.number().int().min(1),
  /** Coins the player holds, in cents. Default: the engine gives a standard set. */
  wallet: z.array(z.number().int().min(1)).min(1).optional(),
});

/** Writes freely in the journal or a letter (checked in Phase 4). */
export const FreeWriteTaskSchema = z.strictObject({
  ...taskFields,
  type: z.literal('free_write'),
  prompt: LineSchema.optional(),
  /** Spanish text that starts the entry, e.g. a greeting. */
  starter: SpanishTextSchema.optional(),
  minWords: z.number().int().min(1).optional(),
});

export const TaskSchema = z.discriminatedUnion('type', [
  NameObjectTaskSchema,
  ListenChooseTaskSchema,
  ListenTypeTaskSchema,
  ReadChooseTaskSchema,
  ReadFindTaskSchema,
  SayRepeatTaskSchema,
  DialogueChoiceTaskSchema,
  FillGapTaskSchema,
  BuildSentenceTaskSchema,
  MatchPairsTaskSchema,
  PayCoinsTaskSchema,
  FreeWriteTaskSchema,
]);

/** One step of a quest. Discriminated on `kind`; tasks also on `type`. */
export const StepSchema = z.discriminatedUnion('kind', [
  LineStepSchema,
  NarrationStepSchema,
  NoteStepSchema,
  LetterStepSchema,
  SettingStepSchema,
  SummaryStepSchema,
  TaskSchema,
]);

// ---------------------------------------------------------------------------
// Rewards and quests
// ---------------------------------------------------------------------------

export const RewardSchema = z.discriminatedUnion('kind', [
  z.strictObject({ kind: z.literal('restore_place'), placeId: SceneIdSchema }),
  z.strictObject({ kind: z.literal('open_room'), roomId: SceneIdSchema }),
  z.strictObject({ kind: z.literal('map_piece'), regionId: SlugSchema }),
  z.strictObject({ kind: z.literal('postcard'), postcardId: PostcardIdSchema }),
  z.strictObject({ kind: z.literal('tool_card'), grammarId: SlugSchema }),
  z.strictObject({ kind: z.literal('grammar_power'), powerId: SlugSchema }),
  z.strictObject({ kind: z.literal('friend'), characterId: SlugSchema }),
]);

/** Only for culture lessons. Every fact needs a reliable source. */
export const CultureSchema = z.strictObject({
  person: z.string().min(1),
  rights: z.enum(['public_domain', 'describe_only', 'new_recordings']),
  sources: z.array(z.url()).min(1, 'a culture lesson needs at least one source'),
});

export const QuestSchema = z.strictObject({
  review: ReviewStatusSchema,
  id: QuestIdSchema,
  zone: zoneNumber,
  title: LocalizedSchema,
  /** Place id, e.g. "plaza". */
  place: SlugSchema,
  /** Planned play time. */
  minutes: z.number().int().min(1).optional(),
  /** Quest ids that must be complete. */
  requires: z.array(QuestIdSchema),
  /** Words that this quest adds to the review queue. */
  newWords: z.array(WordIdSchema),
  steps: z.array(StepSchema).min(1),
  /** Share of correct answers needed on the final task set: 0.7 = 70%. */
  passAccuracy: z.number().min(0).max(1),
  culture: CultureSchema.optional(),
  rewards: z.array(RewardSchema),
});

// ---------------------------------------------------------------------------
// Zone file
// ---------------------------------------------------------------------------

/** When the NEXT zone opens. All three conditions must be true. */
export const ZoneUnlockRuleSchema = z.strictObject({
  /** The zone the player must finish. */
  zone: zoneNumber,
  bossQuest: QuestIdSchema,
  /** Share of the zone's core words that must be Known or Mastered: 0.8. */
  minKnownShare: z.number().min(0).max(1),
  /** Quest id of the listening check. null = not decided yet (gives a warning). */
  listeningCheck: QuestIdSchema.nullable(),
});

export const CharacterSchema = z.strictObject({
  id: SlugSchema,
  name: z.string().min(1),
  /** "person" speaks in the story. "object" is a thing with a voice, e.g. the old radio. */
  kind: z.enum(['person', 'object']),
  role: z.strictObject({ en: EnglishTextSchema, es: SpanishTextSchema.optional() }),
});

export const ZoneQuestEntrySchema = z.strictObject({
  id: QuestIdSchema,
  /**
   * "side" = a favour: optional, free play, not needed for the boss or the next zone.
   * "pack" = a word pack (content/zones/zoneN/packs/). The loader adds the entry.
   */
  kind: z.enum(['prologue', 'main', 'boss', 'culture', 'side', 'pack']),
  title: LocalizedSchema,
  place: SlugSchema,
  requires: z.array(QuestIdSchema),
  /** "ready" = the quest file exists. "planned" = only listed here. */
  status: z.enum(['planned', 'ready']),
});

/** A guided journal page: a task, a Spanish start and an example. Free text, not checked (Phase 4 adds feedback). */
export const JournalPromptSchema = z.strictObject({
  id: SlugSchema,
  /** The page opens when this quest is complete. */
  after: QuestIdSchema,
  /** What to write, in English. */
  en: EnglishTextSchema.max(120),
  /** The first words of the entry. */
  starter: SpanishTextSchema,
  /** A short model entry. */
  example: SpanishTextSchema,
  /** Words that help. Shown with their meaning. */
  words: z.array(WordIdSchema),
});

/** A letter the player writes to a character, who writes back (Phase 4). */
export const LetterPromptSchema = JournalPromptSchema.extend({
  /** Character id from the zone's "characters" list. */
  to: SlugSchema,
});

export const InstructionModeSchema = z.enum(['en', 'es_on_tap', 'es']);
export type InstructionMode = z.infer<typeof InstructionModeSchema>;

export const ZoneFileSchema = z.strictObject({
  review: ReviewStatusSchema,
  /** `z1` */
  id: id(ID_PATTERNS.zoneKey, 'z1'),
  zone: zoneNumber,
  name: LocalizedSchema,
  cefr: z.enum(['A1', 'A2', 'B1', 'B2', 'C1', 'C2']),
  description: EnglishTextSchema,
  characters: z.array(CharacterSchema),
  /** In play order. */
  quests: z.array(ZoneQuestEntrySchema).min(1),
  unlock: ZoneUnlockRuleSchema,
  /** Guided journal pages, in order. */
  journal: z.array(JournalPromptSchema).optional(),
  /** Letters to characters. Shown only when writing feedback is on (Phase 4). */
  letterPrompts: z.array(LetterPromptSchema).optional(),
  /**
   * Language of task instructions. "en" (default): English. "es_on_tap": Spanish,
   * and a tap shows the English. "es": Spanish only.
   */
  instructions: InstructionModeSchema.optional(),
});

// ---------------------------------------------------------------------------
// Letters and postcards
// ---------------------------------------------------------------------------

/** Meaning of one word or phrase in a letter (tap to see it). */
export const GlossSchema = z.strictObject({
  /** The word or phrase as it appears in the letter. No placeholders. */
  text: baseText.refine((s) => !/[{}]/.test(s), 'a gloss cannot hold placeholders'),
  en: EnglishTextSchema,
  /** Word id, if this is a vocabulary word. A tap is then recorded as a lookup. */
  word: WordIdSchema.optional(),
});

export const LetterSchema = z.strictObject({
  review: ReviewStatusSchema,
  id: LetterIdSchema,
  zone: zoneNumber,
  /** Character id of the writer. */
  from: SlugSchema,
  title: z.strictObject({ en: EnglishTextSchema, es: SpanishTextSchema.optional() }),
  /** The letter, line by line. */
  lines: z.array(LocalizedSchema).min(1),
  glosses: z.array(GlossSchema),
  audio: AudioPathSchema.optional(),
});

export const PostcardSchema = z.strictObject({
  review: ReviewStatusSchema,
  id: PostcardIdSchema,
  zone: zoneNumber,
  title: LocalizedSchema,
  /** One short fact about culture, history or geography. */
  fact: z.strictObject({ en: EnglishTextSchema, es: SpanishTextSchema.optional() }),
  image: ImagePathSchema.optional(),
  /** URLs of reliable sources for the fact. */
  sources: z.array(z.url()).min(1, 'a postcard needs at least one source'),
});

// ---------------------------------------------------------------------------
// Grammar powers and tool cards
// ---------------------------------------------------------------------------

export const GrammarPowerSchema = z.strictObject({
  id: SlugSchema,
  name: LocalizedSchema,
  /** The grammar point, in English. */
  grammar: EnglishTextSchema,
  /** Zone where the power opens. */
  zone: zoneNumber,
  /** Only if the power opens in two parts (El Deseo: starts in Zone 4, full in Zone 5). */
  fullZone: zoneNumber.optional(),
  /** What the power does in the game. */
  description: EnglishTextSchema,
});

/** A tool card explains one pattern on one screen with 3 examples. */
export const ToolCardSchema = z
  .strictObject({
    id: SlugSchema,
    title: z.strictObject({ en: EnglishTextSchema, es: SpanishTextSchema.optional() }),
    /** The grammar power this card belongs to. */
    power: SlugSchema,
    zone: zoneNumber,
    /** "planned" = a stub; the examples are not written yet. */
    status: z.enum(['planned', 'ready']),
    /** The explanation, in English. */
    summary: EnglishTextSchema.optional(),
    examples: z.array(LocalizedSchema).max(3).optional(),
  })
  .superRefine((card, ctx) => {
    if (card.status !== 'ready') return;
    if (card.summary === undefined) {
      ctx.addIssue({
        code: 'custom',
        path: ['summary'],
        message: 'a ready tool card needs a summary',
      });
    }
    if (card.examples?.length !== 3) {
      ctx.addIssue({
        code: 'custom',
        path: ['examples'],
        message: 'a ready tool card needs exactly 3 examples',
      });
    }
  });

export const GrammarFileSchema = z.strictObject({
  review: ReviewStatusSchema,
  powers: z.array(GrammarPowerSchema).min(1),
  toolCards: z.array(ToolCardSchema),
});

// ---------------------------------------------------------------------------
// El Pozo de los Ecos (the dictation game)
// ---------------------------------------------------------------------------

/** The well of echoes: its name and one line of help. The rounds are built from the quests. */
export const EchoFileSchema = z.strictObject({
  review: ReviewStatusSchema,
  title: LocalizedSchema,
  /** What the game is, in one short English sentence. */
  help: EnglishTextSchema.max(140),
});

// ---------------------------------------------------------------------------
// The story page in Rosa's book
// ---------------------------------------------------------------------------

/** What happened in each quest, for a player who comes back after some days. */
export const RecapsFileSchema = z.strictObject({
  review: ReviewStatusSchema,
  /** Quest id -> one or two English sentences in the past tense. A quest can have no recap. */
  recaps: z.record(
    QuestIdSchema,
    EnglishTextSchema.max(240).refine((s) => !/[{}]/.test(s), 'a recap cannot hold placeholders'),
  ),
});

// ---------------------------------------------------------------------------
// The opening film
// ---------------------------------------------------------------------------

/** The Spanish words that fly to the globe and bring back its colour. */
export const OpeningFileSchema = z.strictObject({
  review: ReviewStatusSchema,
  /** Each one must be a word of the game. */
  words: z.array(SpanishTextSchema.max(14)).length(3),
});

// ---------------------------------------------------------------------------
// The village map (the home page)
// ---------------------------------------------------------------------------

/** The Spanish names on the village map. Each one must be a word of the game, with its article. */
export const VillageFileSchema = z.strictObject({
  review: ReviewStatusSchema,
  places: z.record(z.enum(PLACE_IDS), SpanishTextSchema.max(16)),
  residents: z.record(z.enum(RESIDENT_IDS), SpanishTextSchema.max(16)),
});

// ---------------------------------------------------------------------------
// Word packs
// ---------------------------------------------------------------------------

/** One word of a pack, with a sentence that uses it. */
export const PackWordSchema = z
  .strictObject({
    /** The end of the word id: "el-pan" gives "z1.el-pan". */
    slug: SlugSchema,
    /** With the article for nouns: "el pan". */
    es: SpanishTextSchema,
    /** Short, and unique among all words of the game. */
    en: EnglishTextSchema,
    gender: z.enum(['m', 'f']).optional(),
    partOfSpeech: PartOfSpeechSchema,
    alternatives: z.array(SpanishTextSchema).optional(),
    note: EnglishTextSchema.optional(),
    /** A short, natural sentence. It holds `gap` exactly once. */
    example: z.strictObject({ es: SpanishTextSchema, en: EnglishTextSchema.max(85) }),
    /** The form of the word in the example, if it is not `es` without its article. */
    gap: SpanishTextSchema.optional(),
  })
  .refine((w) => w.partOfSpeech !== 'noun' || w.gender !== undefined, {
    message: 'a noun needs a gender ("m" or "f")',
    path: ['gender'],
  });

/** A Spanish sentence with its English meaning. */
const SentencePairSchema = z.strictObject({ es: SpanishTextSchema, en: EnglishTextSchema.max(85) });

/** One turn of the chat at the end of a pack: the speaker says a line, the player answers. */
export const PackChatTurnSchema = z.strictObject({
  /** What the speaker says. */
  es: SpanishTextSchema,
  en: EnglishTextSchema.max(85),
  /** The answer that fits. It uses words of the pack. */
  reply: SentencePairSchema,
  /** Answers that do not fit. Natural Spanish, but wrong for this line. */
  wrong: z.array(SentencePairSchema).min(1).max(2),
});

/**
 * A word pack: a themed list of everyday words at the level of its zone. The loader
 * turns it into a quest (src/content/packs.ts) and adds its words to the zone.
 */
export const PackFileSchema = z.strictObject({
  review: ReviewStatusSchema,
  /** Quest id with the code v: "z1.v1-comida". */
  id: QuestIdSchema.refine(isPackQuestId, { message: 'a pack id has the code v: "z1.v1-comida"' }),
  title: LocalizedSchema,
  /** A place of the zone, for the picture on the map page. */
  place: SlugSchema,
  /** A character of the zone who says the words. */
  speaker: SlugSchema,
  /** The pack opens when this quest is complete. Missing = when the zone opens. */
  after: QuestIdSchema.optional(),
  words: z.array(PackWordSchema).min(6).max(16),
  /**
   * A short chat with the speaker that uses the new words. The player chooses each answer
   * (tap or say it), and writes a word of the last answer.
   */
  chat: z.array(PackChatTurnSchema).min(2).max(5).optional(),
});

/** The words of the pack rounds that are the same for every pack. */
export const PacksTextSchema = z.strictObject({
  review: ReviewStatusSchema,
  instructions: z.strictObject({
    meaning: z.strictObject({ en: EnglishTextSchema.max(120), es: SpanishTextSchema.max(120) }),
    gap: z.strictObject({ en: EnglishTextSchema.max(30), es: SpanishTextSchema.max(120) }),
    recall: z.strictObject({ en: EnglishTextSchema.max(30), es: SpanishTextSchema.max(120) }),
    build: z.strictObject({ en: EnglishTextSchema.max(30), es: SpanishTextSchema.max(120) }),
    say: z.strictObject({ en: EnglishTextSchema.max(120), es: SpanishTextSchema.max(120) }),
    /** A chat turn: choose the answer. */
    chat: z.strictObject({ en: EnglishTextSchema.max(120), es: SpanishTextSchema.max(120) }),
    /** Every second chat turn: build the answer from word tiles. */
    chatBuild: z.strictObject({ en: EnglishTextSchema.max(30), es: SpanishTextSchema.max(120) }),
    /** The last chat turn: write the missing word of your answer. */
    chatGap: z.strictObject({ en: EnglishTextSchema.max(30), es: SpanishTextSchema.max(120) }),
  }),
  /** The screen before the chat, in English. */
  chatIntro: EnglishTextSchema.max(200),
  /** The first screen of a pack, in English. */
  intro: EnglishTextSchema.max(200),
  /** The last screen of a pack, in English. */
  summary: EnglishTextSchema.max(200),
});

// ---------------------------------------------------------------------------
// Desafío (challenge replays)
// ---------------------------------------------------------------------------

/** A task instruction in both languages. */
const InstructionPairSchema = z.strictObject({
  en: EnglishTextSchema.max(120),
  es: SpanishTextSchema.max(120),
});

/**
 * Challenge replays: a finished quest played again, harder. The tasks come from the
 * quest. This file holds the name and the instructions of the changed tasks.
 */
export const ChallengeFileSchema = z.strictObject({
  review: ReviewStatusSchema,
  title: LocalizedSchema,
  /** What a challenge is, in one short English sentence. */
  help: EnglishTextSchema.max(140),
  instructions: z.strictObject({
    /** A choice after a sound that becomes a dictation. */
    listen: InstructionPairSchema,
    /** Word tiles that become a whole typed sentence. */
    write: InstructionPairSchema,
  }),
  /** The last screen of a challenge, in English. */
  summary: EnglishTextSchema.max(140),
});

// ---------------------------------------------------------------------------
// Rosa's lantern (the night game)
// ---------------------------------------------------------------------------

/** A place that the player can walk through at night. */
export const LanternPlaceSchema = z.strictObject({
  scene: SceneIdSchema,
  /** The place opens when this quest is complete. */
  after: QuestIdSchema,
  name: LocalizedSchema,
  /** Words that the background already shows. They are not hidden here: there would be two. */
  painted: z.array(WordIdSchema).optional(),
});

/** A page of Rosa's night notebook: her note, and a true story. */
export const LanternSecretSchema = z.strictObject({
  id: SlugSchema,
  /** The page opens at this total of lights. */
  lights: z.number().int().min(1),
  title: LocalizedSchema,
  /** Rosa's note, in easy Spanish. */
  rosa: LocalizedSchema,
  fact: EnglishTextSchema,
  sources: z.array(z.url()).min(1, 'a true story needs at least one source'),
});

export const LanternFileSchema = z.strictObject({
  review: ReviewStatusSchema,
  title: LocalizedSchema,
  places: z.array(LanternPlaceSchema).min(1),
  /** Words with a picture that is not a thing to find in the dark (a number, a greeting). */
  leaveOut: z.strictObject({ tags: z.array(z.string().min(1)), words: z.array(WordIdSchema) }),
  /** Words with pictures that look alike or mean almost the same. One walk has one of each group. */
  neverTogether: z.array(z.array(WordIdSchema).min(2)),
  /** For words that the player knows well: a clue replaces the word. The word is not in the clue. */
  clues: z.array(
    z.strictObject({ word: WordIdSchema, es: SpanishTextSchema, en: EnglishTextSchema }),
  ),
  /** In the order of `lights`. */
  secrets: z.array(LanternSecretSchema).min(1),
});

// ---------------------------------------------------------------------------
// Los recados (the messenger game)
// ---------------------------------------------------------------------------

/** One sentence that the player hears from one person and says to another. */
export const MessageSchema = z.strictObject({
  id: z.string().regex(/^z\d+-[a-z]+-\d+$/, 'must look like "z1-carmen-3"'),
  /** The message is ready when this quest is complete. Its words and grammar are then known. */
  after: QuestIdSchema,
  from: SlugSchema,
  to: SlugSchema,
  es: SpanishTextSchema,
  en: EnglishTextSchema,
  /** Other correct word orders. */
  also: z.array(SpanishTextSchema).min(1).optional(),
});

/** A stamp in the album: a true story about messages. */
export const StampSchema = z.strictObject({
  id: SlugSchema,
  /** The stamp opens at this total. */
  stamps: z.number().int().min(1),
  title: LocalizedSchema,
  rosa: LocalizedSchema,
  fact: EnglishTextSchema,
  sources: z.array(z.url()).min(1, 'a true story needs at least one source'),
  /** Left out when no picture is approved (art bible 16.4). */
  picture: ImagePathSchema.optional(),
});

export const MessagesFileSchema = z.strictObject({
  review: ReviewStatusSchema,
  title: LocalizedSchema,
  /** Names that can start a sentence. They keep their capital on a word tile. */
  names: z.array(z.string().min(1)),
  /** What a person says when they get a message. */
  thanks: LocalizedSchema,
  /** The name of the round with known messages from every zone. */
  mix: LocalizedSchema,
  /** Where each person is. */
  homes: z.array(z.strictObject({ who: SlugSchema, scene: SceneIdSchema })).min(2),
  messages: z.array(MessageSchema).min(1),
  /** In the order of `stamps`. */
  stamps: z.array(StampSchema).min(1),
});

// ---------------------------------------------------------------------------
// La gente del pueblo (conversations with the people of a region)
// ---------------------------------------------------------------------------

/** Something that the player can say. It goes on to `to`, or ends the talk. */
export const TalkReplySchema = z
  .strictObject({
    es: SpanishTextSchema,
    en: EnglishTextSchema,
    /** Other correct ways to say it, for a typed or spoken reply. */
    also: z.array(SpanishTextSchema).min(1).optional(),
    /** The turn that comes next. Missing = the talk ends. */
    to: SlugSchema.optional(),
    /** Correct Spanish that does not fit here. The person does not understand. */
    odd: z.literal(true).optional(),
  })
  .refine((r) => !(r.odd && r.to), { message: 'a reply that does not fit goes nowhere' });

export const TalkTurnSchema = z.strictObject({
  id: SlugSchema,
  says: LocalizedSchema,
  replies: z.array(TalkReplySchema).min(2).max(4),
});

/** One conversation. The first turn starts it. The replies decide the way. */
export const TalkChatSchema = z.strictObject({
  id: z.string().regex(/^z\d+-[a-z]+-\d+$/, 'must look like "z1-carmen-3"'),
  /** The talk is ready when this quest is complete. Its words and grammar are then known. */
  after: QuestIdSchema,
  who: SlugSchema,
  turns: z.array(TalkTurnSchema).min(2),
});

export const TalkFileSchema = z.strictObject({
  review: ReviewStatusSchema,
  title: LocalizedSchema,
  /** What a person says when a reply does not fit. */
  puzzled: z.array(LocalizedSchema).min(1),
  chats: z.array(TalkChatSchema).min(1),
});

// ---------------------------------------------------------------------------
// El taller de palabras (the word workshop)
// ---------------------------------------------------------------------------

/** A Spanish word that the player makes from an English word. */
export const WorkshopWordSchema = z.strictObject({
  slug: SlugSchema,
  /** The English word that the rule changes, e.g. "tradition". */
  from: EnglishTextSchema,
  es: SpanishTextSchema,
  /** The meaning, when it is not the word in `from`: "celebration" makes "to celebrate". */
  en: EnglishTextSchema.optional(),
  also: z.array(SpanishTextSchema).min(1).optional(),
});

export const WorkshopSentenceSchema = z.strictObject({
  es: SpanishTextSchema,
  en: EnglishTextSchema,
  /** Other correct word orders or words. */
  also: z.array(SpanishTextSchema).min(1).optional(),
});

const ending = z
  .string()
  .regex(/^-\p{L}+(, -\p{L}+)*$/u, 'must look like "-ción" or "-ente, -ante"');

export const WorkshopRuleSchema = z.strictObject({
  id: SlugSchema,
  /** The English ending or endings, and the Spanish ones in the same order. */
  from: ending,
  to: ending,
  /** Endings that are not right, for "Find the rule". */
  wrong: z.array(ending).length(2),
  tip: EnglishTextSchema,
  /** Words that do not follow the rule fully. The player sees them at the end of the round. */
  watch: z.strictObject({
    text: EnglishTextSchema,
    examples: z.array(WorkshopWordSchema).min(1).max(2),
  }),
  examples: z.array(WorkshopWordSchema).length(2),
  words: z.array(WorkshopWordSchema).min(4).max(8),
  /** Small words that the sentences need. The player sees them while they build. */
  help: z.array(LocalizedSchema).min(1).max(5),
  /** Each sentence is longer than the one before it. */
  sentences: z.array(WorkshopSentenceSchema).min(2).max(4),
});

export const WorkshopFileSchema = z.strictObject({
  review: ReviewStatusSchema,
  title: LocalizedSchema,
  /** The workshop opens when this quest is complete. */
  after: QuestIdSchema,
  /** In the order that the player learns them. */
  rules: z.array(WorkshopRuleSchema).min(1),
});

// ---------------------------------------------------------------------------
// The player's own character
// ---------------------------------------------------------------------------

/** One choice. `line` is what the character says about it: the player hears and reads it. */
export const LookOptionSchema = z.strictObject({
  /** The id in src/player/look.ts and in the file names of assets/art/player/. */
  id: z.string().regex(/^[a-z0-9]+$/),
  es: SpanishTextSchema,
  en: EnglishTextSchema,
  line: z.strictObject({ es: SpanishTextSchema, en: EnglishTextSchema }),
  /** A keepsake: the player gets it at the end of this zone. */
  zone: z.number().int().min(1).max(12).optional(),
  /** The player gets it at this level (src/progress). */
  level: z.number().int().min(2).optional(),
});

export const PlayerFileSchema = z.strictObject({
  review: ReviewStatusSchema,
  /** The forms of address, `m` and `f`. */
  address: z.array(LookOptionSchema).length(2),
  parts: z
    .array(
      z.strictObject({
        id: z.string().regex(/^[a-zA-Z]+$/),
        title: LocalizedSchema,
        options: z.array(LookOptionSchema).min(2),
      }),
    )
    .min(1),
});

// ---------------------------------------------------------------------------
// Levels: the titles, and the things for the house
// ---------------------------------------------------------------------------

/** A thing for the hall of La Casa. Its place is in src/scenes/defs/casaHall.ts ("home.<id>"). */
export const HomeItemSchema = z.strictObject({
  id: z.string().regex(/^[a-z]+$/),
  level: z.number().int().min(2),
  es: SpanishTextSchema,
  en: EnglishTextSchema,
  /** What the player hears when they touch it. */
  line: z.strictObject({ es: SpanishTextSchema, en: EnglishTextSchema }),
});

export const ProgressFileSchema = z.strictObject({
  review: ReviewStatusSchema,
  /** The name of the player's level, from this level on. In order; the first is level 1. */
  titles: z
    .array(
      z.strictObject({
        level: z.number().int().min(1),
        es: SpanishTextSchema,
        en: EnglishTextSchema,
      }),
    )
    .min(1)
    .refine(
      (all) => all.every((t, i) => t.level > (all[i - 1]?.level ?? 0)) && all[0]?.level === 1,
      {
        message: 'the titles must be in order, and the first is for level 1',
      },
    ),
  home: z.array(HomeItemSchema),
});

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type Message = z.infer<typeof MessageSchema>;
export type Stamp = z.infer<typeof StampSchema>;
export type MessagesFile = z.infer<typeof MessagesFileSchema>;
export type WorkshopWord = z.infer<typeof WorkshopWordSchema>;
export type WorkshopSentence = z.infer<typeof WorkshopSentenceSchema>;
export type WorkshopRule = z.infer<typeof WorkshopRuleSchema>;
export type TalkReply = z.infer<typeof TalkReplySchema>;
export type TalkTurn = z.infer<typeof TalkTurnSchema>;
export type TalkChat = z.infer<typeof TalkChatSchema>;
export type TalkFile = z.infer<typeof TalkFileSchema>;
export type WorkshopFile = z.infer<typeof WorkshopFileSchema>;
export type LookOption = z.infer<typeof LookOptionSchema>;
export type PlayerFile = z.infer<typeof PlayerFileSchema>;
export type HomeItem = z.infer<typeof HomeItemSchema>;
export type ProgressFile = z.infer<typeof ProgressFileSchema>;

export type LanternPlace = z.infer<typeof LanternPlaceSchema>;
export type LanternSecret = z.infer<typeof LanternSecretSchema>;
export type LanternFile = z.infer<typeof LanternFileSchema>;
export type EchoFile = z.infer<typeof EchoFileSchema>;
export type RecapsFile = z.infer<typeof RecapsFileSchema>;
export type OpeningFile = z.infer<typeof OpeningFileSchema>;
export type VillageFile = z.infer<typeof VillageFileSchema>;
export type ChallengeFile = z.infer<typeof ChallengeFileSchema>;
export type PackFile = z.infer<typeof PackFileSchema>;
export type PackWord = z.infer<typeof PackWordSchema>;
export type PackChatTurn = z.infer<typeof PackChatTurnSchema>;
export type PacksText = z.infer<typeof PacksTextSchema>;

export type WordId = z.infer<typeof WordIdSchema>;
export type QuestId = z.infer<typeof QuestIdSchema>;
export type StepId = z.infer<typeof StepIdSchema>;
export type ReviewStatus = z.infer<typeof ReviewStatusSchema>;
export type Localized = z.infer<typeof LocalizedSchema>;
export type PartOfSpeech = z.infer<typeof PartOfSpeechSchema>;
export type Word = z.infer<typeof WordSchema>;
export type WordsFile = z.infer<typeof WordsFileSchema>;
export type Line = z.infer<typeof LineSchema>;
export type LineStep = z.infer<typeof LineStepSchema>;
export type NarrationStep = z.infer<typeof NarrationStepSchema>;
export type NoteStep = z.infer<typeof NoteStepSchema>;
export type LetterStep = z.infer<typeof LetterStepSchema>;
export type SettingStep = z.infer<typeof SettingStepSchema>;
export type SummaryStep = z.infer<typeof SummaryStepSchema>;
export type TaskType = z.infer<typeof TaskTypeSchema>;
export type ChoiceOption = z.infer<typeof ChoiceOptionSchema>;
export type SpokenOption = z.infer<typeof SpokenOptionSchema>;
export type NameObjectTask = z.infer<typeof NameObjectTaskSchema>;
export type ListenChooseTask = z.infer<typeof ListenChooseTaskSchema>;
export type ListenTypeTask = z.infer<typeof ListenTypeTaskSchema>;
export type ReadChooseTask = z.infer<typeof ReadChooseTaskSchema>;
export type ReadFindTask = z.infer<typeof ReadFindTaskSchema>;
export type SayRepeatTask = z.infer<typeof SayRepeatTaskSchema>;
export type DialogueChoiceTask = z.infer<typeof DialogueChoiceTaskSchema>;
export type FillGapTask = z.infer<typeof FillGapTaskSchema>;
export type BuildSentenceTask = z.infer<typeof BuildSentenceTaskSchema>;
export type MatchPairsTask = z.infer<typeof MatchPairsTaskSchema>;
export type PayCoinsTask = z.infer<typeof PayCoinsTaskSchema>;
export type FreeWriteTask = z.infer<typeof FreeWriteTaskSchema>;
export type Task = z.infer<typeof TaskSchema>;
export type Step = z.infer<typeof StepSchema>;
export type Reward = z.infer<typeof RewardSchema>;
export type Culture = z.infer<typeof CultureSchema>;
export type Quest = z.infer<typeof QuestSchema>;
export type ZoneUnlockRule = z.infer<typeof ZoneUnlockRuleSchema>;
export type Character = z.infer<typeof CharacterSchema>;
export type ZoneQuestEntry = z.infer<typeof ZoneQuestEntrySchema>;
export type ZoneFile = z.infer<typeof ZoneFileSchema>;
export type Gloss = z.infer<typeof GlossSchema>;
export type Letter = z.infer<typeof LetterSchema>;
export type Postcard = z.infer<typeof PostcardSchema>;
export type GrammarPower = z.infer<typeof GrammarPowerSchema>;
export type ToolCard = z.infer<typeof ToolCardSchema>;
export type JournalPrompt = z.infer<typeof JournalPromptSchema>;
export type LetterPrompt = z.infer<typeof LetterPromptSchema>;
export type GrammarFile = z.infer<typeof GrammarFileSchema>;
