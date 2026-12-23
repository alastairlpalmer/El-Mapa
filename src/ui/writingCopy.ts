/** English interface text for writing feedback and letters (Phase 4). No Spanish here. */
export const WRITING_COPY = {
  getFeedback: 'Get feedback',
  asking: 'Reading your page…',
  feedbackTitle: 'Feedback',
  corrected: 'With corrections:',
  noMistakes: 'No mistakes found.',
  tip: 'Tip:',
  oldFeedback: 'You changed the text after this feedback. Ask again to check the new text.',
  saveFirst: 'Save the page first.',
  failures: {
    off: 'Feedback is not on.',
    offline: 'You are offline. Feedback needs the internet.',
    not_logged_in: 'Log in to get feedback.',
    daily_limit: 'That is all the feedback for today. Try again tomorrow.',
    failed: 'Feedback did not arrive. Try again later.',
  },
  // Letters
  lettersTitle: 'Letters',
  lettersHelp: 'Write a letter. The person writes back with words you know.',
  letterTo: (name: string) => `To ${name}`,
  showExample: 'Show an example',
  send: 'Send the letter',
  sending: 'The postman takes your letter…',
  replyFrom: (name: string) => `${name} writes back`,
  newWords: 'New words',
  sentNoReply: 'Your letter is saved. The reply did not arrive. Send it again later.',
} as const;
