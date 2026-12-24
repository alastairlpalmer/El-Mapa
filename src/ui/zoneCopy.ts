/** English interface text for zones and travel (Phase 5). No Spanish here. */
export const ZONE_COPY = {
  travelling: (name: string) => `Travelling to ${name}`,
  skip: 'Skip',
  travel: (name: string) => `Travel to ${name}`,
  regions: 'Regions',
  goTo: (name: string) => `Go to ${name}`,
  here: 'You are here.',
  newRegion: (name: string) => `Rosa’s map shows a new region: ${name}. Open the map to travel.`,
  nextRegion: (name: string, need: number, now: number) =>
    `${name} opens when you know ${need}% of the words of this region. You know ${now}% now. Reviews on different days raise it.`,
  openMap: 'Open the map',
  regionDone: ['You finished this region.'] as const,
  journalZone: (name: string) => name,
  showEnglish: 'Show in English',
  hideEnglish: 'Hide English',
} as const;
