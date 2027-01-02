/**
 * Shared contracts for Phase 1. Every module imports its cross-module types
 * from this file. Change a contract only with the owner of the other side.
 */
import type { TaskType, WordId } from '@/content/schema';
import type { WritingResult } from '../../supabase/functions/_shared/writingCore';

// --- Answer checker (src/services/answerChecker.ts) -------------------------

/** `correct_with_note`: accepted, but the game shows the correct form. */
export type Verdict = 'correct' | 'correct_with_note' | 'almost' | 'wrong';

export type AnswerNote =
  /** "esta" for "está": accepted in Zone 1. */
  | 'missing_accent'
  /** "mesa" for "la mesa": accepted (UX decision D21). */
  | 'missing_article';

export interface CheckResult {
  verdict: Verdict;
  /** Set when verdict is `correct_with_note`. */
  note?: AnswerNote;
  /** The accepted answer that the input matched or came nearest to (original spelling). */
  expected: string;
}

export interface CheckOptions {
  /** Speech answers are compared with more tolerance. Default: 'typed'. */
  mode?: 'typed' | 'speech';
  /** Zone 1 accepts a missing accent with a note. Default: 1. */
  zone?: number;
}

export type CheckAnswer = (
  input: string,
  accepted: string[],
  options?: CheckOptions,
) => CheckResult;

// --- Spaced repetition (src/learner/srs.ts, mastery.ts) ---------------------

/** "Easy" is not used (UX decision D16). */
export type Rating = 'again' | 'hard' | 'good';

/** Numbers stored in review_log.rating (FSRS values). */
export const RATING_VALUE: Record<Rating, 1 | 2 | 3> = { again: 1, hard: 2, good: 3 };

export type MasteryState = 'new' | 'learning' | 'known' | 'mastered' | 'fading';

/** One row per word. Mirrors the `word_progress` table. All dates are ISO strings. */
export interface WordProgress {
  wordId: WordId;
  /** The ts-fsrs card, as plain JSON (dates as ISO strings). */
  fsrsState: Record<string, unknown>;
  dueAt: string;
  stability: number;
  lookups: number;
  updatedAt: string;
}

/** One answer. Mirrors the `review_log` table. Append-only. */
export interface ReviewLogEntry {
  id: string; // uuid made on the client
  wordId: WordId;
  taskType: TaskType;
  rating: 1 | 2 | 3 | 4;
  correct: boolean;
  reviewedAt: string;
}

// --- Player data (src/store, src/services/sync.ts) --------------------------

export type AddressForm = 'm' | 'f';

export interface PlayerSettings {
  newWordsPerDay: number; // 5–30, default 15
  englishHints: 'always' | 'onRequest';
  audioRate: number; // 1 or 0.75
  captions: 'afterAnswer' | 'always';
  reducedMotion: boolean;
  highContrast: boolean;
  textSize: 'small' | 'standard' | 'large';
  /** Where the player stopped in a quest, so that a reload or a second device can resume. */
  resume?: { questId: string; runState: unknown } | null;
  /** Journal pages the player wrote, by page id (Phase 3). */
  journal?: Record<string, JournalEntry>;
  /** The zone the player is in (Phase 5). Default: 1. */
  zone?: number;
  /** Zones the player has travelled to (Phase 5). */
  visitedZones?: number[];
  /** Letters the player wrote to characters, by letter prompt id (Phase 4). */
  letters?: Record<string, LetterEntry>;
  /** Rosa's lantern, the night game. */
  lantern?: LanternSave;
  /** Los recados, the messenger game. */
  messages?: MessagesSave;
  /** Conversations with the people of a region. */
  talk?: TalkSave;
  /** El taller de palabras, the word workshop. */
  workshop?: WorkshopSave;
  /** Best results of the challenge replays (Desafío), by the id of the written quest. */
  challenges?: Record<string, ChallengeSave>;
  /** Levels: what the player saw, and what they put away. The XP itself is not saved. */
  levels?: LevelsSave;
  /** Quests that the player finished with no mistakes: the gold seals. */
  seals?: string[];
  /** The goal and the minutes a day of the fluency tracker (stats page). */
  fluency?: FluencySave;
  /** The kind of work of each visit, and the time outside the app (src/learner/studyKinds.ts). */
  study?: StudySave;
  /** The scores of the daily review, for the graph. */
  reviewScores?: ReviewScoreSave;
  /** The look of the player's character. Missing = the player did not make one yet. */
  character?: CharacterLook;
}

export interface FluencySave {
  goal: 'B1' | 'B2' | 'C1' | 'C2';
  minutesADay: number;
  /** The date the player wants to reach the goal, YYYY-MM-DD. Missing = no timeline. */
  finishBy?: string | undefined;
  /** The day the player set the finish date, YYYY-MM-DD. The first week starts here. */
  from?: string | undefined;
}

/** The four blocks of a day of learning. */
export type StudyKind = 'review' | 'new' | 'listen' | 'speak';

/** Spanish outside the app: a podcast, a lesson, a talk. */
export interface OutsideEntry {
  id: string;
  /** The day on the player's calendar, YYYY-MM-DD. */
  day: string;
  kind: StudyKind;
  minutes: number;
}

