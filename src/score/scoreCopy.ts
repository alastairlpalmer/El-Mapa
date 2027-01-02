/** English text for the score of the daily review. */
const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0');

export const SCORE_COPY = {
  // While the player answers.
  clock: 'Speed bonus',
  points: (n: number) => `${n} of 100 points`,

  // The end of a round.
  score: 'Your score',
  of: 'of 1,000',
  record: 'New best score',
  first: 'This is your first score. Beat it next time.',
  compare: (change: number, best: number) =>
    change === 0
      ? `The same as last time. Your best: ${best.toLocaleString('en-GB')}.`
      : `${signed(change)} from last time. Your best: ${best.toLocaleString('en-GB')}.`,
  accuracy: 'Accuracy',
  accuracyHelp: 'right first try',
  speed: 'Speed',
  seconds: (s: number) => `about ${s} s an answer`,
  streak: 'Longest run',
  streakHelp: 'right in a row',

  // The stats page.
  title: 'Your daily review scores',
  none: 'No score yet. Finish one daily review, and your graph starts here.',
  best: 'Best score',
  rounds: 'Last 5 rounds',
  before: '5 rounds before',
  scoreChart: 'Score',
  partsChart: 'Accuracy and speed',
  last: (n: number) => `Your last ${n} rounds`,
  one: 'Finish one more round to see a line.',
  help: 'Score: right on the first try gives most of the points, and speed gives the rest. 100% speed means: as fast as the full bonus needs. Each task has its own time.',
  table: 'Show the numbers',
  date: 'Date',
  time: 'Seconds',
  chartHelp: 'Use the left and right arrow keys to read each round.',

  // Settings.
  setting: 'Speed clock in the daily review',
  settingHelp: 'A bar shows your speed bonus. Off: the bar is hidden, and your speed still counts.',
};
