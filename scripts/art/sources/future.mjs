/**
 * The futuristic layer of the art bible (1.1): light lines, solar roofs, rings and drones.
 * Use it for scenes of the present day only. The past keeps the look of its time.
 */
import { C, at, blur, circle, dark, ell, light, lin, line, path, rect } from '../lib.mjs';

const AQUA = '#35E0DA';
const BRIGHT = '#D8FBFA';
export const AMBER = '#FFC765';
const round = (v) => Math.round(v * 10) / 10;

/** A thin line of light along a path. */
export const glow = (d, w = 4, colour = AQUA) =>
  blur(w * 1.5, line(d, colour, w * 2.4, 'opacity="0.75"')) +
  line(d, colour, w * 1.25) +
  line(d, light(colour, 0.75), w * 0.5);

/** A ring of light. `part`: 'far' goes behind a thing, 'near' goes in front of it. */
export function ring(x, y, rx, ry, { part = 'all', w = 4, colour } = {}) {
  const arc = (sweep, from, to) => `M${from} ${y}A${rx} ${ry} 0 0 ${sweep} ${to} ${y}`;
  const far = arc(1, x - rx, x + rx);
  const near = arc(0, x - rx, x + rx);
  return glow({ far, near, all: far + near }[part], w, colour);
}

/** One field of solar glass on a roof. (u, v) go from 0 to 1 over the whole roof. */
function panel(corner, u0, u1, cols) {
  const [v0, v1] = [0.14, 0.82];
  const p = (u, v) => corner(u, v).map(round).join(' ');
  const quad = `M${p(u0, v0)}L${p(u1, v0)}L${p(u1, v1)}L${p(u0, v1)}Z`;
  const [d, fill] = lin(
    [
      [0, '#1E5F86'],
      [0.5, '#174468'],
      [1, '#2A86A2'],
    ],
    [0, 0, 1, 1],
  );
  let grid = `M${p(u0, (v0 + v1) / 2)}L${p(u1, (v0 + v1) / 2)}`;
  for (let i = 1; i < cols; i += 1) {
    const u = u0 + ((u1 - u0) * i) / cols;
    grid += `M${p(u, v0)}L${p(u, v1)}`;
  }
  return (
    d +
    path(quad, dark(C.terraDark, 0.5), 'transform="translate(3 6)" opacity="0.5"') +
    path(quad, fill, 'stroke="#F3EAD6" stroke-width="5" stroke-linejoin="round"') +
    line(grid, '#8FE9EC', 2, 'opacity="0.75"')
  );
}

/** Solar glass on a roof, and a light line below its edge (`edge: 0` = no line). The numbers are those of `roof`. */
export function solarRoof(x, y, w, h, { over = 26, slope = 34, wide = 190, edge = 4.5 } = {}) {
  const corner = (u, v) => {
    const inset = slope - (slope + over) * v;
    return [x + inset + (w - 2 * inset) * u, y + h * v];
  };
  const count = Math.max(1, Math.round(w / (wide * 1.45)));
  const half = Math.min(0.42, wide / w / 2);
  let out = '';
  for (let i = 0; i < count; i += 1) {
    const middle = (i + 0.5) / count;
    out += panel(
      corner,
      middle - half,
      middle + half,
      Math.max(3, Math.round((half * 2 * w) / 38)),
    );
  }
  if (!edge) return out;
  return out + glow(`M${x - over + 6} ${y + h + 9}H${x + w + over - 6}`, edge);
}

/** A small post drone with a letter. */
export const drone = (x, y, s = 1) =>
  at(
    x,
    y,
    line('M-34 -8H34', '#EDE6D6', 7) +
      ell(-36, -13, 19, 4.5, AQUA, 'opacity="0.65"') +
      ell(36, -13, 19, 4.5, AQUA, 'opacity="0.65"') +
      rect(-19, -17, 38, 24, '#FFF9EA', 'rx="11"') +
      rect(-19, -3, 38, 6, C.door) +
      circle(0, -8, 5, '#17405A') +
      circle(1.5, -9.5, 1.8, BRIGHT) +
      line('M-9 7V16M9 7V16', C.iron, 2.4) +
      rect(-15, 15, 30, 20, '#FFFDF5', 'rx="2"') +
      line('M-14 17L0 27L14 17', C.indigo, 2.6) +
      circle(0, 27, 3.4, C.geranium),
    s,
  );
