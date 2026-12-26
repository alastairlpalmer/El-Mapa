/**
 * Keeps the painted scene in step with the game: which scene, the look of each
 * object, the village colour, focus mode, the highlight, and the restoration
 * effect. It also plays the audio cues of the quest runner.
 */
import { useEffect, useRef } from 'react';
import type { ObjectVisualState } from '@/scenes/types';
import { sceneController, useSceneStore } from '@/scenes/sceneStore';
import { lookKey, lookLayers } from '@/player/look';
import { usePlayerLook } from '@/player/usePlayer';
import { homeObject, useHomeItems } from '@/progress/useProgress';
import { useGameStore } from '@/store/gameStore';
import { playSpanish, useVoice } from '@/ui/audio';
import { bookContent, objectOfWord, wordObjectEntries } from '@/ui/contentLookup';
import { playSound } from '@/ui/sfx';
import { feedbackCue } from '@/app/feedbackCue';
import { HOME_AFTER } from '@/app/home';
import { useRewardStore } from '@/app/rewardStore';
import { useModeStore } from '@/modes/modeStore';
import { villageColourLevel } from '@/learner/mastery';
import { zoneOfQuest } from '@/visit/visitData';

/** The scene behind the front door and before the first quest step sets one. */
const DOOR_SCENE = 'casa.outside';
/** The home after the Prologue: the hall, where unreviewed words fade. */
const HOME_SCENE = 'casa.hall';

