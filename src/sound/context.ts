/** The one AudioContext of the game. The effects, the music and the places share it. */
let context: AudioContext | null = null;

/** Browsers allow sound only after a tap or a key. */
function allowed(): boolean {
  if (typeof AudioContext === 'undefined') return false;
  return !navigator.userActivation || navigator.userActivation.hasBeenActive;
}

/**
 * The shared context before the first tap. Some browsers let a page that the player uses often
 * start with sound. If not, the context waits: `state` is not `running`.
 */
export function askForAudio(): AudioContext | null {
  if (typeof AudioContext === 'undefined' || typeof OfflineAudioContext === 'undefined')
    return null;
  try {
    context ??= new AudioContext();
  } catch {
    return null;
  }
  if (context.state !== 'running') context.resume().catch(() => undefined);
  return context;
}

/** The shared context, running. Null = no Web Audio here, or no tap yet. */
export function sharedAudio(): AudioContext | null {
  if (!allowed()) return null;
  try {
    context ??= new AudioContext();
  } catch {
    return null; // Too many contexts, or no audio device.
  }
  // Not only `suspended`: an iPhone also has `interrupted` (a phone call, the microphone).
  if (context.state !== 'running' && !document.hidden) context.resume().catch(() => undefined);
  return context;
}

/** Stops the clock of the audio while nobody looks at the game. */
export function suspendAudio(): void {
  if (context?.state === 'running') context.suspend().catch(() => undefined);
}
