import { useEffect, useState } from 'react';
import type { CharacterMood } from '@/scenes/types';
import { assetUrl } from '@/ui/asset';
import { useVoice } from '@/ui/audio';
import { portraitFaces } from '@/ui/portraits';

/** One mouth shape, in ms. The same time as in the scene (src/scenes/motion.ts). */
const MOUTH_MS = 130;
const MOUTHS = ['talk-a', 'rest', 'talk-o', 'talk-a', 'talk-o', 'rest'] as const;

/** The face of the speaker beside the line. It talks with the voice and reacts to the answer. */
export function Portrait({ speaker, mood }: { speaker: string; mood?: CharacterMood | null }) {
  const playing = useVoice((s) => s.playing);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => setTick((t) => t + 1), MOUTH_MS);
    return () => clearInterval(timer);
  }, [playing]);

  const faces = portraitFaces(speaker);
  if (!faces) return null;
  const face = playing ? (MOUTHS[tick % MOUTHS.length] ?? 'rest') : (mood ?? 'rest');
  const shown = face in faces ? face : 'rest';
  // All faces are in the page, so a change never waits for a file.
  return (
    <span className="portrait" data-face={shown} aria-hidden="true">
      {Object.entries(faces).map(([id, path]) => (
        <img key={id} src={assetUrl(path)} alt="" data-shown={id === shown ? 'true' : undefined} />
      ))}
    </span>
  );
}