export function useSceneDirector(): void {
  const phase = useGameStore((s) => s.phase);
  const view = useGameStore((s) => s.view);
  const progress = useGameStore((s) => s.progress);
  const signals = useGameStore((s) => s.signals);
  const reducedMotion = useGameStore((s) => s.profile?.settings.reducedMotion ?? false);
  const rects = useSceneStore((s) => s.rects);
  const restoring = useRef(new Set<string>());

  const atHome = useGameStore((s) =>
    s.questProgress.some((q) => q.questId === HOME_AFTER && q.status === 'completed'),
  );
  // After the Prologue, the screen between sessions is the hall of La Casa.
  const restScene = atHome ? HOME_SCENE : DOOR_SCENE;
  // A game outside the story shows its own place.
  const modeScene = useModeStore((s) => s.sceneId);
  const person = useModeStore((s) => s.person);
  const night = useModeStore((s) => s.mode === 'lantern' && s.sceneId !== null);
  const dayScene =
    phase === 'quest' && view && view.kind !== 'finished' ? (view.sceneId ?? restScene) : restScene;
  const sceneId = modeScene ?? dayScene;
  const visited = useModeStore((s) => s.questId);
  const inLantern = useModeStore((s) => s.mode === 'lantern');
  const stepKey = view && view.kind !== 'finished' ? `${view.stepId}:${view.pass}` : phase;

  // The lantern brings its own dark, so its places keep their painted light. A quest keeps the
  // hour of the story: a task can ask for "good morning".
  const world = inLantern ? 'painted' : phase === 'quest' ? 'story' : 'clock';
  useEffect(() => {
    sceneController.setWorldMode(world);
  }, [world]);

  useEffect(() => {
    void sceneController.setScene(sceneId).catch((error: unknown) => console.error(error));
  }, [sceneId]);

  // The player is at home between the quests.
  const look = usePlayerLook();
  const inHall = atHome && phase === 'door' && !night && sceneId === HOME_SCENE;
  useEffect(() => {
    if (!inHall) {
      sceneController.setPlayer(null);
      return;
    }
    const { behind, face, front } = lookLayers(look);
    sceneController.setPlayer({
      key: lookKey(look),
      behind,
      front,
      faces: {
        rest: face('rest'),
        blink: face('blink'),
        talkA: face('talk-a'),
        talkO: face('talk-o'),
        happy: face('happy'),
        puzzled: face('puzzled'),
      },
    });
  }, [look, inHall]);

  // The things that the player got with the levels. Not in a quest: there, the things are the task.
  const home = useHomeItems();
  useEffect(() => {
    const shown = inHall ? home.filter((item) => item.shown) : [];
    sceneController.setExtras(shown.map((item) => homeObject(item.id)));
  }, [home, inHall]);

  useEffect(() => {
    sceneController.setReducedMotion(reducedMotion);
  }, [reducedMotion]);

  // Signals first, so a restoration is marked before the states below are set.
  useEffect(() => {
    if (signals.length === 0) return;
    const store = useGameStore.getState();
    for (const signal of store.takeSignals()) {
      if (signal.type === 'word_restored') {
        const objectId = objectOfWord(signal.wordId);
        if (!objectId) continue;
        restoring.current.add(objectId);
        useRewardStore.getState().show(signal.wordId, objectId);
        void sceneController
          .restoreObject(objectId, store.masteryOf(signal.wordId))
          .finally(() => restoring.current.delete(objectId));
      } else if (signal.type === 'audio_cue') {
        const current = useGameStore.getState().view;
        if (current?.kind !== 'task') continue;
        const { speak, speaker } = current.feedback ?? {};
        const answer = speak ? { speak, speaker: speaker ?? undefined } : null;
        const sound = signal.what === 'prompt' ? current.prompt : answer;
        if (sound) void playSpanish(sound, signal.rate);
      }
    }
  }, [signals]);

  useEffect(() => {
    const store = useGameStore.getState();
    const states: Record<string, ObjectVisualState> = {};
    for (const [wordId, objectId] of wordObjectEntries()) {
      if (restoring.current.has(objectId)) continue;
      states[objectId] = progress[wordId] ? store.masteryOf(wordId) : 'unmet';
    }
    sceneController.setObjectStates(states);
  }, [progress]);

  // The village colour changes between tasks only (art bible).
  useEffect(() => {
    if (phase === 'loading' || phase === 'error') return;
    const store = useGameStore.getState();
    // A visit shows the colour that the player brought back to that region.
    const words = visited ? bookContent().coreWordIds.get(zoneOfQuest(visited)) : undefined;
    sceneController.setVillageColour(
      words ? villageColourLevel(words, store.progress, new Date()) : store.villageColour(),
    );
  }, [phase, stepKey, sceneId, visited]);

  const focus = night || (phase === 'quest' && view?.kind === 'task');
  useEffect(() => {
    sceneController.setFocusMode(focus);
  }, [focus]);

  // Highlight: the object to name, or the speaker if the scene has them.
  const said = view?.kind === 'line' ? view.line : view?.kind === 'task' ? view.prompt : null;
  const speaker = said?.speaker ?? person;
  const speakerId = speaker
    ? (Object.keys(rects).find((id) => id === speaker || id.endsWith(`.${speaker}`)) ?? null)
    : null;
  let highlight: string | null = null;
  if (view?.kind === 'task') {
    if (view.response.mode === 'text' && view.response.object)
      highlight = view.response.object.objectId;
    else highlight = speakerId;
  }
  useEffect(() => {
    sceneController.highlightObject(highlight);
  }, [highlight]);

  // The speaker moves their mouth while the voice plays.
  const voice = useVoice((s) => s.playing);
  const speaking = voice ? speakerId : null;
  useEffect(() => {
    sceneController.setSpeaking(speaking);
  }, [speaking]);

  // An answer: one soft sound, and the face of the speaker.
  const cue = feedbackCue(view);
  const cueKey = cue?.key ?? null;
  useEffect(() => {
    const answered = useGameStore.getState().view;
    const now = feedbackCue(answered);
    // A tap on the hint button raises the hint level. It is not a new answer.
    if (!now || document.activeElement?.matches('[data-hint]')) return;
    if (now.sound) {
      const run = answered?.kind === 'task' ? answered.progress.run : 0;
      playSound(now.sound, now.sound === 'correct' ? run : 0);
    }
    if (now.mood && speakerId) sceneController.react(speakerId, now.mood);
    // The speaker does not change inside one feedback.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cueKey]);

  // The end of a quest, and paper that opens.
  const page = phase === 'quest' ? (view?.kind ?? null) : null;
  useEffect(() => {
    if (page === 'summary') playSound('complete');
    if (page === 'letter') playSound('paper');
  }, [page]);
}
