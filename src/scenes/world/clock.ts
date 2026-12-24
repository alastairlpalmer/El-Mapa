/**
 * The real clock and calendar of the player (art bible 6.2, PLAN "Real calendar").
 * Pure functions. `?hour=21` and `?date=2026-12-24` in the address replace the real values
 * for tests and screenshots.
 */
export type TimeOfDay = 'morning' | 'afternoon' | 'evening' | 'night';

export interface WorldMoment {
  time: TimeOfDay;
  /** From 1 December to 6 January: lights and snow in Villaluz. */
  christmas: boolean;
  /**
   * True in a quest. A place then keeps the hour of the story: "Buenos días" is a task in the
   * plaza, and a night sky would make the right answer look wrong.
   */
  story?: boolean;
}

/** Morning 6–11, afternoon 12–17, evening 18–20, night 21–5. */
export function timeOfDay(hour: number): TimeOfDay {
  if (hour >= 21 || hour < 6) return 'night';
  if (hour >= 18) return 'evening';
  return hour >= 12 ? 'afternoon' : 'morning';
}

/** `month` is 1 to 12. */
export function isChristmas(month: number, day: number): boolean {
  return month === 12 || (month === 1 && day <= 6);
}

export function readMoment(now: Date, search = ''): WorldMoment {
  const params = new URLSearchParams(search);
  const hour = /^\d{1,2}$/.test(params.get('hour') ?? '') ? Number(params.get('hour')) : NaN;
  const date = /^\d{4}-(\d{2})-(\d{2})$/.exec(params.get('date') ?? '');
  return {
    time: timeOfDay(hour <= 23 ? hour : now.getHours()),
    christmas: date
      ? isChristmas(Number(date[1]), Number(date[2]))
      : isChristmas(now.getMonth() + 1, now.getDate()),
  };
}
