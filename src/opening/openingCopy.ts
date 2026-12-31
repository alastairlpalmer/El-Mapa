/** English interface text for the opening film. The Spanish words are in content/story/opening.json. */
export const OPENING_COPY = {
  label: 'The story of the game',
  skip: 'Skip',
  sound: 'Sound on',
  /** With reduced motion: one still picture, and the player goes on. */
  go: 'Continue',
  lines: [
    'Your great-aunt Rosa is lost inside a magic map.',
    'Follow her through Spain, the Americas and 800 years.',
    'Every Spanish word you learn brings the colour back.',
  ],
  still: 'Your great-aunt Rosa is lost inside a magic map. Learn Spanish to find her.',
  setting: 'Opening film',
  settingHelp: 'It plays each time you open the game.',
} as const;
