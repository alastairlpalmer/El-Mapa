import { useEffect, useMemo, useState } from 'react';
import type { ReviewLogEntry, SessionRecord } from '@/engine/contracts';
import { localDate } from '@/learner/stats';
import { weekPlan, type WeekPlan } from '@/learner/weekPlan';
import {
  dayPlan,
  newWordStop,
  recallShare,
  type DayPlan,
  type NewWordStop,
} from '@/learner/dayPlan';
import { kindsByDay, NO_MINUTES, wordEffort } from '@/learner/studyTime';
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
  const study = useGameStore((s) => s.profile?.settings.study);
  // A date from before the weeks existed has no first day. It starts today.
  useEffect(() => {
    if (!log || fluency?.finishBy === undefined || fluency.from !== undefined) return;
    const from = localDate(log.now.toISOString(), log.now.getTimezoneOffset());
    void useGameStore.getState().saveSettings({ fluency: { ...fluency, from } });
  }, [log, fluency]);
  return useMemo(
    () => (log ? weekPlan({ fluency, progress, study, ...log }) : null),
    [log, fluency, progress, study],
  );
}

export interface Today extends DayPlan {
  /** Why to stop new words, or null. */
  stop: NewWordStop | null;
  /** Words to review now. */
  waiting: number;
}

/** The four blocks of today. null = no finish date, so no plan. */
export function useToday(log: LearningLog | null, week: WeekPlan | null): Today | null {
  const progress = useGameStore((s) => s.progress);
  const study = useGameStore((s) => s.profile?.settings.study);
  const limit = useGameStore((s) => s.profile?.settings.newWordsPerDay);
  const waiting = useGameStore((s) => s.dueCount());
  return useMemo(() => {
    if (!log || !week || limit === undefined || week.minutes.week.need === 0) return null;
    const { sessions, reviews, now } = log;
    const offset = now.getTimezoneOffset();
    const today = localDate(now.toISOString(), offset);
    const stop = newWordStop({
      met: week.words.today.done,
      limit,
      waiting,
      recall: recallShare(reviews, now),
    });
    const plan = dayPlan({
      minutes: week.minutes.today.need,
      left: week.minutes.today.left,
      done: kindsByDay(sessions, reviews, offset, study).get(today) ?? NO_MINUTES,
      knownWords: wordEffort(progress, [], 0).learnt,
      waiting,
      stop,
    });
    return { ...plan, stop, waiting };
  }, [log, week, progress, study, limit, waiting]);
}
