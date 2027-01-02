/**
 * The game store. It joins the quest runner (pure logic) to the review
 * system, the local save and the scene. Screens read `view` and call `dispatch`.
 */
import { create } from 'zustand';
import { indexContent, requireContent, type ContentIndex } from '@/content';
import type { ChallengeFile, EchoFile, Quest, Reward, TaskType, WordId } from '@/content/schema';
import voiceFiles from '@/content/voiceFiles.json';
import { findVoiceFile } from '@/content/voiceKey';
import type {
  AddressForm,
  CharacterLook,
  Collectible,
  LearnerRepo,
  MasteryState,
  PlayerProfile,
  PlayerSettings,
  SavedFeedback,
  QuestProgress,
  Rating,
  ReviewLogEntry,
  SessionRecord,
  StudyKind,
  WordProgress,
} from '@/engine/contracts';
import { RATING_VALUE } from '@/engine/contracts';
import {
  cleanPlayerName,
  createQuestRun,
  currentView,
  questReducer,
  resumeQuestRun,
  type QuestAction,
  type QuestContext,
  type QuestEvent,
  type QuestRunState,
  type QuestView,
  type SupportKind,
} from '@/engine/questRunner';
import { nextQuest } from '@/engine/unlocks';
import { activeZone, newZone, openZones, type ZoneEntry } from '@/engine/zones';
import { buildEchoQuest, type EchoInput } from '@/learner/echo';
import { masteryState, villageColourLevel } from '@/learner/mastery';
import {
  baseQuestId,
  buildChallengeQuest,
  challengeStars,
  isChallengeQuest,
} from '@/engine/challenge';
import {
  buildReviewQuest,
  ECHO_QUEST_ID,
  isReviewQuest,
  practiceWordIds,
  reviewSize,
  REVIEW_QUEST_ID,
  roundSentences,
  unmetWordIds,
} from '@/learner/review';
import { withRecall } from '@/learner/recall';
import {
  addRound,
  answerTimes,
  pointsOf,
  scoreAnswer,
  scoreRound,
  type AnswerTimes,
  type RoundResult,
  type ScoredAnswer,
} from '@/learner/reviewScore';
import { newWordsOn } from '@/learner/stats';
import { withKind } from '@/learner/studyKinds';
import { createProgress, recordLookup, reviewProgress } from '@/learner/srs';
import {
  questsXp,
  questXp,
  sessionMinutes,
  sessionsXp,
  sessionXp,
  sumXp,
  type QuestKind,
  type XpParts,
} from '@/progress/xp';
import { checkAnswer } from '@/services/answerChecker';
import { recentSentences, rememberSentences } from '@/store/recentSentences';

/** Help that the player asked for. It takes the speed points away. Help from the game does not. */
const askedForHelp = (support: readonly SupportKind[], given: readonly SupportKind[]): boolean =>
  support.some((kind) => kind !== 'captioned' && !given.includes(kind));

export type GamePhase = 'loading' | 'door' | 'quest' | 'error';

/** A one-time signal for the screens (audio, scene effects). */
export type GameSignal =
  | { id: number; type: 'audio_cue'; what: 'prompt' | 'answer'; rate: 'normal' | 'slow' }
  | { id: number; type: 'word_restored'; wordId: WordId }
  | { id: number; type: 'quest_completed'; questId: string };

/** The XP of the last finished quest, review or game, for its end screen. */
export interface XpGain {
  parts: XpParts;
  /** All XP before and after. */
  before: number;
  after: number;
}

/** The speed clock of the open task in a daily review. */
export interface AnswerClock extends AnswerTimes {
  stepId: string;
  startedAt: number;
}

export interface PlayerPatch {
  playerName?: string;
  addressForm?: AddressForm;
  character?: CharacterLook;
}

export interface GameDeps {
  repo: LearnerRepo;
  now?: () => Date;
  uuid?: () => string;
  random?: () => number;
}

export interface GameState {
  phase: GamePhase;
  error: string | null;
  profile: PlayerProfile | null;
  progress: Record<WordId, WordProgress>;
  questProgress: QuestProgress[];
  collectibles: Collectible[];
  /** The quest to offer at the door. null = all ready quests are complete. */
  nextQuestId: string | null;
  /** The zone the player is in (Phase 5). */
  zone: number;
  /** Zones that are open, in order. */
  openZones: number[];
  /** An open zone that the player has not travelled to yet. */
  newZone: number | null;
  /** true = a saved quest run exists and can continue. */
  canResume: boolean;
  questId: string | null;
  view: QuestView | null;
  signals: GameSignal[];
  /** false = this device has no Spanish voice: listening tasks then show their text. */
  hasVoice: boolean;
  /** Words met today in finished quests (for the daily goal). */
  newWordsToday: number;
  /** The XP of all sessions. `xp()` adds the XP of the quests. */
  sessionXp: number;
  xpGain: XpGain | null;
  /** Daily review: null when the open task has no speed points (any more). */
  answerClock: AnswerClock | null;
  /** Daily review: the points of the answer on screen. null = it has no points. */
  answerPoints: number | null;
  /** The score of the last finished daily review, for its end screen. */
  roundResult: RoundResult | null;

