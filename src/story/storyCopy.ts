/** English interface text for the arrival, the story page and the museum. No Spanish here. */
export const STORY_COPY = {
  arrival: {
    label: 'The arrival',
    skip: 'Skip',
    next: 'Next',
    lines: {
      village: 'Villaluz is a village that lost its colour.',
      house: 'Your great-aunt Rosa lived here. One year ago, she disappeared.',
      letter: 'She left her house to you.',
      map: 'On the wall there is a map. It opens only for people who speak.',
    },
  },
  story: {
    help: 'What happened so far. The newest page comes first.',
    favour: 'Favour',
    readLetter: (from: string) => `Read the letter from ${from}`,
    closeLetter: 'Put the letter away',
    nextPage: 'The next page is empty.',
  },
  museum: {
    count: (have: number, all: number) => `${have} of ${all}`,
    waits: 'Waits in',
  },
} as const;
