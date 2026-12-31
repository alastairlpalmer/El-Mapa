"""From the renders to the files of the game, in two steps. `paint.mjs` runs between them.
sky:   puts the sky and the skyline behind each render
files: a soft glow on the lights, the outlines of the places, WebP"""

import json
import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter

tmp, root, step = sys.argv[1:4]
out = os.path.join(root, 'assets/art/village')
plans = json.load(open(os.path.join(tmp, 'plan.json')))
SKY = {
    'day': ('#6FA8DC', '#D9E8F0', '#FFFFFF', 0.85),
    'evening': ('#6F7DB8', '#F7C08E', '#F6B7A0', 0.75),
    'night': ('#0E1638', '#34457F', '#4A5A94', 0.4),
}


def rgb(h):
    return np.array([int(h[i : i + 2], 16) for i in (1, 3, 5)], dtype=float)


def clouds(r, h, w):
    """Soft noise in several sizes, wider than high."""
    total = np.zeros((h, w))
    for size, k in ((3, 1.0), (6, 0.55), (13, 0.3), (28, 0.17), (60, 0.09)):
        g = r.random((size * 2, size))
        total += k * np.asarray(Image.fromarray(g).resize((w, h), Image.BICUBIC))
    total = (total - total.min()) / np.ptp(total)
    return np.clip((total - 0.52) / 0.3, 0, 1) ** 1.3


def sky(time, w, h, horizon):
    top, low, white, amount = SKY[time]
    r = np.random.default_rng(12)
    t = np.clip(np.arange(h) / horizon, 0, 1)[:, None, None] ** 1.4
    img = np.broadcast_to(rgb(top) * (1 - t) + rgb(low) * t, (h, w, 3)).copy()
    c = np.zeros((h, w))
    c[:horizon] = clouds(r, horizon, w)
    c = c[..., None] * amount
    img = img * (1 - c) + rgb(white) * c
    if time == 'night':
        n = 240
        for x, y, s in zip(r.integers(2, w - 2, n), (r.random(n) ** 1.3 * horizon).astype(int), r.random(n)):
            img[y : y + 2, x : x + 2] = np.maximum(img[y : y + 2, x : x + 2], 120 + 130 * s)
    return Image.fromarray(np.clip(img, 0, 255).astype('uint8')).convert('RGBA')


# The city far away: its colour, its lights, and how clear it is.
CITY = {
    'day': ((132, 168, 204), (222, 250, 250), 240),
    'evening': ((158, 132, 176), (255, 226, 178), 235),
    'night': ((74, 84, 150), (124, 240, 238), 245),
}