  /** All XP of the player. It is worked out, not saved (src/progress/xp.ts). */
  xp(): number;
  setVoice(hasVoice: boolean): void;
  init(deps: GameDeps): Promise<void>;
  /** Reads all player data again (after sync changed the local copy). */
  reload(): Promise<void>;
  startQuest(questId?: string): Promise<void>;
  /**
   * Starts one round of the daily review. `extra` = free practice with the weakest words.
   * Does nothing when there is no word to practise.
   */
  startReview(mode?: 'due' | 'extra'): Promise<void>;
  /** Number of words to review today, in all rounds. */
  dueCount(): number;
  /** true = the player met enough words for extra practice. */
  canPractise(): boolean;
  /** Starts one round of El Pozo de los Ecos (dictation). Does nothing with too little to hear. */
  startEcho(): Promise<void>;
  /** true = a round of El Pozo de los Ecos can start. */
  canEcho(): boolean;
  /** Plays a finished quest again, harder (Desafío). Does nothing for a quest that is not finished. */
  startChallenge(questId: string): Promise<void>;
  /** The name and help of Desafío, or null when the content has no challenges. */
  challengeInfo(): ChallengeFile | null;
  dispatch(action: QuestAction): void;
  /** One answer outside a quest (Rosa's lantern). It counts in the word progress like a quest answer. */
  practiseWord(wordId: WordId, rating: Rating, taskType: TaskType, correct: boolean): void;
  /** Records a finished game outside a quest, for the days played and the accuracy. */
  recordPractice(session: {
    startedAt: string;
    words: number;
    accuracy: number;
    kind: StudyKind;
  }): void;
  leaveQuest(): void;
  saveSettings(patch: Partial<PlayerSettings>): Promise<void>;
  /**
   * Saves the player's name, form of address and character. A quest that is open
   * or saved uses the new name and form from its next step.
   */
  savePlayer(patch: PlayerPatch): Promise<void>;
  /** Travels to an open zone on El Mapa (Phase 5). */
  travelTo(zone: number): Promise<void>;
  /** Saves one journal page. An empty text removes the page. */
  saveJournal(pageId: string, text: string): Promise<void>;
  /** Keeps writing feedback with a journal page (Phase 4). */
  saveJournalFeedback(pageId: string, feedback: SavedFeedback): Promise<void>;
  /** Saves a letter to a character, with its feedback and reply when there is one. */
  saveLetter(letterId: string, text: string, feedback?: SavedFeedback): Promise<void>;
  /** All sessions on this device, oldest first (for the stats screen). */
  loadSessions(): Promise<SessionRecord[]>;
  /** All answers on this device (for the stats screen). */
  loadReviews(): Promise<ReviewLogEntry[]>;
  takeSignals(): GameSignal[];
  masteryOf(wordId: WordId): MasteryState;
  villageColour(): number;
  /** Resolves when all pending saves are written. */
  flush(): Promise<void>;
}

const REWARD_TO_COLLECTIBLE: Partial<
  Record<Reward['kind'], (reward: Reward) => Pick<Collectible, 'kind' | 'itemId'> | null>
> = {
  map_piece: (r) => (r.kind === 'map_piece' ? { kind: 'map_piece', itemId: r.regionId } : null),
  postcard: (r) => (r.kind === 'postcard' ? { kind: 'postcard', itemId: r.postcardId } : null),
  tool_card: (r) => (r.kind === 'tool_card' ? { kind: 'tool_card', itemId: r.grammarId } : null),
  open_room: (r) => (r.kind === 'open_room' ? { kind: 'room', itemId: r.roomId } : null),
  restore_place: (r) => (r.kind === 'restore_place' ? { kind: 'room', itemId: r.placeId } : null),
};