export interface StudySave {
  /** The kind of the last visits, by session id, oldest first. */
  kinds: { id: string; kind: StudyKind }[];
  outside: OutsideEntry[];
}

/** The result of one daily review (src/learner/reviewScore.ts). */
export interface ReviewRound {
  at: string;
  /** 0 to 1,000. */
  score: number;
  /** Share of answers that were right on the first try, 0 to 1. */
  accuracy: number;
  /** Mean speed of the right answers, 0 to 1. Each task has its own times. */
  speed: number;
  /** Median time of a right answer. null = no right answer. */
  seconds: number | null;
  /** Most right answers in a row. */
  streak: number;
  answers: number;
}

export interface ReviewScoreSave {
  /** The best score of all rounds, also of rounds that the list no longer has. */
  best: number;
  /** Oldest first. */
  rounds: ReviewRound[];
}

export interface LevelsSave {
  /** The level when the player last opened the level page. */
  seen: number;
  /** Things for the house that the player put away (ids of content/progress/progress.json). */
  hidden: string[];
}

export interface TalkSave {
  /** Conversations that the player finished, counted every time. */
  talks: number;
  /** The ids of the finished conversations. The last one is at the end. */
  done: string[];
}

export interface MessagesSave {
  /** All stamps so far. They never go down. */
  stamps: number;
  /** Rounds that the player finished. */
  runs: number;
  /** Messages that the player said with no help. They can come back "from memory". */
  clean: string[];
  /** Stories in the album that the player opened. */
  storiesRead: number;
}

export interface WorkshopSave {
  /** Rounds that the player finished. */
  rounds: number;
  /** Best stars for each finished rule, by rule id. */
  stars: Record<string, 1 | 2 | 3>;
}

/** One choice id for each part. The choices are in src/player/look.ts. */
export interface CharacterLook {
  skin: string;
  hair: string;
  hairColour: string;
  beard: string;
  glasses: string;
  outfit: string;
  outfitColour: string;
  hat: string;
  keepsake: string;
}

/** The best challenge result of one quest. */
export interface ChallengeSave {
  /** Best accuracy, 0 to 1. */
  best: number;
  stars: 0 | 1 | 2 | 3;
  /** When the player last played this challenge. */
  at: string;
}

export interface LanternSave {
  /** All lights so far. They never go down. */
  lights: number;
  /** Walks that the player finished. */
  walks: number;
  /** Pages of the night notebook that the player opened. */
  pagesRead: number;
}

export interface JournalEntry {
  text: string;
  updatedAt: string;
  /** Writing feedback for this text (Phase 4). */
  feedback?: SavedFeedback;
}

/** Feedback, and the exact text it is for. A changed text makes it old. */
export interface SavedFeedback {
  forText: string;
  at: string;
  result: WritingResult;
}

export interface LetterEntry {
  text: string;
  sentAt: string;
  /** Feedback and the character's reply. */
  feedback?: SavedFeedback;
}

export interface PlayerProfile {
  playerName: string | null;
  addressForm: AddressForm | null;
  settings: PlayerSettings;
  updatedAt: string;
}

export type QuestStatus = 'available' | 'in_progress' | 'completed';

export interface QuestProgress {
  questId: string;
  status: QuestStatus;
  bestAccuracy: number | null;
  completedAt: string | null;
  updatedAt: string;
}

export type CollectibleKind = 'map_piece' | 'postcard' | 'tool_card' | 'room';

export interface Collectible {
  kind: CollectibleKind;
  itemId: string;
  unlockedAt: string;
}

export interface SessionRecord {
  id: string; // uuid made on the client
  startedAt: string;
  endedAt: string | null;
  newWords: number;
  reviewedWords: number;
  accuracy: number | null;
}

/**
 * Local-first store. Every write goes to IndexedDB first and into the outbox.
 * The sync service sends the outbox to Supabase when the player is signed in and online.
 */
export interface LearnerRepo {
  getProfile(): Promise<PlayerProfile>;
  saveProfile(
    patch: Partial<Omit<PlayerProfile, 'settings' | 'updatedAt'>> & {
      settings?: Partial<PlayerSettings>;
    },
  ): Promise<PlayerProfile>;
  getAllWordProgress(): Promise<WordProgress[]>;
  getWordProgress(wordId: WordId): Promise<WordProgress | undefined>;
  putWordProgress(progress: WordProgress): Promise<void>;
  addReview(entry: ReviewLogEntry): Promise<void>;
  getReviews(): Promise<ReviewLogEntry[]>;
  getAllQuestProgress(): Promise<QuestProgress[]>;
  putQuestProgress(progress: QuestProgress): Promise<void>;
  getCollectibles(): Promise<Collectible[]>;
  addCollectible(collectible: Collectible): Promise<void>;
  putSession(session: SessionRecord): Promise<void>;
  getSessions(): Promise<SessionRecord[]>;
}

export type SyncStatus = 'local' | 'idle' | 'syncing' | 'offline' | 'error';
