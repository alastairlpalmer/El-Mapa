/**
 * The sentences of the last daily reviews on this device. The next round uses other
 * ones. It is a small comfort, not progress: it is not in the save file or the sync.
 */
import { REVIEW_RECENT } from '@/learner/review';

const STORE_KEY = 'el-mapa.review-recent';

/** Oldest first. Empty when the browser has no storage. */
export function recentSentences(): string[] {
  try {
    const saved: unknown = JSON.parse(globalThis.localStorage.getItem(STORE_KEY) ?? '[]');
    return Array.isArray(saved) ? saved.filter((item) => typeof item === 'string') : [];
  } catch {
    return [];
  }
}

export function rememberSentences(sentences: readonly string[]): void {
  try {
    const list = [...recentSentences(), ...sentences].slice(-REVIEW_RECENT);
    globalThis.localStorage.setItem(STORE_KEY, JSON.stringify(list));
  } catch {
    // No storage: a sentence can come back sooner.
  }
}
