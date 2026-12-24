import { useEffect, useState } from 'react';

/** One mouth shape, in ms. The same time as in the scene (src/scenes/motion.ts). */
const MOUTH_MS = 130;
const MOUTHS = ['talk-a', 'rest', 'talk-o', 'talk-a', 'talk-o', 'rest'] as const;

/** The mouth of a face while a voice plays. Null = no voice, so the face rests. */
export function useMouth(talking: boolean): (typeof MOUTHS)[number] | null {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (!talking) return;
    const timer = setInterval(() => setTick((t) => t + 1), MOUTH_MS);
    return () => clearInterval(timer);
  }, [talking]);
  return talking ? (MOUTHS[tick % MOUTHS.length] ?? 'rest') : null;
}
