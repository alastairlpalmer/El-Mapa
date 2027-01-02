/**
 * The kind of work of a visit: review, new words, listening or speaking. Pure functions.
 *
 * The game saves the kind when a visit ends. Older visits have none: their words say it.
 */
import type { OutsideEntry, SessionRecord, StudyKind, StudySave } from '@/engine/contracts';

/** The order of the day: old words first, and new words close to the speaking. */
export const KINDS = ['review', 'listen', 'new', 'speak'] as const satisfies readonly StudyKind[];

/** Kinds that are kept. Only the last days use them. */
const KEEP_KINDS = 300;
/** About two years with two entries a day. */
const KEEP_OUTSIDE = 1500;

export const NO_STUDY: StudySave = { kinds: [], outside: [] };

export function kindOf(study: StudySave | undefined): (session: SessionRecord) => StudyKind {
  const saved = new Map((study?.kinds ?? []).map((k) => [k.id, k.kind]));
  return (session) =>
    saved.get(session.id) ??
    (session.newWords === 0 && session.reviewedWords > 0 ? 'review' : 'new');
}

export function withKind(study: StudySave = NO_STUDY, id: string, kind: StudyKind): StudySave {
  return { ...study, kinds: [...study.kinds, { id, kind }].slice(-KEEP_KINDS) };
}

export function withOutside(study: StudySave = NO_STUDY, entry: OutsideEntry): StudySave {
  return { ...study, outside: [...study.outside, entry].slice(-KEEP_OUTSIDE) };
}

export function withoutOutside(study: StudySave = NO_STUDY, id: string): StudySave {
  return { ...study, outside: study.outside.filter((entry) => entry.id !== id) };
}
