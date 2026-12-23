import { casaArt } from './casa.mjs';
import { characterArt } from './characters.mjs';
import { portraitArt } from './portraits.mjs';
import { puebloArt } from './pueblo.mjs';
import { wordArt } from './words.mjs';
import { zone2Art } from './zone2.mjs';
import { zone2People } from './zone2-people.mjs';
import { zone2Words } from './zone2-words.mjs';

/** Every painted image of the game. A new zone adds its own list here. */
export const ART = [
  ...characterArt,
  ...portraitArt,
  ...casaArt,
  ...puebloArt,
  ...wordArt,
  ...zone2Art,
  ...zone2People,
  ...zone2Words,
];
