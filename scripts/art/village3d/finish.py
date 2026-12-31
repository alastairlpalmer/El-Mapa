"""From the renders to the files of the game: the sky, the outlines of the places, WebP."""

import json
import os
import sys

import numpy as np
from PIL import Image, ImageFilter

tmp, root = sys.argv[1:3]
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


def save(img, name, quality):
    path = os.path.join(out, name)
    img.save(path, quality=quality, method=6)
    print(f'{name}: {os.path.getsize(path) // 1024} KB')


cuts = {}
for shape, plan in plans.items():
    bx, by = plan['bleed']
    for time in SKY:
        path = os.path.join(tmp, f'{shape}-{time}.png')
        if not os.path.exists(path):
            continue
        front = Image.open(path).convert('RGBA')
        w, h = front.size
        back = sky(time, w, h, round((by + 60) * h / (plan['height'] + 2 * by)))
        back.alpha_composite(front)
        save(back.convert('RGB'), f'{shape}-{time}.webp', 72)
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
    path = os.path.join(tmp, f'{name}.png')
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
