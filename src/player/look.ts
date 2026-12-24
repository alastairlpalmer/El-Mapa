/**
 * The look of the player's character: the choices, the default, and the images.
 * Pure data, no React. The names of the choices are in content/player/player.json.
 * The images come from scripts/art/sources/player.mjs.
 */
import type { CharacterLook, QuestProgress } from '@/engine/contracts';

export const LOOK_OPTIONS = {
  skin: ['s1', 's2', 's3', 's4', 's5', 's6'],
  hair: [
    ...['short', 'buzz', 'curly', 'afro', 'bob', 'long'],
    ...['ponytail', 'bun', 'braids', 'scarf', 'none'],
  ],
  hairColour: ['black', 'brown', 'chestnut', 'blond', 'red', 'grey'],
  beard: ['none', 'short', 'full', 'moustache'],
  glasses: ['none', 'round', 'square', 'sun'],
  outfit: ['tshirt', 'hoodie', 'shirt', 'dress', 'jacket', 'overalls', 'suit', 'cape'],
  outfitColour: [
    ...['terracotta', 'mustard', 'olive', 'sky', 'indigo', 'plum'],
    ...['crimson', 'ivory', 'ink', 'gold'],
  ],
  hat: ['none', 'cap', 'beret', 'straw', 'wool', 'flowers', 'travel', 'laurel'],
  keepsake: ['none', 'geranium', 'shell', 'star', 'scarf', 'quill', 'headphones'],
} as const satisfies Record<keyof CharacterLook, readonly string[]>;

export type LookPart = keyof typeof LOOK_OPTIONS;
export const LOOK_PARTS = Object.keys(LOOK_OPTIONS) as LookPart[];

/** The character before the player makes one. */
export const DEFAULT_LOOK: CharacterLook = {
  skin: 's2',
  hair: 'short',
  hairColour: 'brown',
  beard: 'none',
  glasses: 'none',
  outfit: 'jacket',
  outfitColour: 'mustard',
  hat: 'none',
  keepsake: 'none',
};

/** The faces with a picture. The same names as the faces of the other characters. */
export const PLAYER_FACES = ['rest', 'blink', 'talk-a', 'talk-o', 'happy', 'puzzled'] as const;
export type PlayerFace = (typeof PLAYER_FACES)[number];

/** A saved look can come from another version of the game: an unknown choice gets the default. */
export function lookOf(saved: Partial<Record<LookPart, string>> | null | undefined): CharacterLook {
  const look = { ...DEFAULT_LOOK };
  for (const part of LOOK_PARTS) {
    const value = saved?.[part];
    if (value !== undefined && (LOOK_OPTIONS[part] as readonly string[]).includes(value)) {
      look[part] = value;
    }
  }
  return look;
}

/** Short text that is the same for the same look. */
export function lookKey(look: CharacterLook): string {
  return LOOK_PARTS.map((part) => look[part]).join('.');
}

const file = (name: string) => `art/player/${name}.webp`;

/** The images of the character, from back to front. The face is apart, because it moves. */
export function lookLayers(look: CharacterLook): {
  behind: string[];
  face: (face: PlayerFace) => string;
  front: string[];
} {
  const scarf = look.hair === 'scarf';
  const hair = `hair-${look.hair}-${scarf ? look.outfitColour : look.hairColour}`;
  const hasHair = look.hair !== 'none';
  // A bun has no room under a hat. A crown leaves it free.
  const flat = look.hair === 'bun' && !['none', 'flowers', 'laurel'].includes(look.hat);
  return {
    behind: [
      ...(hasHair && look.hair !== 'buzz' && !flat ? [file(`${hair}-back`)] : []),
      file(`body-${look.skin}`),
      file(`outfit-${look.outfit}-${look.outfitColour}`),
    ],
    face: (face) => file(`face-${look.skin}-${face}`),
    front: [
      ...(look.beard !== 'none' ? [file(`beard-${look.beard}-${look.hairColour}`)] : []),
      ...(hasHair ? [file(hair)] : []),
      ...(look.glasses !== 'none' ? [file(`glasses-${look.glasses}`)] : []),
      ...(look.hat !== 'none' ? [file(`hat-${look.hat}`)] : []),
      ...(look.keepsake !== 'none' ? [file(`keepsake-${look.keepsake}`)] : []),
    ],
  };
}

/** The zones that the player finished: their last quest is complete. */
export function finishedZones(
  zones: readonly { zone: number; unlock: { bossQuest: string } }[],
  questProgress: readonly Pick<QuestProgress, 'questId' | 'status'>[],
): Set<number> {
  const done = new Set(questProgress.filter((q) => q.status === 'completed').map((q) => q.questId));
  return new Set(zones.filter((z) => done.has(z.unlock.bossQuest)).map((z) => z.zone));
}

/**
 * A character by chance. The hat and the keepsake stay: they are rewards, not a look.
 * `has` tells if the player has a choice. Some clothes come with a level.
 */
export function randomLook(
  { hat, keepsake }: Pick<CharacterLook, 'hat' | 'keepsake'>,
  has: (part: LookPart, id: string) => boolean = () => true,
  random: () => number = Math.random,
): CharacterLook {
  const pick = (part: LookPart): string => {
    const options = LOOK_OPTIONS[part].filter((id) => has(part, id));
    return options[Math.floor(random() * options.length)] ?? DEFAULT_LOOK[part];
  };
  // Most people have no beard and no glasses.
  const often = (part: 'beard' | 'glasses') => (random() < 0.6 ? 'none' : pick(part));
  return {
    skin: pick('skin'),
    hair: pick('hair'),
    hairColour: pick('hairColour'),
    beard: often('beard'),
    glasses: often('glasses'),
    outfit: pick('outfit'),
    outfitColour: pick('outfitColour'),
    hat,
    keepsake,
  };
}
