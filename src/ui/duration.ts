/** English text for times and dates on the stats page. Pure functions. */

const DAYS_IN_MONTH = 365.25 / 12;
const count = (n: number, unit: string) => `${n} ${unit}${n === 1 ? '' : 's'}`;

/** 75 -> "1h 15m". From 100 hours, only the hours. */
export function formatMinutes(minutes: number): string {
  const all = Math.round(minutes);
  const hours = Math.floor(all / 60);
  if (hours === 0) return `${all} min`;
  const rest = all % 60;
  const text = `${hours.toLocaleString('en-GB')}h`;
  return rest === 0 || hours >= 100 ? text : `${text} ${rest}m`;
}

/** 400 -> "1 year and 1 month". An estimate does not need more detail. */
export function formatDays(days: number): string {
  if (days < DAYS_IN_MONTH * 2) return count(Math.max(1, Math.round(days / 7)), 'week');
  const months = Math.round(days / DAYS_IN_MONTH);
  const years = Math.floor(months / 12);
  const rest = months % 12;
  if (years === 0) return count(months, 'month');
  return rest === 0 ? count(years, 'year') : `${count(years, 'year')} and ${count(rest, 'month')}`;
}

export function formatMonth(date: Date): string {
  return date.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
}

/** An ISO time -> "30 Dec", on the player's calendar. */
export function formatDay(iso: string): string {
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

/** "2026-12-30" -> "Wed" */
export function formatWeekday(day: string): string {
  return new Date(day).toLocaleDateString('en-GB', { weekday: 'short', timeZone: 'UTC' });
}
