import type { PlaceId } from '@/village/plan';

/** English interface text of the village map. The Spanish names are in content/village/village.json. */
export const VILLAGE_COPY = {
  map: 'The village',
  /** What each place opens, in one or two words. */
  opens: {
    plaza: 'Next quest',
    fountain: 'Talk to people',
    garden: 'Review',
    home: 'Your home',
    post: 'Messenger',
    workshop: 'Word rules',
    well: 'Echo well',
    lamp: 'Night walk',
    painting: 'Gallery',
    museum: 'Museum',
    library: 'Story',
    school: 'Journal',
    tower: 'Stats',
    world: 'Travel map',
  } satisfies Record<PlaceId, string>,
  practice: 'Practice',
  playAgain: 'Play again',
  next: 'Your next step',
  fresh: 'New',
  toPlay: (n: number) => `${n} to play`,
  due: (n: number) => `${n} ${n === 1 ? 'word' : 'words'} to review`,
  closed: 'Closed',
  opensAfter: (quest: string) => `Opens after ${quest}.`,
  opensWithWords: (n: number) => `Opens when you know ${n} words with a picture.`,
  opensWithPractice: 'Opens when you know more words.',
  finishFirst: 'Finish your open quest first.',
  hall: {
    label: 'Your home',
    help: 'Touch the things to hear their names.',
    character: 'Change your character',
    back: 'Back to the village',
  },
} as const;
