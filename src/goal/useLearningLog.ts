import { useEffect, useMemo, useState } from 'react';
import type { ReviewLogEntry, SessionRecord } from '@/engine/contracts';
import { localDate } from '@/learner/stats';
import { weekPlan, type WeekPlan } from '@/learner/weekPlan';
import { useGameStore } from '@/store/gameStore';

export interface LearningLog {
  sessions: SessionRecord[];
  reviews: ReviewLogEntry[];
  /** When the log was read. */
  now: Date;
}

/** All visits and answers. Read again after a visit, and when the player comes back to the page. */
export function useLearningLog(): LearningLog | null {
  const sessionXp = useGameStore((s) => s.sessionXp);
  const [log, setLog] = useState<LearningLog | null>(null);
  useEffect(() => {
    let live = true;
    const read = async () => {
      const store = useGameStore.getState();
      await store.flush();
      const [sessions, reviews] = await Promise.all([store.loadSessions(), store.loadReviews()]);
      if (live) setLog({ sessions, reviews, now: new Date() });
    };
    const onShow = () => {
      if (document.visibilityState === 'visible') void read();
    };
    void read();
    document.addEventListener('visibilitychange', onShow);
    return () => {
      live = false;
      document.removeEventListener('visibilitychange', onShow);
    };
  }, [sessionXp]);
  return log;
}

export function useWeekPlan(log: LearningLog | null): WeekPlan | null {
  const fluency = useGameStore((s) => s.profile?.settings.fluency);
  const progress = useGameStore((s) => s.progress);
  // A date from before the weeks existed has no first day. It starts today.
  useEffect(() => {
    if (!log || fluency?.finishBy === undefined || fluency.from !== undefined) return;
    const from = localDate(log.now.toISOString(), log.now.getTimezoneOffset());
    void useGameStore.getState().saveSettings({ fluency: { ...fluency, from } });
  }, [log, fluency]);
  return useMemo(
    () => (log ? weekPlan({ fluency, progress, ...log }) : null),
    [log, fluency, progress],
  );
}
