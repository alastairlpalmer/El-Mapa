/**
 * English interface text (design/ux/screens.md and task-components.md).
 * No Spanish lines and no answers here: those come from `content/`.
 */
import type { AnswerNote } from '@/engine/contracts';

export const COPY = {
  gameTitle: 'El Mapa del Tiempo',
  loading: 'Getting ready…',
  loadError: 'We could not read the save on this device.',
  problem: {
    title: 'The game stopped',
    retry: 'Start the game again',
    details: 'Details of the problem',
    pictures: 'The pictures did not load.',
    reload: 'Load again',
    offline: 'No internet. You can still play.',
  },
  door: {
    welcome: 'Welcome',
    pitch: 'Learn the Spanish of Spain inside a story.',
    pitchMore: 'Open the door and meet the people of Villaluz.',
    play: 'Play',
    start: 'Start',
    continue: 'Continue',
    keepPlaying: 'Play the last quest again',
    noteContinue: (quest: string, stop: number, stops: number) =>
      [`Continue: ${quest}.`, `Stop ${stop} of ${stops}.`] as const,
    noteNext: (quest: string) => ['Today', `Next: ${quest}.`] as const,
    noteAllDone: [
      'You did all there is for now.',
      'Come back tomorrow for the daily review.',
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
    meetObject: 'Touch the object. Listen to its name.',
    newWords: (n: number) => (n === 1 ? 'A new word. Listen.' : `${n} new words. Listen.`),
    wordsReady: 'Ready',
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
    speak: 'Say it',
    listening: 'Listening…',
    micDenied: 'The microphone is blocked. Type your answer instead.',
    micError: 'The microphone did not work. Type your answer instead.',
    meaning: 'In English:',
    tiles: 'Word tiles',
    yourSentence: 'Your sentence',
    emptySentence: 'Tap the words in order.',
    undo: 'Undo',
    clear: 'Clear',
    typeInstead: 'Type it instead',
    copyTiles: 'Tap the words in this order:',
    wallet: 'Your money',
    counter: 'On the counter',
    coinCount: (n: number) => `${n} of these`,
    pay: 'Pay',
    takeBack: 'Take it back',
    paid: (amount: string) => `You paid ${amount}.`,
    price: (amount: string) => `The price: ${amount}`,
    coinsShown: 'Pay with these:',
    pairsSpanish: 'Spanish',
    pairsPartner: 'Match',
    pairsMatched: 'matched',
    pairsChoose: (es: string) => `${es}: now choose its match.`,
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
  home: {
    title: 'La Casa',
    review: (n: number) => `Daily review: ${n} ${n === 1 ? 'word' : 'words'}`,
    reviewRound: (n: number, total: number) => `Daily review: ${n} of ${total} words`,
    practise: 'Practice',
    startQuest: 'Start the next quest',
    goalDone: (n: number) =>
      `${n} new words today: your daily goal is done. You can stop here, or play more.`,
    noVoice:
      'This device has no Spanish voice, so the game shows the text. For sound, add a Spanish voice in the device settings, or use Chrome or Edge.',
    reviewHelp: 'Bring the fading words back first.',
    noReview: 'No words to review now.',
    welcome: 'Welcome home.',
    nextQuest: (quest: string) => `Next quest: ${quest}`,
    kitchenOpen: 'The kitchen is open.',
    echoHelp: 'Write what you hear',
    practiseHelp: 'Words you know',
    modes: 'Practise more, if you want',
    questLine: (en: string, minutes: number | null) =>
      minutes ? `${en} · about ${minutes} minutes` : en,
    openMap: 'Open the map',
    nextRegion: (now: number, need: number) =>
      `The next region opens when you know ${need}% of the words here. Now you know ${now}%. The daily review helps most.`,
    extras: 'to play',
  },
  book: {
    open: 'Rosa’s book',
    close: 'Close the book',
    tabs: { map: 'Map', gallery: 'Gallery', museum: 'Museum', journal: 'Journal', stats: 'Stats' },
    tabsLabel: 'Pages of the book',
    // Map
    mapHelp: 'Each quest gives one map piece. All pieces show the whole region.',
    pieces: (earned: number, total: number) => `Map pieces: ${earned} of ${total}`,
    stopStatus: { done: 'Done', open: 'Open now', locked: 'Locked' },
    play: 'Play',
    again: 'Play again',
    challenge: (title: string, stars: number) =>
      `${title}: play it again, harder. Best result: ${stars} of 3 stars.`,
    favours: 'Favours',
    favoursHelp:
      'People here ask you for help. Favours practise the words you know. Play them when you like.',
    favourLocked: 'Opens later',
    opensAfter: (quest: string) => `Opens after ${quest}`,
    galleryHelp:
      'La Galería del Tiempo: short lessons about Spanish art and music. Play them when you like.',
    nextZone: 'The next region',
    nextZoneOpen: 'The path is open.',
    nextZoneShut: 'Three things open the path:',
    condBoss: (quest: string) => `Finish ${quest}`,
    condWords: (now: number, need: number) =>
      `Know ${need}% of the words of this region (now ${now}%)`,
    condListening: 'Pass the listening check at the end of the region',
    // Museum
    postcards: 'Postcards',
    noPostcards: 'No postcards yet. Quests send them.',
    toolCards: 'Tool cards',
    noToolCards: 'No tool cards yet.',
    source: 'Source',
    // Journal
    journalLocked: 'The journal opens after Lucía’s family (Quest 4).',
    journalHelp: 'Write a few lines for each page. Nobody marks it. Use the words below for help.',
    write: 'Your page',
    showExample: 'Show an example',
    example: 'Example:',
    helpWords: 'Words that help',
    save: 'Save the page',
    saved: 'Saved.',
    // Stats
    words: 'Words',
    states: {
      unseen: 'Not met yet',
      new: 'New',
      learning: 'Learning',
      known: 'Known',
      mastered: 'Mastered',
      fading: 'Fading',
    },
    days: (n: number) => `Days in Villaluz: ${n}`,
    accuracy: (pct: number | null) =>
      pct === null
        ? 'Correct on the first try: no answers yet'
        : `Correct on the first try: ${pct}%`,
    noStreak: 'A missed day changes nothing. Faded words come back with one review.',
  },
  summary: {
    title: (place: string) => `Today in ${place}`,
    newWords: (n: number) => `${n} new ${n === 1 ? 'word' : 'words'}`,
    reviewed: (n: number) => `${n} ${n === 1 ? 'word' : 'words'} practised again`,
    onMap: (place: string) => `${place} is on the map`,
    done: 'Back to La Casa',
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
    gameSounds: 'Game sounds',
    voiceSpeed: 'Voice speed',
    voiceNormal: 'Normal',
    voiceSlower: 'Slower',
    voicesMadeBy: 'A computer made the Spanish voices (Chatterbox, by Resemble AI).',
    learning: 'Learning',
    newWordsPerDay: 'New words a day',
    englishHints: 'English hints',
    englishAsk: 'Ask',
    englishAlways: 'Always',
    account: 'Account',
    localOnly: 'Your progress stays on this device.',
    localLogIn: 'You play on this device only. Log in to keep your progress on all your devices.',
    contentLoading: 'Counting the words…',
    contentOk: (words: number, quests: number) =>
      `${words} words and ${quests} quests in the game.`,
    contentError: 'Some parts of the game did not load. Start the game again.',
    about: 'About',
    saveFile: 'Save file',
    saveFileHelp: 'Keep a copy of your progress, or move it to a new device.',
    exportSave: 'Download a save file',
    importSave: 'Load a save file',
    importWarn: 'Loading a file replaces the progress on this device. Continue?',
    imported: 'The save file is loaded.',
    importFailed: 'This file is not a save of this game.',
  },
  login: {
    emailLabel: 'Your email',
    passwordLabel: 'Your password',
    help: 'Log in once on each device. Your progress then follows you to any device.',
    logIn: 'Log in',
    checking: 'Checking…',
    showPassword: 'Show password',
    hidePassword: 'Hide password',
    forgot: 'Forgot your password?',
    create: 'Create an account',
    createTitle: 'Create an account',
    createHelp: 'An account keeps your progress safe, and you can play on any device.',
    creating: 'Creating…',
    newPasswordLabel: 'Choose a password',
    passwordRule: '8 characters or more.',
    agree: 'I am 16 or older, and I have read the privacy page.',
    haveAccount: 'I have an account',
    logInOrCreate: 'Log in or create an account',
    confirmTitle: 'Check your email',
    confirmHelp: (email: string) =>
      `We sent a link to ${email}. Select it to finish. Look in the spam folder too.`,
    resetTitle: 'Set a new password',
    resetHelp: 'We send you an email with a link.',
    sendLink: 'Send the link',
    sending: 'Sending…',
    resetSent: (email: string) =>
      `If there is an account for ${email}, a link is on its way. Look in the spam folder too.`,
    back: 'Back',
    backToLogin: 'Back to log in',
    saveNewPassword: 'Save the new password',
    saving: 'Saving…',
    privacy: 'Privacy',
    oldLink: 'This link is too old, or it was used before. Ask for a new one.',
    passwordSaved: 'Your new password is saved.',
    playLocal: 'Play on this device only',
    loggedIn: (email: string) => `Logged in as ${email}.`,
  },
  deleteAccount: {
    open: 'Delete my account',
    title: 'Delete your account?',
    help: 'This deletes your login and all your progress, on the server and on this device. You cannot undo it.',
    keep: 'To keep a copy, download a save file first.',
    password: 'Your password',
    confirm: 'Delete for ever',
    deleting: 'Deleting…',
    cancel: 'Keep my account',
  },
  offline: {
    title: 'Offline play',
    help: (mb: number) =>
      `The game keeps the places and voices that you used. To play everything with no internet, download all files (about ${mb} MB).`,
    download: 'Download all files',
    progress: (pct: number) => `Downloading: ${pct}%`,
    stop: 'Stop',
    done: 'All files are on this device.',
    failed: 'The download stopped. Select the button to continue.',
  },
  crash: 'Your progress is saved. Start the game again to continue.',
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

/** Euro amount for the screen: 150 → "1,50 €", 200 → "2 €". Spain writes a comma and the sign after. */
export function formatEuro(cents: number): string {
  const euros = Math.floor(cents / 100);
  const rest = cents % 100;
  return rest === 0 ? `${euros} €` : `${euros},${String(rest).padStart(2, '0')} €`;
}

/** The label of one coin or note: 50 → "50 c", 200 → "2 €". */
export function coinLabel(cents: number): string {
  return cents < 100 ? `${cents} c` : `${cents / 100} €`;
}

/** The picture file of a coin or note (placeholder art in assets/art/coins). */
export function coinImage(cents: number): string {
  return cents < 100 ? `art/coins/${cents}c.webp` : `art/coins/${cents / 100}e.webp`;
}
