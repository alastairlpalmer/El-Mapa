/** The pictures of the speakers. Source: scripts/art/sources/portraits.mjs. */
const PEOPLE = new Set([
  ...['javi', 'carmen', 'tomas', 'pilar', 'paco', 'ines', 'lucia'],
  ...['iker', 'txuri', 'maite', 'andres', 'elena', 'martin'],
  ...['raquel', 'yusuf', 'pedro', 'leonor', 'gonzalo', 'sara'],
  ...['aurora', 'quijote', 'sancho', 'lazaro', 'ciego', 'poeta', 'princesa'],
  ...['marta', 'leo', 'sofia', 'mateo', 'valentina', 'yolanda'],
  ...['candela', 'fermin', 'pepa', 'hale', 'arguelles', 'anselmo'],
]);
const FACES = ['rest', 'talk-a', 'talk-o', 'happy', 'puzzled'] as const;

/** The face pictures of a speaker by face name. Null = no picture (Rosa is only a voice). */
export function portraitFaces(speaker: string): Record<string, string> | null {
  if (speaker === 'radio') return { rest: 'art/zone1/casa_hall_obj_radio.webp' };
  if (!PEOPLE.has(speaker)) return null;
  return Object.fromEntries(FACES.map((f) => [f, `art/portraits/${speaker}-${f}.webp`]));
}
