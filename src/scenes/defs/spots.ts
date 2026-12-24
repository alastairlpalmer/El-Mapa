import type { Rect, SceneId, SceneObjectId } from '@/scenes/types';

/**
 * Things that are part of a painting, with their place in it. A visitor can touch them and hear
 * their name. The word id finds the Spanish in `content/`; a word that the player has not met
 * gives no hotspot. Things with their own image are not here: they are objects of the scene.
 */
export interface SpotDef {
  /** Word id from the content. */
  word: string;
  rect: Rect;
}

const spot = (word: string, x: number, y: number, width: number, height: number): SpotDef => ({
  word,
  rect: { x, y, width, height },
});

/** The hotspot id of a painted thing. */
export const spotId = (word: string): SceneObjectId => `spot:${word}`;

export const SCENE_SPOTS: Readonly<Record<SceneId, readonly SpotDef[]>> = {
  'casa.hall': [
    spot('z1.la-ventana', 130, 160, 220, 330),
    spot('z1.el-cuadro', 1590, 150, 150, 185),
  ],
  'casa.outside': [
    spot('z1.la-casa', 540, 92, 842, 608),
    spot('z1.la-ventana', 620, 340, 150, 190),
    spot('z1.el-buzon', 764, 544, 52, 44),
  ],
  'plaza.main': [
    spot('z1.la-plaza', 500, 800, 900, 220),
    spot('z1.la-casa', 1236, 90, 680, 220),
    spot('z2.la-iglesia', 675, 0, 300, 700),
    spot('z2.la-fuente', 718, 496, 482, 264),
    spot('z2.el-arbol', 30, 70, 650, 680),
    spot('z1.la-ventana', 1310, 126, 96, 128),
    spot('z1.la-puerta', 770, 560, 60, 104),
  ],
  'panaderia.main': [spot('z1.la-ventana', 1745, 160, 165, 430)],
  'carmen.casa': [
    spot('z1.la-ventana', 85, 90, 340, 385),
    spot('z1.la-familia', 821, 70, 219, 158),
    spot('z1.el-cuadro', 612, 98, 178, 204),
    spot('z1.el-libro', 1727, 392, 101, 64),
  ],
  'mercado.main': [
    spot('z1.la-naranja', 656, 452, 136, 115),
    spot('z1.el-tomate', 495, 680, 145, 95),
    spot('z1.la-patata', 1113, 460, 146, 107),
    spot('z1.la-manzana', 1640, 455, 164, 112),
    spot('z1.el-mercado', 1090, 205, 200, 150),
  ],
  'reloj.torre': [
    spot('z1.el-reloj', 740, 0, 442, 396),
    spot('z1.la-puerta', 866, 492, 188, 210),
    spot('z1.la-ventana', 1686, 230, 92, 92),
    spot('z1.la-plaza', 560, 800, 800, 220),
  ],
  'fiesta.plaza': [
    spot('z2.la-iglesia', 838, 40, 237, 660),
    spot('z1.la-mesa', 0, 590, 370, 115),
    spot('z1.la-plaza', 560, 800, 800, 220),
  ],
  'camino.albergue': [
    spot('z2.el-albergue', 150, 120, 880, 580),
    spot('z2.la-iglesia', 1030, 140, 270, 570),
    spot('z1.la-puerta', 510, 490, 130, 215),
    spot('z2.la-montana', 1180, 20, 330, 300),
    spot('z2.la-concha', 545, 405, 80, 60),
    spot('z2.la-flecha', 1205, 665, 80, 45),
    spot('z2.el-camino', 560, 740, 420, 300),
  ],
  'camino.pamplona': [
    spot('z2.el-puente', 300, 460, 1250, 240),
    spot('z2.el-rio', 780, 570, 250, 110),
    spot('z2.la-flecha', 860, 800, 180, 70),
    spot('z2.la-catedral', 1000, 120, 200, 250),
    spot('z1.la-casa', 80, 50, 230, 640),
    spot('z2.la-calle', 500, 900, 900, 160),
  ],
  'camino.meseta': [
    spot('z2.el-cielo', 480, 0, 760, 380),
    spot('z2.el-camino', 850, 690, 300, 330),
    spot('z2.el-arbol', 1430, 120, 490, 590),
    spot('z2.el-campo', 440, 640, 400, 260),
    spot('z1.el-pueblo', 1070, 450, 360, 100),
    spot('z2.la-concha', 1105, 585, 60, 60),
  ],
  'camino.leon': [
    spot('z2.la-catedral', 600, 20, 680, 690),
    spot('z2.la-farmacia', 1290, 460, 480, 250),
    spot('z2.el-arbol', 90, 250, 560, 460),
    spot('z1.la-ventana', 1380, 255, 90, 115),
    spot('z2.la-calle', 500, 780, 900, 240),
  ],
  'camino.astorga': [
    spot('z2.el-palacio', 650, 80, 640, 620),
    spot('z2.el-chocolate', 0, 540, 320, 160),
    spot('z2.la-catedral', 1350, 50, 290, 630),
    spot('z1.la-mesa', 1050, 640, 230, 100),
    spot('z1.la-puerta', 915, 540, 115, 155),
    spot('z2.la-calle', 500, 800, 900, 220),
  ],
  'camino.cebreiro': [
    spot('z2.la-iglesia', 980, 245, 330, 455),
    spot('z2.la-montana', 1200, 220, 270, 160),
    spot('z1.la-casa', 15, 300, 445, 405),
    spot('z2.el-camino', 850, 710, 300, 300),
  ],
  'camino.santiago': [
    spot('z2.la-catedral', 650, 20, 590, 690),
    spot('z2.la-concha', 820, 820, 260, 120),
    spot('z2.el-peregrino', 855, 635, 95, 85),
  ],
  'toledo.puerta': [
    spot('z3.la-muralla', 1200, 390, 570, 300),
    spot('z1.la-puerta', 790, 270, 340, 425),
    spot('z3.la-ciudad', 1200, 60, 270, 290),
  ],
  'toledo.calle': [
    spot('z3.el-herrero', 1530, 410, 240, 285),
    spot('z1.la-puerta', 190, 450, 220, 245),
    spot('z2.la-calle', 660, 760, 600, 260),
  ],
  'toledo.escuela': [
    spot('z3.la-biblioteca', 485, 140, 255, 550),
    spot('z1.la-ventana', 795, 130, 335, 390),
    spot('z1.la-mesa', 695, 575, 545, 150),
    spot('z3.la-alfombra', 450, 790, 1020, 210),
  ],
  'toledo.zocodover': [
    spot('z3.la-alfombra', 15, 410, 315, 250),
    spot('z3.el-puesto', 650, 365, 600, 335),
  ],
  'toledo.juderia': [
    spot('z1.la-puerta', 865, 420, 185, 260),
    spot('z3.el-pozo', 845, 685, 245, 120),
    spot('z1.la-naranja', 600, 475, 230, 260),
    spot('z1.la-ventana', 225, 245, 95, 75),
  ],
  'toledo.molino': [
    spot('z3.la-luna', 870, 0, 165, 160),
    spot('z3.el-molino', 990, 435, 345, 300),
    spot('z3.la-vela', 710, 595, 90, 160),
    spot('z2.el-arbol', 20, 5, 480, 560),
    spot('z1.la-puerta', 1625, 490, 140, 205),
  ],
  'americas.lago': [
    spot('z4.el-lago', 560, 610, 800, 100),
    spot('z4.la-isla', 600, 440, 720, 160),
    spot('z4.el-volcan', 1560, 130, 360, 390),
  ],
  'americas.andes': [spot('z2.la-montana', 1080, 10, 220, 560)],
  'libro.biblioteca': [
    spot('z1.la-ventana', 712, 20, 503, 600),
    spot('z5.la-estanteria', 1577, 55, 339, 645),
    spot('z1.la-mesa', 690, 680, 536, 120),
    spot('z1.el-libro', 860, 620, 330, 62),
    spot('z3.la-alfombra', 430, 810, 1080, 200),
    spot('z1.el-mapa', 427, 105, 219, 100),
  ],
  'libro.mancha': [
    spot('z3.el-molino', 755, 88, 415, 440),
    spot('z2.el-camino', 900, 555, 205, 155),
    spot('z2.el-campo', 640, 540, 240, 160),
  ],
  'libro.tormes': [
    spot('z2.la-catedral', 832, 20, 394, 480),
    spot('z6.el-toro', 843, 510, 263, 170),
    spot('z2.el-puente', 560, 510, 270, 190),
    spot('z2.el-rio', 1120, 615, 175, 85),
  ],
  'libro.poesia': [
    spot('z5.el-balcon', 745, 285, 435, 145),
    spot('z5.la-golondrina', 545, 55, 110, 80),
    spot('z1.la-ventana', 865, 80, 195, 200),
    spot('z1.la-puerta', 876, 495, 174, 215),
    spot('z5.el-nido', 765, 20, 100, 50),
  ],
  'libro.palacio': [
    spot('z2.el-palacio', 657, 90, 613, 450),
    spot('z2.la-fuente', 560, 560, 800, 140),
  ],
  'hoy.emisora': [
    spot('z6.la-emisora', 680, 0, 590, 700),
    spot('z6.el-microfono', 940, 195, 85, 110),
    spot('z1.la-puerta', 887, 405, 186, 295),
    spot('z3.la-luna', 250, 10, 105, 95),
    spot('z2.la-calle', 560, 740, 800, 260),
  ],
  'hoy.estudio': [
    spot('z1.la-ventana', 700, 30, 526, 430),
    spot('z1.el-reloj', 912, 186, 95, 100),
    spot('z6.el-microfono', 770, 475, 75, 75),
    spot('z1.la-mesa', 668, 600, 582, 200),
  ],
  'hoy.archivo': [
    spot('z1.la-mesa', 657, 613, 580, 200),
    spot('z6.la-cinta', 766, 380, 329, 225),
    spot('z1.la-lampara', 876, 40, 164, 90),
    spot('z1.la-caja', 1281, 580, 229, 132),
  ],
};