def skyline(time, front, k):
    """Towers, domes and halls behind the hills. `k` is pixels for each unit of the plan."""
    colour, lights, clear = CITY[time]
    w, h = front.size
    crest = (np.asarray(front)[..., 3] > 128).argmax(0)
    layer = Image.new('RGBA', (w * 2, h * 2), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    r = np.random.default_rng(5)
    for i in range(int(w / k / 42)):
        x = (i + r.random()) * 42 * k * 2
        foot = crest[min(w - 1, int(x / 2))] * 2 + 12
        high = r.uniform(14, 34) * k * 2 * (1.7 if i % 7 == 3 else 1)
        wide = r.uniform(8, 15) * k * 2
        q = r.random()
        fill = (*(int(c + (e - c) * 0.3 * q) for c, e in zip(colour, lights)), clear)
        lamp = (*lights, 255)
        if i % 7 == 3:
            low, neck = foot - high * 0.5, wide * 0.12
            d.polygon([(x - wide * 0.7, foot), (x - neck, low), (x, foot - high), (x + neck, low), (x + wide * 0.7, foot)], fill=fill)
            d.ellipse([x - wide * 0.6, low, x + wide * 0.6, foot - high * 0.42], fill=lamp)
        elif i % 4 == 1:
            d.pieslice([x - wide * 1.4, foot - high * 0.8, x + wide * 1.4, foot + high * 0.8], 180, 360, fill=fill)
            d.line([x - wide * 1.3, foot - high * 0.12, x + wide * 1.3, foot - high * 0.12], fill=lamp, width=3)
        else:
            d.rounded_rectangle([x - wide / 2, foot - high, x + wide / 2, foot + 20], wide / 2, fill=fill)
            d.line([x, foot - high * 0.8, x, foot - high * 0.2], fill=lamp, width=3)
    return layer.resize((w, h), Image.LANCZOS)


def bloom(img, amount):
    """A soft glow around the light lines."""
    a = np.asarray(img).astype(float) / 255
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    lit = np.clip((g - r - 0.25) / 0.2, 0, 1) * np.clip((g - 0.72) / 0.12, 0, 1) * np.clip((b - 0.7) / 0.12, 0, 1)
    lit = Image.fromarray((a * lit[..., None] * 255).astype('uint8'))
    glow = sum(np.asarray(lit.filter(ImageFilter.GaussianBlur(s))).astype(float) / 255 for s in (4, 14))
    return Image.fromarray((np.clip(1 - (1 - a) * (1 - np.clip(glow * amount, 0, 1)), 0, 1) * 255).astype('uint8'))


def save(img, name, quality):
    path = os.path.join(out, name)
    img.save(path, quality=quality, method=6)
    print(f'{name}: {os.path.getsize(path) // 1024} KB')


def renders():
    for shape, plan in plans.items():
        for time in SKY:
            yield shape, plan, time


if step == 'sky':
    for shape, plan, time in renders():
        path = os.path.join(tmp, f'{shape}-{time}.png')
        if not os.path.exists(path):
            continue
        front = Image.open(path).convert('RGBA')
        (w, h), by = front.size, plan['bleed'][1]
        k = h / (plan['height'] + 2 * by)
        back = sky(time, w, h, round((by + 60) * k))
        back.alpha_composite(skyline(time, front, k))
        back.alpha_composite(front)
        img = back.convert('RGB')
        if time == 'day':
            img = ImageEnhance.Brightness(ImageEnhance.Color(img).enhance(1.05)).enhance(1.07)
        img.save(os.path.join(tmp, f'sky-{shape}-{time}.png'))
    sys.exit()

cuts = {}
for shape, plan, time in renders():
    path = os.path.join(tmp, f'painted-{shape}-{time}.png')
    if os.path.exists(path):
        save(bloom(Image.open(path).convert('RGB'), 0.8 if time == 'night' else 0.5), f'{shape}-{time}.webp', 74)
for shape, plan in plans.items():
    bx, by = plan['bleed']
    # Each place: a small picture of its outline. The game shows the big picture through it.
    cuts[shape] = {}
    for name in plan['places']:
        path = os.path.join(tmp, f'mask-{shape}-{name}.png')
        if not os.path.exists(path):
            continue
        m = Image.open(path).convert('L')
        k = (plan['width'] + 2 * bx) / m.size[0]
        x0, y0, x1, y1 = m.point(lambda v: 255 if v > 40 else 0).getbbox()
        x0, y0, x1, y1 = x0 - 2, y0 - 2, x1 + 2, y1 + 2
        cut = m.crop((x0, y0, x1, y1)).filter(ImageFilter.GaussianBlur(0.4))
        alpha = Image.new('RGBA', cut.size, (0, 0, 0, 0))
        alpha.putalpha(cut)
        alpha.save(os.path.join(out, f'{shape}-{name}.webp'), quality=60, method=6, alpha_quality=70)
        cuts[shape][name] = [round(x0 * k - bx, 1), round(y0 * k - by, 1), round((x1 - x0) * k, 1), round((y1 - y0) * k, 1)]
    smoke = os.path.join(tmp, f'smoke-{shape}.json')
    if os.path.exists(smoke):
        cuts[shape]['smoke'] = json.load(open(smoke))
if all(cuts.values()):
    json.dump(cuts, open(os.path.join(root, 'src/village/cutouts.json'), 'w'), indent=2)

for name in ('donkey', 'sheep', 'cat', 'sails'):
    path = os.path.join(tmp, f'painted-{name}.png')
    if not os.path.exists(path):
        continue
    a = np.asarray(Image.open(path).convert('RGBA')).astype(float)
    if name != 'sails':
        # The shadow on the ground ends softly before the edge of the picture.
        h, w = a.shape[:2]
        x, y = np.minimum(np.arange(w), np.arange(w)[::-1]) / w, np.minimum(np.arange(h), np.arange(h)[::-1]) / h
        fade = np.clip(np.minimum(x[None, :], y[:, None] * 1.4) / 0.1, 0, 1)
        shadow = np.clip((a[..., 3] / 255 - 0.12) / 0.88, 0, 1) * fade
        a[..., 3] = np.where(a[..., 3] > 235, a[..., 3], shadow * 255)
    save(Image.fromarray(a.astype('uint8')), f'{name}.webp', 84)
