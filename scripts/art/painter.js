/* global document, window, Image, URL, Blob */
/* Runs in the page of the bake tool. Turns a clean drawing into a gouache painting. */
(() => {
  function rng(seed) {
    let a = seed | 0;
    return () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const make = (w, h) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return [c, c.getContext('2d', { willReadFrequently: true })];
  };

  /**
   * Stroke-based painting in passes, from large brushes to small brushes.
   * Each pass adds a stroke only where the painting is still far from the drawing.
   */
  function paint(source, { brushes, threshold, keep, jitter = 9, seed = 7 }) {
    const { width: w, height: h } = source;
    const random = rng(seed);
    const [out, ctx] = make(w, h);
    // Under-painting: a soft copy, so no gaps show.
    ctx.filter = `blur(${brushes[0] * 0.35}px)`;
    ctx.drawImage(source, 0, 0);
    ctx.filter = 'none';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const [pass, radius] of brushes.entries()) {
      const [, rctx] = make(w, h);
      rctx.filter = `blur(${Math.max(radius * 0.3, 0.6)}px)`;
      rctx.drawImage(source, 0, 0);
      const ref = rctx.getImageData(0, 0, w, h).data;
      const now = ctx.getImageData(0, 0, w, h).data;
      const lum = (x, y) => {
        const i = ((y < 0 ? 0 : y >= h ? h - 1 : y) * w + (x < 0 ? 0 : x >= w ? w - 1 : x)) * 4;
        return ref[i] * 0.3 + ref[i + 1] * 0.59 + ref[i + 2] * 0.11;
      };
      const step = Math.max(2, Math.round(radius * 0.9));
      const strokes = [];
      for (let y = step >> 1; y < h; y += step) {
        for (let x = step >> 1; x < w; x += step) {
          const px = Math.min(w - 1, Math.max(0, Math.round(x + (random() - 0.5) * step)));
          const py = Math.min(h - 1, Math.max(0, Math.round(y + (random() - 0.5) * step)));
          const i = (py * w + px) * 4;
          if (ref[i + 3] < 40) continue;
          const error =
            Math.abs(ref[i] - now[i]) +
            Math.abs(ref[i + 1] - now[i + 1]) +
            Math.abs(ref[i + 2] - now[i + 2]);
          if (pass > 0 && error < threshold) continue;
          strokes.push([px, py, i, random()]);
        }
      }
      strokes.sort((a, b) => a[3] - b[3]);
      const reach = Math.max(1, Math.round(radius * 0.5));
      for (const [sx, sy, i] of strokes) {
        const d = (random() - 0.5) * jitter * 2;
        const r = ref[i] + d;
        const g = ref[i + 1] + d * 0.95 + (random() - 0.5) * jitter * 0.4;
        const b = ref[i + 2] + d * 0.8 + (random() - 0.5) * jitter * 0.7;
        let x = sx;
        let y = sy;
        let last = null;
        const points = [[x, y]];
        const segments = 3 + Math.floor(random() * 3);
        for (let k = 0; k < segments; k += 1) {
          const gx =
            lum(Math.round(x) + reach, Math.round(y)) - lum(Math.round(x) - reach, Math.round(y));
          const gy =
            lum(Math.round(x), Math.round(y) + reach) - lum(Math.round(x), Math.round(y) - reach);
          const m = Math.hypot(gx, gy);
          // Flat areas: strokes follow a slow wave, like a hand that sweeps.
          let angle =
            m > 6
              ? Math.atan2(gx, -gy)
              : Math.sin(sx * 0.006) * 0.5 + Math.cos(sy * 0.008) * 0.45 + (random() - 0.5) * 0.5;
          if (last !== null && Math.cos(angle - last) < 0) angle += Math.PI;
          last = angle;
          x += Math.cos(angle) * radius * 0.95;
          y += Math.sin(angle) * radius * 0.95;
          const j =
            (Math.min(h - 1, Math.max(0, Math.round(y))) * w +
              Math.min(w - 1, Math.max(0, Math.round(x)))) *
            4;
          if (
            Math.abs(ref[j] - ref[i]) +
              Math.abs(ref[j + 1] - ref[i + 1]) +
              Math.abs(ref[j + 2] - ref[i + 2]) >
              70 ||
            ref[j + 3] < 40
          )
            break;
          points.push([x, y]);
        }
        const draw = (dx, dy) => {
          ctx.beginPath();
          ctx.moveTo(points[0][0] + dx, points[0][1] + dy);
          for (const p of points) ctx.lineTo(p[0] + dx + 0.01, p[1] + dy);
          ctx.stroke();
        };
        ctx.strokeStyle = `rgba(${r | 0},${g | 0},${b | 0},0.82)`;
        ctx.lineWidth = radius * (0.75 + random() * 0.5);
        draw(0, 0);
        if (radius > 5) {
          // Bristles.
          for (let k = 0; k < 2; k += 1) {
            const e = (random() - 0.5) * 34;
            ctx.strokeStyle = `rgba(${(r + e) | 0},${(g + e) | 0},${(b + e) | 0},0.28)`;
            ctx.lineWidth = Math.max(0.8, radius * 0.12);
            draw((random() - 0.5) * radius * 0.7, (random() - 0.5) * radius * 0.7);
          }
        }
      }
    }
    // Bring back some of the clean drawing, so small forms stay easy to read.
    ctx.globalAlpha = keep;
    ctx.drawImage(source, 0, 0);
    ctx.globalAlpha = 1;
    return out;
  }

  /**
   * A wood engraving with a watercolour wash (art bible 2.2: Zone 5, La Biblioteca).
   * Dark areas get lines, then crossed lines. The lines bend with the light, so forms look round.
   * `gap` is the space between lines, in pixels of the output image.
   */
  function engrave(source, { gap, wash = 0.7, edge = 1, tone = 1, from = 0.16, paper = true }) {
    const { width: w, height: h } = source;
    const read = (radius) => {
      const [, ctx] = make(w, h);
      if (paper) {
        ctx.fillStyle = '#F3ECDC';
        ctx.fillRect(0, 0, w, h);
      }
      ctx.filter = radius ? `blur(${radius}px)` : 'none';
      ctx.drawImage(source, 0, 0);
      return ctx.getImageData(0, 0, w, h).data;
    };
    const near = read(gap * 0.12);
    const round = read(gap * 1.1);
    const colour = read(gap * 0.3);
    const light = (data, i) => (data[i] * 0.3 + data[i + 1] * 0.59 + data[i + 2] * 0.11) / 255;
    const ramp = (v, a, b) => Math.min(1, Math.max(0, (v - a) / (b - a)));
    const [out, octx] = make(w, h);
    const image = octx.createImageData(w, h);
    const px = image.data;
    // One set of lines: 1 inside a line, 0 between lines. `width` is the share of the gap.
    const lines = (phase, width) => {
      if (width <= 0) return 0;
      const away = Math.abs(phase - Math.floor(phase) - 0.5) * 2;
      return ramp(width - away, -0.7 / gap, 1.6 / gap);
    };
    const step = Math.max(1, Math.round(gap * 0.2));
    const INK = [27, 27, 31];
    const PAPER = [243, 236, 220];
    for (let y = 0; y < h; y += 1) {
      for (let x = 0; x < w; x += 1) {
        const i = (y * w + x) * 4;
        const alpha = near[i + 3];
        if (alpha === 0) continue;
        const l = light(near, i);
        const soft = light(round, i);
        const dark = Math.min(1, (1 - l) * tone);
        const wave =
          Math.sin(x / (gap * 31)) * 0.9 + Math.sin(y / (gap * 23) + x / (gap * 57)) * 0.8;
        const bend = soft * 7;
        const hand = 0.05 * Math.sin(x * 0.11 + y * 0.07);
        const a = lines(
          y / gap + bend + wave,
          ramp(dark, from, 0.95) * 0.74 + hand * (dark > from + 0.04),
        );
        const b = lines((x * 0.64 + y * 0.77) / gap - bend + wave, ramp(dark, 0.46, 1.05) * 0.72);
        const c = lines((x * 0.8 - y * 0.6) / gap + bend, ramp(dark, 0.7, 1.05) * 0.8);
        let ink = Math.max(a, b, c);
        // The outline: a line where the colour changes fast.
        const xa = Math.max(0, x - step);
        const xb = Math.min(w - 1, x + step);
        const ya = Math.max(0, y - step);
        const yb = Math.min(h - 1, y + step);
        let slope = 0;
        for (let k = 0; k < 3; k += 1)
          slope +=
            Math.abs(near[(y * w + xa) * 4 + k] - near[(y * w + xb) * 4 + k]) +
            Math.abs(near[(ya * w + x) * 4 + k] - near[(yb * w + x) * 4 + k]);
        for (const j of [y * w + xa, y * w + xb, ya * w + x, yb * w + x])
          if (near[j * 4 + 3] < 128) slope = 255;
        ink = Math.max(ink, ramp(slope * edge, 60, 170) * 0.95);
        // The wash: the colour of the drawing, but light, because the lines give the shade.
        const top = Math.max(colour[i], colour[i + 1], colour[i + 2], 1);
        const lift = (0.74 + 0.26 * (top / 255)) * (255 / top);
        for (let k = 0; k < 3; k += 1) {
          const tint = Math.min(255, colour[i + k] * lift);
          const base = PAPER[k] * (1 - wash + (wash * tint) / 245);
          px[i + k] = base + (INK[k] - base) * ink;
        }
        px[i + 3] = alpha;
      }
    }
    octx.putImageData(image, 0, 0);
    return out;
  }

  /**
   * A flat print, like a modern poster (Zone 6, El Mundo Hoy). Soft shade becomes a few flat tones.
   * `tones` is the number of steps from black to white.
   */
  function print(source, { tones }) {
    const { width: w, height: h } = source;
    const [out, ctx] = make(w, h);
    ctx.drawImage(source, 0, 0);
    const image = ctx.getImageData(0, 0, w, h);
    const px = image.data;
    for (let i = 0; i < px.length; i += 4) {
      if (px[i + 3] === 0) continue;
      const l = (px[i] * 0.3 + px[i + 1] * 0.59 + px[i + 2] * 0.11) / 255;
      const at = l * tones;
      const low = Math.floor(at);
      // A narrow soft edge between two tones, so the steps are smooth.
      const t = Math.min(1, Math.max(0, (at - low - 0.44) / 0.12));
      const k = ((low + t) / tones + 0.012) / (l + 0.012);
      for (let c = 0; c < 3; c += 1) px[i + c] = Math.min(255, px[i + c] * k);
    }
    ctx.putImageData(image, 0, 0);
    return out;
  }

  /** Paper grain: small light and dark points, 7% (art bible 7.2). */
  function grain(canvas, amount, seed = 3) {
    const { width: w, height: h } = canvas;
    const ctx = canvas.getContext('2d');
    const image = ctx.getImageData(0, 0, w, h);
    const random = rng(seed);
    const size = 512;
    const noise = new Float32Array(size * size);
    for (let i = 0; i < noise.length; i += 1) noise[i] = random() - 0.5;
    const at = (x, y) => noise[((y & 511) << 9) | (x & 511)];
    for (let y = 0; y < h; y += 1) {
      for (let x = 0; x < w; x += 1) {
        const i = (y * w + x) * 4;
        if (image.data[i + 3] === 0) continue;
        const v =
          (at(x, y) + at(x + 1, y) + at(x, y + 1) + at((x >> 1) + 91, (y >> 1) + 37) * 1.6) *
          amount *
          255 *
          0.4;
        image.data[i] += v;
        image.data[i + 1] += v;
        image.data[i + 2] += v;
      }
    }
    ctx.putImageData(image, 0, 0);
  }

  window.bake = async ({ svg, width, height, style, quality }) => {
    const image = new Image();
    const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
    await new Promise((resolve, reject) => {
      image.onload = resolve;
      image.onerror = () => reject(new Error('The drawing is not valid SVG'));
      image.src = url;
    });
    const [source, sctx] = make(width, height);
    sctx.drawImage(image, 0, 0, width, height);
    URL.revokeObjectURL(url);
    let out = source;
    if (style) {
      out = (style.gap ? engrave : style.tones ? print : paint)(source, style);
      // Firm edges: cut the painting with the shape of the drawing.
      const octx = out.getContext('2d');
      octx.globalCompositeOperation = 'destination-in';
      octx.drawImage(source, 0, 0);
      octx.globalCompositeOperation = 'source-over';
      if (style.grain) grain(out, style.grain);
    }
    return out.toDataURL('image/webp', quality);
  };
})();
