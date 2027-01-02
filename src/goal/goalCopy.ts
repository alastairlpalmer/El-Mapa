/** English text for the work of today and of this week. */
export const GOAL_COPY = {
  title: 'Left to do',
  today: 'Today',
  week: 'This week',
  left: (time: string) => `${time} left`,
  done: 'Done',
  ahead: (time: string) => `${time} ahead`,
  open: 'Open the stats',
  todayLeft: 'Left today',
  weekLeft: 'Left this week',
  status: {
    open: 'The week ends on Sunday. Extra time today makes the next days shorter.',
    behind: 'The week ends on Sunday. Do today’s amount, and a little more when you can.',
    today: 'Today is done. Do more now to get ahead on the week.',
    ahead: (time: string) => `You are ${time} ahead. The next days of this week are shorter.`,
    week: 'This week is done. Extra time now makes the next weeks shorter.',
  },
  time: 'time',
  words: 'new words',
  of: (done: string, need: string) => `${done} of ${need}`,
} as const;
