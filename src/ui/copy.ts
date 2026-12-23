/**
 * English interface text (design/ux/screens.md and task-components.md).
 * No Spanish lines and no answers here: those come from `content/`.
 */
import type { AnswerNote } from '@/engine/contracts';

export const COPY = {
  gameTitle: 'El Mapa del Tiempo',
  loading: 'Getting ready…',
  loadError: 'We could not read the save on this device.',
  door: {
    start: 'Start',
    continue: 'Continue',
    keepPlaying: 'Keep playing',
    playedBefore: 'I have played before',
    noteContinue: (quest: string, stop: number, stops: number) =>
      [`Continue: ${quest}.`, `Stop ${stop} of ${stops}.`] as const,
    noteNext: (quest: string) => ['Today', `Next: ${quest}.`] as const,
    noteAllDone: [
      'You did all there is for now.',
      'Come back tomorrow to keep the words bright.',
    ] as const,
  },
  ticket: {
    label: 'Billete · Ticket',
    nameHelp: 'Characters use this name.',
    nameEmpty: 'Type a name to continue.',
    nameButton: 'Next',
    formHelp: 'You can change this in Settings.',
    goButton: 'Go to Villaluz',
  },
  dock: {
    continue: 'Continue',
    nextLine: 'Next line',
    nextSound: 'Next sound',
    check: 'Check',
    gotIt: 'Got it',
    english: 'English',
    hideEnglish: 'Hide English',
    hint: 'Hint',
    showAnswer: 'Show the answer',
    play: 'Play audio',
    playSlowly: 'Play slowly',
    slow: 'Slow',
    listen: 'Listen.',
    you: 'You',
    answerLabel: 'Your answer',
    stopOf: (stop: number, stops: number) => `Stop ${stop} of ${stops}`,
    meetObjects: 'Touch each object. Listen to its name.',
    nameObjects: 'Now name them. Touch an object.',
    whatIsIt: 'What is it?',
    copyIt: 'Type it to continue.',
    later: 'This task comes in a later part of the game.',
    missing: 'This step is missing some content.',
    touchWord: 'Touch a word to see its meaning.',
    letterName: 'Letter from Rosa',
    objectNotNamed: 'Object, not named yet',
    objectNamed: (es: string) => `${es}, named`,
    objectWaiting: 'Object, waiting',
    wordCard: 'Word card',
    feminine: 'feminine: la',
    masculine: 'masculine: el',
  },
  feedback: {
    correct: ["That's it.", 'Yes.', 'Correct.'] as const,
    note: {
      missing_accent: 'Correct. Note the accent:',
      missing_article: 'Correct. With its article:',
    } satisfies Record<AnswerNote, string>,
    alsoSay: 'You can also say:',
    almost: 'Almost. Check one letter.',
    notYet: 'Not yet.',
    notYetListen: 'Not yet. Listen again.',
    notThisOne: 'Not this one.',
    onlyOne: 'It is this one.',
    answerShown: 'Here it is:',
    answerShownAfter: 'Type it to bring the colour back.',
    afterCopy: 'Good. It comes back later.',
    notCaught: 'I did not catch that. Try again, or type it.',
    hintStarts: (start: string) => `It starts with ${start}`,
    hintShape: 'Shape:',
  },
  summary: {
    title: 'Today in Villaluz',
    newWords: (n: number) => `${n} new ${n === 1 ? 'word' : 'words'}`,
    reviewed: (n: number) => `${n} ${n === 1 ? 'word' : 'words'} made bright again`,
    onMap: 'Villaluz is on the map',
    done: 'Done for today',
    saveLocal: 'Saved on this device only.',
  },
  settings: {
    open: 'Settings',
    title: 'Settings',
    close: 'Close settings',
    back: 'Back to the game',
    frontDoor: 'Front door',
    comfort: 'Comfort',
    reducedMotion: 'Reduced motion',
    highContrast: 'High contrast',
    textSize: 'Text size',
    textSizes: { small: 'Small', standard: 'Standard', large: 'Large' },
    captions: 'Captions',
    captionsAfter: 'After the answer',
    captionsAlways: 'Always',
    sound: 'Sound',
    voiceSpeed: 'Voice speed',
    voiceNormal: 'Normal',
    voiceSlower: 'Slower',
    learning: 'Learning',
    newWordsPerDay: 'New words a day',
    englishHints: 'English hints',
    englishAsk: 'Ask',
    englishAlways: 'Always',
    account: 'Account',
  },
  accent: {
    bar: 'Spanish letters',
    names: {
      á: 'a with accent',
      é: 'e with accent',
      í: 'i with accent',
      ó: 'o with accent',
      ú: 'u with accent',
      ñ: 'n with tilde',
      ü: 'u with two dots',
      '¿': 'opening question mark',
      '¡': 'opening exclamation mark',
    } as Record<string, string>,
  },
} as const;

/** One of the short "correct" texts. The same step always gets the same text. */
export function correctText(stepId: string): string {
  let sum = 0;
  for (const char of stepId) sum = (sum + char.charCodeAt(0)) % 997;
  const all = COPY.feedback.correct;
  return all[sum % all.length] ?? all[0];
}