interface Runtime {
  deps: Required<GameDeps>;
  content: ContentIndex;
  /** Every zone with a zone.json, in order (Phase 5). */
  zones: ZoneEntry[];
  questKinds: ReadonlyMap<string, QuestKind>;
  /** Core words of Zone 1: the village colour. */
  coreWordIds: WordId[];
  /** El Pozo de los Ecos (content/echo/echo.json). null = the game is not in the content. */
  echo: EchoFile | null;
  /** Desafío (content/challenge/challenge.json). null = no challenges in the content. */
  challenge: ChallengeFile | null;
  run: QuestRunState | null;
  ctx: QuestContext | null;
  sessionId: string | null;
  /** The kind of work of the open visit, for the plan of the day. */
  sessionKind: StudyKind;
  sessionStartedAt: string | null;
  /** The answers of the open daily review, for its score. */
  answers: ScoredAnswer[];
  /** When the open task of a daily review first asked for an answer. */
  asked: (AnswerClock & { given: readonly SupportKind[] }) | null;
  queue: Promise<void>;
  /** A resume write waits in the queue. It saves the newest run, so one is enough. */
  resumeQueued: boolean;
  latestRun: NonNullable<PlayerSettings['resume']> | null;
  signalId: number;
}

let rt: Runtime | null = null;

function runtime(): Runtime {
  if (!rt) throw new Error('The game store is not ready. Call init() first.');
  return rt;
}

/** Saves run in order, one after the other. A failed save does not stop the next one. */
function enqueue(job: () => Promise<unknown>): void {
  const r = runtime();
  r.queue = r.queue.then(job).then(
    () => undefined,
    (error: unknown) => console.error('Save failed', error),
  );
}

