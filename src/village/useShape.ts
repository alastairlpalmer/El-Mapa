import { useSyncExternalStore } from 'react';
import type { Shape } from '@/village/plan';

/** The same question as in village.css. */
const WIDE = '(orientation: landscape) and (min-height: 40.01rem)';
const query = () => (typeof window.matchMedia === 'function' ? window.matchMedia(WIDE) : null);

function subscribe(onChange: () => void): () => void {
  const wide = query();
  wide?.addEventListener('change', onChange);
  return () => wide?.removeEventListener('change', onChange);
}

/** The map has two paintings: a wide one, and a tall one for a phone. The tall one scrolls. */
export function useShape(): Shape {
  return useSyncExternalStore(subscribe, () => ((query()?.matches ?? true) ? 'wide' : 'tall'));
}
