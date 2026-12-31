/**
 * The sounds of the places and the music of the regions. It follows the scene on
 * screen, the voice, the microphone and the settings. App.tsx calls it one time.
 */
import { useEffect } from 'react';
import { useModeStore } from '@/modes/modeStore';
import { useSceneStore } from '@/scenes/sceneStore';
import { useOpening } from '@/opening/openingStore';
import { useListening } from '@/services/speech';
import { sharedAudio, suspendAudio } from '@/sound/context';
import { SoundEngine } from '@/sound/engine';
import { layersFor, mixFor, type Moment } from '@/sound/mix';
import { placeOf, themeOf } from '@/sound/places';
import { useVolumeStore } from '@/sound/settings';
import { THEMES } from '@/sound/themes';
import { useAuthStore } from '@/store/authStore';
import { useGameStore } from '@/store/gameStore';
import { useVoice } from '@/ui/audio';

/** Shorter than the look-ahead of the engine, so a slow frame makes no gap. */
const TICK_MS = 600;

/** The game is open: not the opening film, not the loading screen, not an error, not the login. */
function gameOpen(): boolean {
  const { stage } = useOpening.getState();
  if (stage === 'film' || stage === 'title') return false;
  const { phase } = useGameStore.getState();
  if (phase !== 'door' && phase !== 'quest') return false;
  const auth = useAuthStore.getState().status;
  return auth === 'signedIn' || auth === 'local';
}

function moment(): Moment {
  const { phase, view } = useGameStore.getState();
  if (useModeStore.getState().sceneId !== null) return 'task';
  if (phase !== 'quest') return 'home';
  return view?.kind === 'task' ? 'task' : 'story';
}

function startSoundWorld(): () => void {
  let engine: SoundEngine | null = null;
  let timer: number | undefined;

  const update = (): void => {
    if (document.hidden) return;
    const { music, places } = useVolumeStore.getState();
    const open = gameOpen() && (music !== 'off' || places !== 'off');
    if (!engine) {
      const audio = open ? sharedAudio() : null;
      if (!audio) return;
      engine = new SoundEngine(audio, audio.destination);
      timer = window.setInterval(() => {
        sharedAudio(); // Runs again if the browser stopped it.
        engine?.tick();
      }, TICK_MS);
    }
    const scene = useSceneStore.getState().sceneId;
    const night = useModeStore.getState().mode === 'lantern';
    const theme = themeOf(scene);
    engine.setLayers(
      layersFor(gameOpen() ? useGameStore.getState().villageColour() : 0, THEMES[theme].fullBand),
    );
    engine.setMix(
      mixFor({
        music,
        places,
        moment: moment(),
        voice: useVoice.getState().playing,
        listening: useListening.getState().listening,
      }),
    );
    engine.setPlace(open && scene && places !== 'off' ? placeOf(scene, night) : null);
    engine.setTheme(open && music !== 'off' ? theme : null);
  };

  /** Sound can start after a tap only. A phone call can stop it, and the next tap starts it again. */
  const wake = (): void => {
    if (!gameOpen()) return;
    const { music, places } = useVolumeStore.getState();
    if (music === 'off' && places === 'off') return;
    sharedAudio();
    if (!engine) update();
  };
  const onVisibility = (): void => {
    if (document.hidden) suspendAudio();
    else if (engine) {
      sharedAudio();
      update();
    }
  };

  const stops = [
    useGameStore.subscribe((now, before) => {
      if (
        now.phase !== before.phase ||
        now.view !== before.view ||
        now.progress !== before.progress
      )
        update();
    }),
    useSceneStore.subscribe((now, before) => {
      if (now.sceneId !== before.sceneId) update();
    }),
    useModeStore.subscribe(update),
    useOpening.subscribe(update),
    useAuthStore.subscribe(update),
    useVolumeStore.subscribe(update),
    useVoice.subscribe(update),
    useListening.subscribe(update),
  ];
  const gestures = ['click', 'keyup', 'touchend'] as const;
  for (const name of gestures) document.addEventListener(name, wake, { passive: true });
  document.addEventListener('visibilitychange', onVisibility);

  return () => {
    for (const stop of stops) stop();
    for (const name of gestures) document.removeEventListener(name, wake);
    document.removeEventListener('visibilitychange', onVisibility);
    window.clearInterval(timer);
    engine?.dispose();
    engine = null;
  };
}

export function useSoundWorld(): void {
  useEffect(startSoundWorld, []);
}
