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
      out = paint(source, style);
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
