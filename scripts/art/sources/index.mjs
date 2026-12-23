import { casaArt } from './casa.mjs';
import { characterArt } from './characters.mjs';
import { portraitArt } from './portraits.mjs';
import { puebloArt } from './pueblo.mjs';
import { wordArt } from './words.mjs';

/** Every painted image of the game. A new zone adds its own list here. */
export const ART = [...characterArt, ...portraitArt, ...casaArt, ...puebloArt, ...wordArt];
