import { bookArt } from './book.mjs';
import { casaArt } from './casa.mjs';
import { characterArt } from './characters.mjs';
import { homeArt } from './home.mjs';
import { playerArt } from './player.mjs';
import { portraitArt } from './portraits.mjs';
import { puebloArt } from './pueblo.mjs';
import { stampArt } from './stamps.mjs';
import { villageArt } from './village.mjs';
import { wordArt } from './words.mjs';
import { worldArt } from './world.mjs';
import { zone1Words } from './zone1-words.mjs';
import { zone2Art } from './zone2.mjs';
import { zone2People } from './zone2-people.mjs';
import { zone2Words } from './zone2-words.mjs';
import { zone3Art } from './zone3.mjs';
import { zone3People } from './zone3-people.mjs';
import { zone3Words } from './zone3-words.mjs';
import { zone4Art } from './zone4.mjs';
import { zone4Words } from './zone4-words.mjs';
import { zone5Art } from './zone5.mjs';
import { zone5People } from './zone5-people.mjs';
import { zone5Words } from './zone5-words.mjs';
import { zone6Art, zone6Cards } from './zone6.mjs';
import { zone6People } from './zone6-people.mjs';
import { zone6Words } from './zone6-words.mjs';
import { zone7Art, zone7Cards } from './zone7.mjs';
import { zone7People } from './zone7-people.mjs';

/** Every painted image of the game. A new zone adds its own list here. */
export const ART = [
  ...characterArt,
  ...portraitArt,
  ...playerArt,
  ...homeArt,
  ...casaArt,
  ...puebloArt,
  ...wordArt,
  ...zone1Words,
  ...zone2Art,
  ...zone2People,
  ...zone2Words,
  ...zone3Art,
  ...zone3People,
  ...zone3Words,
  ...zone4Art,
  ...zone4Words,
  ...zone5Art,
  ...zone5People,
  ...zone5Words,
  ...zone6Art,
  ...zone6People,
  ...zone6Words,
  ...zone6Cards,
  ...zone7Art,
  ...zone7People,
  ...zone7Cards,
  ...bookArt,
  ...stampArt,
  ...worldArt,
  ...villageArt,
];