export const useGameStore = create<GameState>((set, get) => {
  function signal(make: (id: number) => GameSignal): void {
    const r = runtime();
    r.signalId += 1;
    set((s) => ({ signals: [...s.signals, make(r.signalId)] }));
  }

  function setProgress(next: WordProgress): void {
    set((s) => ({ progress: { ...s.progress, [next.wordId]: next } }));
    enqueue(() => runtime().deps.repo.putWordProgress(next));
  }

  function review(wordId: WordId, rating: Rating, taskType: TaskType, correct: boolean): void {
    const r = runtime();
    const now = r.deps.now();
    const before = get().progress[wordId] ?? createProgress(wordId, now);
    const wasColoured = masteryState(get().progress[wordId], now) !== 'new';
    setProgress(reviewProgress(before, rating, now));
    enqueue(() =>
      r.deps.repo.addReview({
        id: r.deps.uuid(),
        wordId,
        taskType,
        rating: RATING_VALUE[rating],
        correct,
        reviewedAt: now.toISOString(),
      }),
    );
    if (correct && !wasColoured) signal((id) => ({ id, type: 'word_restored', wordId }));
  }

  function recordSession(event: Extract<QuestEvent, { type: 'quest_completed' }>): void {
    const r = runtime();
    if (!r.sessionId || !r.sessionStartedAt) return;
    const session = {
      id: r.sessionId,
      startedAt: r.sessionStartedAt,
      endedAt: r.deps.now().toISOString(),
      newWords: event.newWords.length,
      reviewedWords: event.reviewedWords.length,
      accuracy: event.accuracy,
    };
    r.sessionId = null;
    addSession(session, r.sessionKind);
    set((s) => ({ newWordsToday: s.newWordsToday + session.newWords }));
  }

  /** Saves a session and counts its XP. `before` = all XP before the quest or the game ended. */
  function addSession(session: SessionRecord, kind: StudyKind, before = get().xp()): void {
    enqueue(() => runtime().deps.repo.putSession(session));
    const study = get().profile?.settings.study;
    void get().saveSettings({ study: withKind(study, session.id, kind) });
    const parts = sessionXp(session);
    set((s) => ({
      sessionXp: s.sessionXp + sumXp(parts),
      xpGain: { parts, before, after: before + sumXp(parts) },
    }));
  }

  /** The end of a daily review: its score goes to the end screen and into the graph. */
  function saveRoundScore(at: string): void {
    const round = scoreRound(runtime().answers, at);
    if (!round) return;
    const { save, result } = addRound(get().profile?.settings.reviewScores, round);
    set({ roundResult: result });
    void get().saveSettings({ reviewScores: save });
  }

  /**
   * Times each answer of a daily review. `events` come from the action that just ran.
   * A task that came back after a mistake, and the first meeting with a word, have no score.
   */
  function timeAnswers(events: readonly QuestEvent[]): void {
    const r = runtime();
    if (!r.run || !r.ctx || r.run.questId !== REVIEW_QUEST_ID) return;
    const now = r.deps.now().getTime();
    const done = events.find((e) => e.type === 'task_completed');
    if (done && r.asked?.stepId === done.stepId) {
      const answer = scoreAnswer({
        right: done.firstTryCorrect,
        helped: askedForHelp(done.supportUsed, r.asked.given),
        ms: now - r.asked.startedAt,
        times: r.asked,
      });
      r.answers.push(answer);
      r.asked = null;
      set({ answerClock: null, answerPoints: pointsOf(answer) });
      return;
    }
    const { beat, plan, pos } = r.run;
    const item = plan[pos];
    const step = item && r.ctx.quest.steps[item.step];
    const asks =
      step?.kind === 'task' &&
      item?.pass === 'first' &&
      !step.introduces?.length &&
      beat.kind === 'task' &&
      beat.phase !== 'feedback';
    if (!asks) {
      r.asked = null;
      if (beat.kind !== 'task' || beat.phase !== 'feedback') set({ answerPoints: null });
      set({ answerClock: null });
      return;
    }
    if (r.asked?.stepId !== step.id) {
      r.asked = { stepId: step.id, startedAt: now, ...answerTimes(step), given: [...beat.support] };
    }
    const open = beat.wrongTries === 0 && !askedForHelp(beat.support, r.asked.given);
    set({ answerClock: open ? r.asked : null, answerPoints: null });
  }

  function completeQuest(event: Extract<QuestEvent, { type: 'quest_completed' }>): void {
    const r = runtime();
    const nowIso = r.deps.now().toISOString();
    if (isChallengeQuest(event.questId)) {
      // A challenge is not quest progress: it keeps only the best result.
      recordSession(event);
      const questId = baseQuestId(event.questId);
      const old = get().profile?.settings.challenges ?? {};
      const best = Math.max(old[questId]?.best ?? 0, event.accuracy);
      const challenges = { ...old, [questId]: { best, stars: challengeStars(best), at: nowIso } };
      void get().saveSettings({ challenges });
      set(zoneFields(get().profile, get().questProgress, get().progress));
      signal((id) => ({ id, type: 'quest_completed', questId: event.questId }));
      return;
    }
    if (isReviewQuest(event.questId)) {
      // A review is not a quest: no quest row, no rewards.
      recordSession(event);
      if (event.questId === REVIEW_QUEST_ID) saveRoundScore(nowIso);
      // Reviews make words Known, so the next zone can open.
      set(zoneFields(get().profile, get().questProgress, get().progress));
      signal((id) => ({ id, type: 'quest_completed', questId: event.questId }));
      return;
    }
    const old = get().questProgress.find((q) => q.questId === event.questId);
    const row: QuestProgress = {
      questId: event.questId,
      status: 'completed',
      bestAccuracy: Math.max(old?.bestAccuracy ?? 0, event.accuracy),
      completedAt: old?.completedAt ?? nowIso,
      updatedAt: nowIso,
    };
    const before = get().xp();
    const questProgress = [...get().questProgress.filter((q) => q.questId !== row.questId), row];
    const have = new Set(get().collectibles.map((c) => `${c.kind}:${c.itemId}`));
    const earned: Collectible[] = [];
    for (const reward of event.rewards) {
      const item = REWARD_TO_COLLECTIBLE[reward.kind]?.(reward);
      if (!item || have.has(`${item.kind}:${item.itemId}`)) continue;
      have.add(`${item.kind}:${item.itemId}`);
      earned.push({ ...item, unlockedAt: nowIso });
    }
    set({
      questProgress,
      collectibles: [...get().collectibles, ...earned],
      ...zoneFields(get().profile, questProgress, get().progress),
    });
    enqueue(() => r.deps.repo.putQuestProgress(row));
    const seals = get().profile?.settings.seals ?? [];
    if (event.noMistakes && !seals.includes(event.questId)) {
      void get().saveSettings({ seals: [...seals, event.questId] });
    }
    for (const item of earned) enqueue(() => r.deps.repo.addCollectible(item));
    recordSession(event);
    // A quest counts one time. A later run can add the star.
    const had = old ? questXp(old, r.questKinds) : {};
    const has = questXp(row, r.questKinds);
    const { quest = 0, star = 0 } = has;
    const parts = {
      ...get().xpGain?.parts,
      quest: quest - (had.quest ?? 0),
      star: star - (had.star ?? 0),
    };
    set({ xpGain: { parts, before, after: get().xp() } });
    signal((id) => ({ id, type: 'quest_completed', questId: event.questId }));
  }

  /** Zone, open zones and the next quest, from the player data. */
  function zoneFields(
    profile: PlayerProfile | null,
    questProgress: QuestProgress[],
    progress: Record<WordId, WordProgress>,
  ): Pick<GameState, 'zone' | 'openZones' | 'newZone' | 'nextQuestId'> {
    const r = runtime();
    const visited = profile?.settings.visitedZones ?? [];
    const open = openZones(r.zones, questProgress, Object.values(progress), r.deps.now(), visited);
    const zone = activeZone(profile?.settings.zone, open);
    const file = r.zones.find((z) => z.file.zone === zone)?.file ?? r.zones[0]?.file;
    return {
      zone,
      openZones: open,
      newZone: newZone(open, [1, ...visited]),
      nextQuestId: file ? (nextQuest(file, questProgress)?.id ?? null) : null,
    };
  }

  function apply(events: QuestEvent[]): void {
    const r = runtime();
    for (const event of events) {
      switch (event.type) {
        case 'word_introduced':
          if (!get().progress[event.wordId]) {
            setProgress(createProgress(event.wordId, r.deps.now()));
          }
          break;
        case 'word_reviewed':
          review(event.wordId, event.rating, event.taskType, event.correct);
          break;
        case 'word_lookup': {
          const now = r.deps.now();
          setProgress(
            recordLookup(get().progress[event.wordId] ?? createProgress(event.wordId, now), now),
          );
          break;
        }
        case 'setting_changed': {
          const patch =
            event.setting === 'playerName'
              ? { playerName: event.value }
              : { addressForm: event.value };
          const profile = get().profile;
          if (profile) set({ profile: { ...profile, ...patch } });
          enqueue(() => r.deps.repo.saveProfile(patch));
          break;
        }
        case 'quest_completed':
          completeQuest(event);
          break;
        case 'audio_cue':
          signal((id) => ({ id, type: 'audio_cue', what: event.what, rate: event.rate }));
          break;
        default:
          break;
      }
    }
  }

  function saveResume(): void {
    const r = runtime();
    const run = r.run;
    // A review is built from the due words of today: it is not resumed.
    if (run && (isReviewQuest(run.questId) || isChallengeQuest(run.questId))) return;
    const resume = run && !run.finished ? { questId: run.questId, runState: run } : null;
    const profile = get().profile;
    if (profile) set({ profile: { ...profile, settings: { ...profile.settings, resume } } });
    set({ canResume: resume !== null });
    if (resume === null) {
      // After the completion writes: a stop between them must not lose the quest.
      enqueue(() => r.deps.repo.saveProfile({ settings: { resume: null } }));
      return;
    }
    r.latestRun = resume;
    if (r.resumeQueued) return;
    r.resumeQueued = true;
    enqueue(() => {
      r.resumeQueued = false;
      return r.deps.repo.saveProfile({ settings: { resume: r.latestRun } });
    });
  }

  function buildContext(quest: Quest): QuestContext {
    const r = runtime();
    const settings = get().profile?.settings;
    return {
      quest,
      words: r.content.words,
      letters: r.content.letters,
      checkAnswer,
      zone: quest.zone,
      settings: settings
        ? {
            englishHints: settings.englishHints,
            captions: get().hasVoice ? settings.captions : 'always',
          }
        : undefined,
      knownWordIds: new Set(Object.keys(get().progress)),
      instructionMode: r.zones.find((z) => z.file.zone === quest.zone)?.file.instructions ?? 'en',
    };
  }

  /** Less help in a challenge: English only on request, Spanish instructions. */
  function challengeContext(ctx: QuestContext): QuestContext {
    return {
      ...ctx,
      settings: {
        englishHints: 'onRequest',
        captions: get().hasVoice ? 'afterAnswer' : 'always',
      },
      instructionMode: (ctx.zone ?? 1) >= 3 ? 'es' : 'es_on_tap',
    };
  }

  /** Starts a practice round (the review, the well of echoes, a challenge). It is never saved. */
  function startPractice(quest: Quest, harder = false): void {
    const r = runtime();
    const ctx = harder ? challengeContext(buildContext(quest)) : buildContext(quest);
    r.ctx = ctx;
    r.sessionKind = harder ? 'speak' : quest.id === ECHO_QUEST_ID ? 'listen' : 'review';
    r.sessionId = r.deps.uuid();
    r.sessionStartedAt = r.deps.now().toISOString();
    const profile = get().profile;
    const started = createQuestRun(ctx, {
      playerName: profile?.playerName ?? null,
      addressForm: profile?.addressForm ?? null,
      seed: Math.floor(r.deps.random() * 2 ** 31),
    });
    r.run = started.state;
    apply(started.events);
    r.answers = [];
    r.asked = null;
    set({
      phase: 'quest',
      questId: quest.id,
      view: currentView(r.run, ctx),
      xpGain: null,
      roundResult: null,
      answerClock: null,
      answerPoints: null,
    });
    timeAnswers([]);
  }

  /** The input of a round of El Pozo de los Ecos, or null when the game is not in the content. */
  function echoInput(): EchoInput | null {
    const r = runtime();
    if (!r.echo) return null;
    return {
      progress: Object.values(get().progress),
      words: r.content.words,
      finished: finishedQuests(),
      hasAudio: (speaker, text) => findVoiceFile(voiceFiles, text, speaker) !== null,
      title: r.echo.title,
      seed: Math.floor(r.deps.random() * 2 ** 31),
    };
  }

  /** The quests that the player finished, oldest first. */
  function finishedQuests(): Quest[] {
    const r = runtime();
    const rows = [...get().questProgress].sort((a, b) =>
      (a.completedAt ?? '').localeCompare(b.completedAt ?? ''),
    );
    return rows.flatMap((row) => {
      const quest = row.status === 'completed' ? r.content.quests.get(row.questId) : undefined;
      return quest ? [quest] : [];
    });
  }

  async function load(): Promise<void> {
    const r = runtime();
    const [profile, words, questProgress, collectibles, sessions] = await Promise.all([
      r.deps.repo.getProfile(),
      r.deps.repo.getAllWordProgress(),
      r.deps.repo.getAllQuestProgress(),
      r.deps.repo.getCollectibles(),
      r.deps.repo.getSessions(),
    ]);
    const progress: Record<WordId, WordProgress> = {};
    for (const row of words) progress[row.wordId] = row;
    set({
      profile,
      progress,
      questProgress,
      collectibles,
      ...zoneFields(profile, questProgress, progress),
      canResume: Boolean(profile.settings.resume),
      newWordsToday: newWordsOn(sessions, r.deps.now()),
      sessionXp: sessionsXp(sessions),
    });
  }

  return {
    phase: 'loading',
    error: null,
    profile: null,
    progress: {},
    questProgress: [],
    collectibles: [],
    nextQuestId: null,
    zone: 1,
    openZones: [1],
    newZone: null,
    canResume: false,
    questId: null,
    view: null,
    signals: [],
    hasVoice: true,
    newWordsToday: 0,
    sessionXp: 0,
    xpGain: null,
    answerClock: null,
    answerPoints: null,
    roundResult: null,

    xp() {
      return rt ? get().sessionXp + questsXp(get().questProgress, rt.questKinds) : 0;
    },

    setVoice(hasVoice) {
      set({ hasVoice });
    },

    async init(deps) {
      try {
        const checked = requireContent();
        const zoneBundle = checked.bundle.zones.find((z) => z.dirZone === 1);
        if (!zoneBundle?.zone) throw new Error('Zone 1 content is missing.');
        const zones: ZoneEntry[] = checked.bundle.zones
          .filter((z) => z.zone !== undefined)
          .map((z) => ({
            file: z.zone!.data,
            coreWordIds: (z.words?.data.words ?? [])
              .filter((w) => w.core !== false)
              .map((w) => w.id),
          }))
          .sort((a, b) => a.file.zone - b.file.zone);
        rt = {
          deps: {
            repo: deps.repo,
            now: deps.now ?? (() => new Date()),
            uuid: deps.uuid ?? (() => crypto.randomUUID()),
            random: deps.random ?? Math.random,
          },
          content: indexContent(checked),
          zones,
          questKinds: new Map(
            zones.flatMap(({ file }) =>
              file.quests.map((q): [string, QuestKind] => [q.id, q.kind]),
            ),
          ),
          echo: checked.bundle.echo?.data ?? null,
          challenge: checked.bundle.challenge?.data ?? null,
          coreWordIds: (zoneBundle.words?.data.words ?? [])
            .filter((w) => w.core !== false)
            .map((w) => w.id),
          run: null,
          ctx: null,
          sessionId: null,
          sessionKind: 'new',
          sessionStartedAt: null,
          answers: [],
          asked: null,
          queue: Promise.resolve(),
          resumeQueued: false,
          latestRun: null,
          signalId: 0,
        };
        await load();
        set({ phase: 'door', error: null });
      } catch (error) {
        set({ phase: 'error', error: error instanceof Error ? error.message : String(error) });
      }
    },

    async reload() {
      if (!rt || get().phase === 'quest') return;
      await rt.queue;
      await load();
    },

    async startQuest(questId) {
      const r = runtime();
      const saved = get().profile?.settings.resume ?? null;
      const id = questId ?? saved?.questId ?? get().nextQuestId;
      const written = id ? r.content.quests.get(id) : undefined;
      if (!written) return;

      const quest = withRecall(written, r.content.words);
      let ctx = buildContext(quest);
      let resumed = saved?.questId === quest.id ? resumeQuestRun(saved.runState, ctx) : null;
      if (saved && resumed?.ok === false && resumed.reason === 'content_changed') {
        // A run that started before the recall round existed: finish it as it was.
        const plain = buildContext(written);
        const again = resumeQuestRun(saved.runState, plain);
        if (again.ok) [ctx, resumed] = [plain, again];
      }
      r.ctx = ctx;
      // A quest that is played again has no new words: it is a review.
      r.sessionKind = get().questProgress.some((q) => q.questId === id && q.status === 'completed')
        ? 'review'
        : 'new';
      r.sessionId = r.deps.uuid();
      r.sessionStartedAt = r.deps.now().toISOString();

      if (resumed?.ok) {
        r.run = resumed.state;
      } else {
        const profile = get().profile;
        const started = createQuestRun(ctx, {
          playerName: profile?.playerName ?? null,
          addressForm: profile?.addressForm ?? null,
          seed: Math.floor(r.deps.random() * 2 ** 31),
        });
        r.run = started.state;
        apply(started.events);
        const done = get().questProgress.some(
          (q) => q.questId === quest.id && q.status === 'completed',
        );
        if (!done) {
          const row: QuestProgress = {
            questId: quest.id,
            status: 'in_progress',
            bestAccuracy: null,
            completedAt: null,
            updatedAt: r.sessionStartedAt,
          };
          set((s) => ({
            questProgress: [...s.questProgress.filter((q) => q.questId !== row.questId), row],
          }));
          enqueue(() => r.deps.repo.putQuestProgress(row));
        }
      }
      saveResume();
      set({
        phase: 'quest',
        questId: quest.id,
        view: currentView(r.run, ctx),
        xpGain: null,
        roundResult: null,
      });
    },

    async startEcho() {
      const input = echoInput();
      const quest = input && buildEchoQuest(input);
      if (quest) startPractice(quest);
    },

    canEcho() {
      if (!rt) return false;
      const input = echoInput();
      return input !== null && buildEchoQuest(input) !== null;
    },

    async startChallenge(questId) {
      const r = runtime();
      const quest = r.content.quests.get(questId);
      const text = r.challenge;
      const done = get().questProgress.some(
        (q) => q.questId === questId && q.status === 'completed',
      );
      if (!quest || !text || !done) return;
      startPractice(buildChallengeQuest(quest, text), true);
    },

    challengeInfo() {
      return rt?.challenge ?? null;
    },

    async startReview(mode = 'due') {
      const r = runtime();
      const quest = buildReviewQuest({
        progress: Object.values(get().progress),
        words: r.content.words,
        now: r.deps.now(),
        finished: finishedQuests(),
        voice: get().hasVoice,
        mode,
        seed: Math.floor(r.deps.random() * 2 ** 31),
        recent: recentSentences(),
      });
      if (!quest) return;
      rememberSentences(roundSentences(quest));
      startPractice(quest);
    },

    dueCount() {
      if (!rt) return 0;
      const progress = Object.values(get().progress);
      return (
        reviewSize(progress, rt.content.words, rt.deps.now()) +
        unmetWordIds(finishedQuests(), progress, rt.content.words).length
      );
    },

    canPractise() {
      if (!rt) return false;
      return practiceWordIds(Object.values(get().progress), rt.content.words, 4).length >= 4;
    },

    dispatch(action) {
      const r = runtime();
      if (!r.run || !r.ctx) return;
      const result = questReducer(r.run, action, r.ctx);
      if (result.ignored) return;
      r.run = result.state;
      apply(result.events);
      timeAnswers(result.events);
      saveResume();
      if (result.state.finished) {
        r.run = null;
        r.ctx = null;
        set({ phase: 'door', questId: null, view: null });
      } else {
        set({ view: currentView(result.state, r.ctx) });
      }
    },

    practiseWord(wordId, rating, taskType, correct) {
      if (runtime().content.words.has(wordId)) review(wordId, rating, taskType, correct);
    },

    recordPractice({ startedAt, words, accuracy, kind }) {
      const r = runtime();
      const session: SessionRecord = {
        id: r.deps.uuid(),
        startedAt,
        endedAt: r.deps.now().toISOString(),
        newWords: 0,
        reviewedWords: words,
        accuracy,
      };
      addSession(session, kind);
      set(zoneFields(get().profile, get().questProgress, get().progress));
    },

    leaveQuest() {
      const r = runtime();
      // The time counts too when the player stops before the end.
      if (r.sessionId && r.sessionStartedAt) {
        const session: SessionRecord = {
          id: r.sessionId,
          startedAt: r.sessionStartedAt,
          endedAt: r.deps.now().toISOString(),
          newWords: 0,
          reviewedWords: 0,
          accuracy: null,
        };
        r.sessionId = null;
        if (sessionMinutes(session) > 0) addSession(session, r.sessionKind);
      }
      // The run stays saved in the profile, so the player can continue later.
      r.run = null;
      r.ctx = null;
      set({ phase: 'door', questId: null, view: null, answerClock: null, answerPoints: null });
    },

    async saveJournal(pageId, text) {
      const r = runtime();
      const journal = { ...(get().profile?.settings.journal ?? {}) };
      const clean = text.trim();
      const before = journal[pageId];
      if (clean === '') delete journal[pageId];
      else {
        journal[pageId] = { text: clean, updatedAt: r.deps.now().toISOString() };
        // Feedback stays while it is for the same text.
        if (before?.feedback?.forText === clean) journal[pageId].feedback = before.feedback;
      }
      await get().saveSettings({ journal });
    },

    async saveJournalFeedback(pageId, feedback) {
      const journal = { ...(get().profile?.settings.journal ?? {}) };
      const entry = journal[pageId];
      if (entry === undefined || entry.text !== feedback.forText) return;
      journal[pageId] = { ...entry, feedback };
      await get().saveSettings({ journal });
    },

    async saveLetter(letterId, text, feedback) {
      const r = runtime();
      const clean = text.trim();
      if (clean === '') return;
      const letters = { ...(get().profile?.settings.letters ?? {}) };
      letters[letterId] = {
        text: clean,
        sentAt: r.deps.now().toISOString(),
        ...(feedback !== undefined && feedback.forText === clean ? { feedback } : {}),
      };
      await get().saveSettings({ letters });
    },

    async travelTo(zone) {
      const { openZones: open, profile } = get();
      if (!open.includes(zone)) return;
      const visited = profile?.settings.visitedZones ?? [];
      await get().saveSettings({
        zone,
        visitedZones: visited.includes(zone) ? visited : [...visited, zone],
      });
      set(zoneFields(get().profile, get().questProgress, get().progress));
    },

    loadSessions() {
      return runtime().deps.repo.getSessions();
    },

    loadReviews() {
      return runtime().deps.repo.getReviews();
    },

    async saveSettings(patch) {
      const r = runtime();
      const profile = get().profile;
      if (profile) set({ profile: { ...profile, settings: { ...profile.settings, ...patch } } });
      enqueue(() => r.deps.repo.saveProfile({ settings: patch }));
      await r.queue;
    },

    async savePlayer({ playerName, addressForm, character }) {
      const r = runtime();
      const name = playerName === undefined ? null : cleanPlayerName(playerName);
      const who = {
        ...(name !== null ? { playerName: name } : {}),
        ...(addressForm !== undefined ? { addressForm } : {}),
      };
      const settings: Partial<PlayerSettings> = character ? { character } : {};
      const profile = get().profile;
      // The saved run has its own copy of the name and the form.
      const resume = profile?.settings.resume;
      if (resume && Object.keys(who).length > 0) {
        settings.resume = { ...resume, runState: { ...(resume.runState as object), ...who } };
      }
      if (r.run && r.ctx) {
        r.run = { ...r.run, ...who };
        set({ view: currentView(r.run, r.ctx) });
      }
      if (profile) {
        set({ profile: { ...profile, ...who, settings: { ...profile.settings, ...settings } } });
      }
      enqueue(() => r.deps.repo.saveProfile({ ...who, settings }));
      await r.queue;
    },

    takeSignals() {
      const signals = get().signals;
      if (signals.length > 0) set({ signals: [] });
      return signals;
    },

    masteryOf(wordId) {
      return masteryState(get().progress[wordId], runtime().deps.now());
    },

    villageColour() {
      const r = runtime();
      return villageColourLevel(r.coreWordIds, get().progress, r.deps.now());
    },

    async flush() {
      if (rt) await rt.queue;
    },
  };
});

/** For tests: forget the runtime and all state. */
export function resetGameStore(): void {
  rt = null;
  useGameStore.setState({
    phase: 'loading',
    error: null,
    profile: null,
    progress: {},
    questProgress: [],
    collectibles: [],
    nextQuestId: null,
    zone: 1,
    openZones: [1],
    newZone: null,
    canResume: false,
    questId: null,
    view: null,
    signals: [],
    hasVoice: true,
    newWordsToday: 0,
    sessionXp: 0,
    xpGain: null,
    answerClock: null,
    answerPoints: null,
    roundResult: null,
  });
}
