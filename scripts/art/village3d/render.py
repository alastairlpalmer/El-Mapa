"""Builds the village in Blender and makes its pictures. See README.md in this folder."""

import argparse
import json
import math
import os
import sys
import time

import bpy
import numpy as np
from mathutils import noise as mnoise

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import future  # noqa: E402
import materials  # noqa: E402
import places  # noqa: E402
from kit import Mat, Mesh, cloud_mesh, leaves_at, lin  # noqa: E402

args = argparse.ArgumentParser()
args.add_argument('--plan', required=True)
args.add_argument('--root', required=True)
args.add_argument('--out', required=True)
args.add_argument('--shape', default='wide')
args.add_argument('--time', default='day')
args.add_argument('--samples', type=int, default=64)
args.add_argument('--scale', type=float, default=1.1)
args.add_argument('--masks', action='store_true')
args.add_argument('--crop', help='x0,y0,x1,y1 in units of the plan: a fast look at one part')
args.add_argument('--no-beauty', action='store_true')
A = args.parse_args()

plan = json.load(open(A.plan))[A.shape]
PITCH = math.radians(41)
S, C = math.sin(PITCH), math.cos(PITCH)
bx, by = plan['bleed']
W, H = plan['width'], plan['height']
LAMPS = ('#FFB45E', '#6FE7F5', '#C78BFF')  # the lights of the night, in turn
HORIZON = 84 if A.shape == 'wide' else 74


def spot(x, y, z=0.0):
    """A point of the plan on the ground of the model."""
    return (x / 100, -y / 100 / S, z)


bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
night, evening = A.time == 'night', A.time == 'evening'
materials.NIGHT.update(on=night or evening, power=0.6 if night else 0.42)
k = materials.make()
R = np.random.default_rng(7 if A.shape == 'wide' else 11)

# Materials with a picture.
art = os.path.join(A.root, 'assets/art')
tmp = os.path.dirname(os.path.abspath(A.out))


def png(name):
    from PIL import Image

    out = os.path.join(tmp, name.strip('/').replace('/', '-') + '.png')
    Image.open(os.path.join(art, name + '.webp')).convert('RGB').save(out)
    return out


k['globe'] = materials.picture('globe', png('opening/world'), 0.35, 0.25 if night else 0)
k['canvas'] = materials.picture('canvas', png(os.path.join(HERE, 'canvas')), 0.7, 0.3 if night else 0)
k['column'] = materials.plaster('column', '#EFE4CC', '#BCA982')
k['pages'] = materials.plain('pages', '#FFF4DA', 0.9, change=0.12)
k['face'] = materials.lit('face', '#FFF8E6', '#FFDf9A', 1.1)
k['face'].node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = 0.6

# ---- Masks for the ground ------------------------------------------------------------
stops = {**plan['places'], **plan['corners']}


def stop(name):
    x, y = stops[name]
    return (x, y + plan['size'] * 0.13) if name in plan['places'] else (x, y)


def curve(a, b, bend, n=40):
    dx, dy = b[0] - a[0], b[1] - a[1]
    c = ((a[0] + b[0]) / 2 - dy * bend * 2, (a[1] + b[1]) / 2 + dx * bend * 2)
    t = np.linspace(0, 1, n)[:, None]
    return (1 - t) ** 2 * np.array(a) + 2 * t * (1 - t) * np.array(c) + t**2 * np.array(b)


roads = [curve(stop(a), stop(b), bend) for a, b, bend in plan['roads']]
if A.shape == 'wide':
    roads.append(curve(stop('world'), (-340, 480), -0.12))
road_pts = np.concatenate(roads)
rv = np.array(plan['river'], dtype=float)


def smooth_line(p, n=16):
    out = [p[0]]
    for i in range(1, len(p) - 1):
        a = (p[i - 1] + p[i]) / 2 if i > 1 else p[0]
        b = (p[i] + p[i + 1]) / 2 if i < len(p) - 2 else p[-1]
        for t in np.linspace(0, 1, n)[1:]:
            out.append((1 - t) ** 2 * a + 2 * t * (1 - t) * p[i] + t**2 * b)
    return np.array(out)


river = smooth_line(rv)
RIVER = 24.0


def near(points, x, y, squash=1.0):
    """The distance from each (x, y) to the closest of the points."""
    from scipy.spatial import cKDTree

    tree = cKDTree(np.asarray(points) * [1, squash])
    return tree.query(np.stack([x.ravel(), y.ravel() * squash], 1), workers=-1)[0].reshape(x.shape)


step = 2.0
X0, X1, Y0, Y1 = -bx - 60, W + bx + 60, HORIZON - 16, H + by + 60
gx, gy = np.meshgrid(np.arange(X0, X1, step), np.arange(Y0, Y1, step))
dense = np.concatenate([np.stack([np.interp(np.linspace(0, len(r) - 1, 260), range(len(r)), r[:, j]) for j in (0, 1)], 1) for r in roads])
d_road = near(dense, gx, gy, 1.25)
dense_river = np.stack([np.interp(np.linspace(0, len(river) - 1, 1500), range(len(river)), river[:, j]) for j in (0, 1)], 1)
d_river = near(dense_river, gx, gy, 1.15)
yard = np.zeros_like(gx)
for name, (x, y) in plan['places'].items():
    wide = plan['size'] * (0.75 if name == 'plaza' else 0.52)
    q = np.hypot((gx - x) / wide, (gy - (y - 14)) / (wide * 0.5))
    yard = np.maximum(yard, np.clip(1.5 - q, 0, 1))
# The stones of the plaza, and of the small square with the fountain.
(px, py), (qx, qy) = plan['places']['plaza'], plan['places']['fountain']
pave = np.clip(1.45 - np.hypot((gx - px) / 205, (gy - py - 4) / 66), 0, 1)
pave = np.maximum(pave, np.clip(1.45 - np.hypot((gx - qx) / 108, (gy - qy + 26) / 58), 0, 1))
mask = np.stack([np.clip(1.32 - d_road / 21, 0, 1), yard, np.clip(1.9 - d_river / (RIVER + 8), 0, 1), pave], -1)
from PIL import Image  # noqa: E402

mask_path = os.path.join(tmp, f'mask-{A.shape}.png')
Image.fromarray((mask * 255).astype('uint8')).save(mask_path)
# The picture has its first row at the top, which is the far side (large Y).
size = ((X1 - X0) / 100, (Y1 - Y0) / 100 / S)
corner = (X0 / 100, -Y1 / 100 / S)
k['ground'] = materials.ground(mask_path, size, corner)

# ---- The ground ------------------------------------------------------------------------
gs = 7
tx, ty = np.meshgrid(np.arange(X0, X1 + gs, gs), np.arange(Y0, Y1 + gs, gs))
flat = np.minimum(1, np.minimum(near(dense, tx, ty) / 90, np.inf))
wob = np.array([mnoise.fractal((x / 260, y / 180, 3.1), 1, 2, 4) for x, y in zip(tx.ravel(), ty.ravel())]).reshape(tx.shape)
fine = np.array([mnoise.noise((x / 26, y / 20, 1.7)) for x, y in zip(tx.ravel(), ty.ravel())]).reshape(tx.shape)
bed = near(dense_river, tx, ty, 1.15)
tz = 0.05 * wob * flat + 0.008 * fine
tz -= 0.24 * np.clip(1.35 - bed / RIVER / 1.0, 0, 1)
tz += np.clip((HORIZON + 40 - ty) / 56, 0, 1) ** 2 * (0.1 + 0.35 * wob)


def ground_z(x, y):
    i = np.clip(((np.asarray(y) - Y0) / gs).round().astype(int), 0, tz.shape[0] - 1)
    j = np.clip(((np.asarray(x) - X0) / gs).round().astype(int), 0, tz.shape[1] - 1)
    return tz[i, j]


def sheet(name, x, y, z, mat, smooth=True):
    rows, cols = x.shape
    v = np.stack([x.ravel() / 100, -y.ravel() / 100 / S, z.ravel()], 1)
    i, j = np.meshgrid(np.arange(rows - 1), np.arange(cols - 1), indexing='ij')
    a = (i * cols + j).ravel()
    f = np.stack([a + cols, a + cols + 1, a + 1, a], 1)
    me = bpy.data.meshes.new(name)
    me.from_pydata(v.tolist(), [], f.tolist())
    me.materials.append(mat)
    me.polygons.foreach_set('use_smooth', [smooth] * len(f))
    ob = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(ob)
    return ob


sheet('ground', tx, ty, tz, k['ground'])
# Water: a band along the river, below the banks.
tan = np.gradient(river, axis=0)
tan /= np.linalg.norm(tan, axis=1, keepdims=True)
nor = np.stack([-tan[:, 1], tan[:, 0]], 1)
band = np.stack([river + nor * o for o in np.linspace(-34, 34, 7)], 1)
sheet('river', band[..., 0], band[..., 1], np.full(band.shape[:2], -0.105), k['water'])

# Hills behind the village, one behind the other.
haze = {'day': '#BFD3E6', 'evening': '#E8B49A', 'night': '#3A2F78'}[A.time]
for i, (crest, amount, tone, wave) in enumerate(((HORIZON - 34, 0.2, '#7F9150', 13), (HORIZON - 52, 0.5, '#6F8A5A', 18), (HORIZON - 72, 0.8, '#6E86A0', 26))):
    m = materials.far(f'far{i}', tone, haze, amount)
    xs = np.arange(X0, X1 + 16, 16)
    prof = np.array([mnoise.fractal((x / 420 + i * 9.3, i * 4.1, 0), 1, 2, 5) for x in xs])
    base = HORIZON - 10 - i * 90
    rows = np.linspace(0, 1, 26)
    hx, hr = np.meshgrid(xs, rows)
    hy = base - hr * 130
    # The screen height of a point is y - 100 z C. Find z so that the top of the hill is at `crest`.
    want = (base - 65 - (crest - prof * wave)) / 100 / C
    hz = want[None, :] - (1 - np.sin(hr * math.pi)) * 1.1
    bump = np.array([mnoise.fractal((a / 120, b / 60, i), 1, 2, 5) for a, b in zip(hx.ravel(), hy.ravel())]).reshape(hx.shape)
    hz = hz + bump * 0.07
    sheet(f'hill{i}', hx, hy, hz, m)

# ---- Plants ---------------------------------------------------------------------------
blockers = np.array([(x, y - 60) for x, y in plan['places'].values()])


def open_ground(x, y, room=0.0):
    """Is there space at this point? Works for arrays."""
    x, y = np.asarray(x, dtype=float), np.asarray(y, dtype=float)
    ok = near(dense, x, y) > 27 + room
    ok &= near(dense_river, x, y) > 38 + room
    for name, (px, py) in plan['places'].items():
        hw = plan['size'] * (0.72 if name == 'plaza' else 0.52)
        ok &= ~((np.abs(x - px) < hw + room) & (y > py - 150 - room * 0.4) & (y < py + 36 + room))
    return ok


def clear_view(x, y, tall):
    """A tree in front of a building hides it and its name. So its crown must be in open space too."""
    ok = open_ground(x, y, 14)
    for name, (px, py) in plan['places'].items():
        hw = plan['size'] * (0.74 if name == 'plaza' else 0.56)
        ok &= ~((np.abs(x - px) < hw + 22) & (y > py - 40) & (y - tall < py + 78))
    for px, py in plan['residents'].values():
        ok &= ~((np.abs(x - px) < 70) & (y > py - 90) & (y - tall < py + 24))
    return ok


# Fields: rows of wheat, lavender, vines and olives. In the free parts and past the edges.
fields = plan['fields']


def field_uv(f, x, y):
    """A point in the field: u and v go from -1 to 1. Every field is turned a little."""
    fx, fy, fw, fh = f[:4]
    a = 0.16 * math.sin(fx * 0.7 + fy)
    dx, dy = np.asarray(x) - fx, (np.asarray(y) - fy) / S
    return (dx * math.cos(a) + dy * math.sin(a)) / (fw / 2), (dy * math.cos(a) - dx * math.sin(a)) / (fh / 2 / S)


def in_field(x, y, grow=0.0):
    out = np.zeros(np.shape(x), bool)
    for f in fields:
        u, v = field_uv(f, x, y)
        q = 1.06 + grow / 60 + 0.05 * np.sin(np.asarray(x) / 21 + f[0]) + 0.05 * np.sin(np.asarray(y) / 14)
        out |= np.abs(u) ** 5 + np.abs(v) ** 5 < q
    return out


leaf_sets = {}


def grow(mat, pts, size, flat=0.0):
    leaf_sets.setdefault((mat, size, flat), []).append(pts)


def to3(x, y, z):
    return np.stack([x / 100, -y / 100 / S, ground_z(x, y) + z], 1)


for f in fields:
    fx, fy, fw, fh, kind = f
    rows = int(fh / (12 if kind != 'vines' else 24))
    a = 0.16 * math.sin(fx * 0.7 + fy)
    for i in range(rows):
        n = int(fw * (8 if kind == 'wheat' else 6))
        u = R.uniform(-1, 1, n)
        v = (i + 0.5) / rows * 2 - 1 + 0.05 * np.sin(u * 4 + fx) + R.normal(0, 0.035 if kind != 'vines' else 0.03, n)
        ok = np.abs(u) ** 5 + np.abs(v) ** 5 < 0.95 + R.normal(0, 0.12, n)
        dx, dy = u[ok] * fw / 2, v[ok] * fh / 2 / S
        x, y = fx + dx * math.cos(a) - dy * math.sin(a), fy + (dx * math.sin(a) + dy * math.cos(a)) * S
        ok = open_ground(x, y, 2)
        x, y = x[ok], y[ok]
        n = len(x)
        if not n:
            continue
        if kind == 'wheat':
            grow('wheat', to3(x, y, R.random(n) * 0.13), 0.028)
        elif kind == 'lavender':
            grow('olive_leaf', to3(x, y, R.random(n) * 0.05), 0.022)
            grow('lavender', to3(x, y, 0.05 + R.random(n) * 0.07), 0.02)
        else:
            grow('vine_leaf', to3(x, y, 0.05 + R.random(n) * 0.17), 0.03)

# Grass: small blades, thicker where the noise is high. Not on roads.
n = 520_000 if not A.no_beauty else 1000
x = R.uniform(X0, X1, n)
y = R.uniform(HORIZON - 10, Y1, n)
edge = near(dense, x, y, 1.25)
ok = (edge > 17 + R.random(n) * 9) & (near(dense_river, x, y, 1.15) > 31) & ~in_field(x, y)
for name, (px, py) in plan['places'].items():
    wide = plan['size'] * (0.7 if name == 'plaza' else 0.46)
    ok &= np.hypot((x - px) / wide, (y - (py - 14)) / (wide * 0.5)) > 0.75 + R.random(n) * 0.5
x, y = x[ok], y[ok]
dens = np.sin(x / 47) * np.cos(y / 31) + np.sin(x / 19 + y / 23) * 0.6
ok = R.random(len(x)) < 0.55 + dens * 0.3
x, y, dens = x[ok], y[ok], dens[ok]
n = len(x)
foot = to3(x, y, -0.005)
h = R.uniform(0.022, 0.06, n) * (1 + 0.35 * np.clip(dens, -1, 1))
a = R.uniform(0, math.pi, n)
side = np.stack([np.cos(a), np.sin(a), np.zeros(n)], 1) * 0.0055
tip = foot + np.stack([R.normal(0, 0.015, n), R.normal(0, 0.015, n), h], 1)
cloud_mesh('grass', np.stack([foot - side, foot + side, tip], 1).reshape(-1, 3), 3, k['grass'], np.clip(R.random(n) * 0.7 + 0.15 - dens * 0.12, 0, 1))

# Wild flowers in groups.
for i in range(170):
    x0, y0 = R.uniform(-bx, W + bx), R.uniform(HORIZON + 30, H + by)
    if not open_ground(np.array([x0]), np.array([y0]), 4)[0]:
        continue
    n = int(R.integers(14, 60))
    x, y = x0 + R.normal(0, 16, n), y0 + R.normal(0, 9, n)
    ok = open_ground(x, y, 0)
    x, y = x[ok], y[ok]
    if len(x):
        grow(['f_red', 'f_gold', 'f_white', 'f_violet', 'f_gold'][i % 5], to3(x, y, 0.045 + R.random(len(x)) * 0.03), 0.016, 0.6)

trunks = Mesh('trunks', 3)


def olive(x, y, s):
    b = to3(np.array([x]), np.array([y]), 0)[0]
    lean = R.normal(0, 0.05, 2)
    top = b + [lean[0], lean[1], 0.3 * s]
    trunks.tube([b - [0, 0, 0.05], b + [0.02, 0, 0.1 * s], top], [0.075 * s, 0.05 * s, 0.035 * s], k['trunk'], 8)
    for _ in range(3):
        d = R.normal(0, 0.16 * s, 3)
        trunks.tube([top - [0, 0, 0.05], top + [d[0], d[1], 0.17 * s]], [0.03 * s, 0.012 * s], k['trunk'], 6)
    mat = 'olive_leaf' if R.random() < 0.68 else 'oak_leaf'
    pts = []
    for _ in range(11):
        c = top + np.array([R.normal(0, 0.17), R.normal(0, 0.17), R.uniform(0.02, 0.34)]) * s
        n = 330
        d = R.normal(size=(n, 3))
        d /= np.linalg.norm(d, axis=1, keepdims=True)
        pts.append(c + d * R.uniform(0.6, 1.05, (n, 1)) * np.array([0.155, 0.155, 0.12]) * s)
    grow(mat, np.concatenate(pts), 0.026)


def cypress(x, y, s):
    b = to3(np.array([x]), np.array([y]), 0)[0]
    trunks.tube([b - [0, 0, 0.05], b + [0, 0, 0.2]], 0.03 * s, k['trunk'], 6)
    n = int(2300 * s)
    t = R.random(n) ** 0.8
    rad = 0.115 * s * np.sin(np.clip(t * 0.93 + 0.07, 0, 1) * math.pi) ** 0.6 * (1.15 - 0.5 * t)
    a = R.uniform(0, 2 * math.pi, n)
    rad = rad * R.uniform(0.75, 1.08, n) * (1 + 0.12 * np.sin(a * 5 + t * 9))
    grow('cypress_leaf', b + np.stack([rad * np.cos(a), rad * np.sin(a), 0.05 + t * 1.05 * s], 1), 0.024)


def bush(x, y, s):
    b = to3(np.array([x]), np.array([y]), 0)[0]
    n = int(420 * s)
    d = R.normal(size=(n, 3))
    d /= np.linalg.norm(d, axis=1, keepdims=True)
    d[:, 2] = np.abs(d[:, 2])
    grow('oak_leaf' if R.random() < 0.5 else 'olive_leaf', b + d * R.uniform(0.7, 1.05, (n, 1)) * np.array([0.15, 0.15, 0.14]) * s, 0.024)
    if R.random() < 0.4:
        grow(['f_pink', 'f_white', 'f_gold'][int(R.integers(3))], b + d[: n // 4] * np.array([0.16, 0.16, 0.15]) * s, 0.02)


spots = []


def free_spot(x, y, tall, gap):
    if in_field(np.array([x]), np.array([y]), 8)[0] and tall > 40:
        return False
    if not clear_view(np.array([x]), np.array([y]), tall)[0]:
        return False
    return all(math.hypot(a - x, (b - y) * 1.3) > gap + g for a, b, g in spots)


# The neighbours' houses, on the edges of the village and in the free gaps.
index = 40
for x, y, turn, sc in plan['cottages']:
    c = places.Site(f'cottage{index}{x}', k, spot(x, y), math.radians(turn), index, sc)
    places.cottage(c)
    c.finish()
    spots.append((x, y - 25, 52 * sc))
    index += 1

for i in range(5200):
    x, y = R.uniform(-bx, W + bx), R.uniform(HORIZON + 34, H + by)
    q = R.random()
    # Trees like company: the noise makes groups.
    group = mnoise.noise((x / 190, y / 150, 5.5))
    if q < 0.5:
        if group > 0.02 and free_spot(x, y, 74, 21):
            olive(x, y, R.uniform(0.75, 1.15))
            spots.append((x, y, 21))
    elif q < 0.66:
        if group > -0.1 and free_spot(x, y, 100, 13):
            cypress(x, y, R.uniform(0.75, 1.1))
            spots.append((x, y, 13))
    elif q < 0.86 and len(spots) < 420:
        if free_spot(x, y, 26, 12):
            bush(x, y, R.uniform(0.5, 1.1))
            spots.append((x, y, 12))
    elif free_spot(x, y, 14, 10) and i % 3 == 0:
        s = R.uniform(0.03, 0.09)
        b = to3(np.array([x]), np.array([y]), 0)[0]
        trunks.ball(b, (s, s * 0.8, s * 0.7), k['rock'], tuple(R.uniform(0, 1, 3)), 8)
        spots.append((x, y, 8))

# Reeds and stones at the river.
for i in range(330):
    j = int(R.integers(2, len(river) - 1))
    sd = R.choice([-1, 1])
    p = river[j] + nor[j] * sd * R.uniform(26, 36) + R.normal(0, 3, 2)
    if near(dense, np.array([p[0]]), np.array([p[1]]))[0] < 32:
        continue
    b = to3(np.array([p[0]]), np.array([p[1]]), 0)[0]
    if R.random() < 0.5:
        s = R.uniform(0.02, 0.065)
        trunks.ball(b, (s, s * 0.8, s * 0.6), k['rock'], tuple(R.uniform(0, 1, 3)), 8)
    else:
        for _ in range(9):
            d = R.normal(0, 0.03, 2)
            trunks.tube([b + [d[0], d[1], -0.03], b + [d[0] * 1.8, d[1] * 1.8, R.uniform(0.08, 0.2)]], [0.006, 0.002], k['vine_leaf'], 4, cap=False)

# Low walls of dry stone.
for x0, y0, x1, y1 in plan['walls']:
    n = max(2, int(math.hypot(x1 - x0, y1 - y0) / 9))
    for i in range(n + 1):
        for lay in range(3):
            x = x0 + (x1 - x0) * (i + (lay % 2) * 0.5) / n + R.normal(0, 0.8)
            y = y0 + (y1 - y0) * (i + (lay % 2) * 0.5) / n + R.normal(0, 0.8)
            if near(dense, np.array([x]), np.array([y]))[0] < 25:
                continue
            b = to3(np.array([x]), np.array([y]), lay * 0.042)[0]
            trunks.box(b, (R.uniform(0.07, 0.11), R.uniform(0.06, 0.08), 0.045), k['rock'], R.uniform(-0.3, 0.3) + math.atan2(-(y1 - y0) / S, x1 - x0))

# Bridges: where a road crosses the river.
for (a, b, bend), pts in zip(plan['roads'], roads):
    d = near(dense_river, pts[:, 0], pts[:, 1])
    i = int(np.argmin(d))
    if d[i] > 14:
        continue
    t = pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]
    turn = math.atan2(-t[1] / S, t[0])
    m = Mesh(f'bridge-{a}-{b}', 4)
    for j in range(11):
        u = (j - 5) / 5
        arch = 0.09 * (1 - u * u)
        m.box((u * 0.46, 0, arch - 0.01), (0.09, 0.42, 0.035), k['deck'])
    for sy in (-0.2, 0.2):
        for u in (-1, -0.33, 0.33, 1):
            m.box((u * 0.46, sy, 0.09 * (1 - u * u) - 0.05), (0.04, 0.04, 0.24), k['beam'])
        m.tube([(u * 0.5, sy, 0.17 + 0.09 * (1 - u * u)) for u in np.linspace(-1, 1, 9)], 0.017, k['beam'], 6)
        m.tube([(u * 0.52, sy * 0.95, -0.05 + 0.09 * (1 - u * u)) for u in np.linspace(-1, 1, 9)], 0.035, k['beam'], 6)
    m.build(spot(pts[i][0], pts[i][1], 0.0), turn, 0.004)

trunks.build()
for (mat, sz, fl), sets in leaf_sets.items():
    pts = np.concatenate(sets)
    cloud_mesh(f'leaves-{mat}-{sz}', leaves_at(R, pts, sz, fl), 4, k[mat], R.random(len(pts)))

# ---- The places -----------------------------------------------------------------------
sites = {}
warm = []
for i, name in enumerate(plan['places']):
    x, y = plan['places'][name]
    base = float(np.mean(ground_z(np.array([x - 40, x, x + 40]), np.array([y - 30, y, y - 30]))))
    s = places.Site(name, k, spot(x, y, base), math.radians(places.TURN[name]), i + 1, places.SCALE.get(name, 1.0) * plan['size'] / 192)
    places.BUILD[name](s)
    s.finish()
    sites[name] = s
    c, d = math.cos(s.turn), math.sin(s.turn)
    for lx, ly, lz, size in s.lights:
        q = s.scale
        warm.append((s.at[0] + (lx * c - ly * d) * q, s.at[1] + (lx * d + ly * c) * q, s.at[2] + lz * q, size))
x, y = plan['residents']['mill']
m = places.Site('mill', k, spot(x, y, 0.0), 0.0, 30, 0.62)
places.mill(m)
m.finish()
future.extras(plan, A.shape, spot, k)

# ---- Light ------------------------------------------------------------------------------
world = bpy.data.worlds.new('sky')
scene.world = world
world.use_nodes = True
bg = world.node_tree.nodes['Background']
sun = bpy.data.lights.new('sun', 'SUN')
sun_ob = bpy.data.objects.new('sun', sun)
bpy.context.collection.objects.link(sun_ob)


def aim(ob, azimuth, height):
    """The sun stands at `azimuth` (0 = behind the viewer, positive = left) and `height`, in degrees."""
    ob.rotation_euler = (math.radians(90 - height), 0, math.radians(-azimuth))


if night:
    bg.inputs[0].default_value, bg.inputs[1].default_value = lin('#6C80BC'), 0.55
    sun.color, sun.energy, sun.angle = lin('#BCCBF5')[:3], 1.15, math.radians(3)
    aim(sun_ob, -48, 42)
elif evening:
    bg.inputs[0].default_value, bg.inputs[1].default_value = lin('#B7B0D6'), 0.8
    sun.color, sun.energy, sun.angle = lin('#FFB066')[:3], 4.2, math.radians(2.2)
    aim(sun_ob, 66, 17)
else:
    bg.inputs[0].default_value, bg.inputs[1].default_value = lin('#B4CCF0'), 1.05
    sun.color, sun.energy, sun.angle = lin('#FFE9C4')[:3], 4.1, math.radians(1.4)
    aim(sun_ob, 52, 43)

if night or evening:
    for i, (x, y, z, size) in enumerate(warm):
        p = bpy.data.lights.new(f'lamp{i}', 'POINT')
        p.color, p.shadow_soft_size = lin(LAMPS[i % 3] if night else '#FFB45E')[:3], size * 0.9
        p.energy = (2.2 if size < 0.06 else 4.5 if size < 0.1 else 15) * (1 if night else 0.4)
        ob = bpy.data.objects.new(p.name, p)
        ob.location = (x, y - 0.02 - size * 1.3, z - size * 0.8)
        bpy.context.collection.objects.link(ob)

# ---- The camera: from the front and above, with no perspective ------------------------------
cam = bpy.data.cameras.new('cam')
cam_ob = bpy.data.objects.new('cam', cam)
bpy.context.collection.objects.link(cam_ob)
scene.camera = cam_ob
cam.type = 'ORTHO'
full_w, full_h = W + 2 * bx, H + 2 * by
cam.sensor_fit = 'HORIZONTAL'
cam.ortho_scale = full_w / 100
middle = np.array(spot(W / 2, H / 2))
cam_ob.location = middle + np.array([0, -C, S]) * 40
cam_ob.rotation_euler = (math.pi / 2 - PITCH, 0, 0)
cam.clip_end = 200

rd = scene.render
rd.resolution_x, rd.resolution_y = round(full_w * A.scale), round(full_h * A.scale)
rd.engine = 'CYCLES'
rd.film_transparent = True
if A.crop:
    c = [float(v) for v in A.crop.split(',')]
    rd.use_border = rd.use_crop_to_border = True
    rd.border_min_x, rd.border_max_x = (c[0] + bx) / full_w, (c[2] + bx) / full_w
    rd.border_min_y, rd.border_max_y = 1 - (c[3] + by) / full_h, 1 - (c[1] + by) / full_h
rd.image_settings.file_format, rd.image_settings.color_mode = 'PNG', 'RGBA'
cy = scene.cycles
cy.samples, cy.use_adaptive_sampling, cy.adaptive_threshold = A.samples, True, 0.03
cy.max_bounces, cy.diffuse_bounces, cy.glossy_bounces, cy.transmission_bounces = 5, 3, 2, 3
cy.sample_clamp_indirect = 3
cy.caustics_reflective = cy.caustics_refractive = False
cy.use_denoising = True
try:
    cy.denoiser = 'OPENIMAGEDENOISE'
except TypeError as e:
    print('no denoiser', e)
    cy.use_denoising = False
rd.use_persistent_data = True
scene.view_settings.view_transform = 'Khronos PBR Neutral'
scene.view_settings.exposure = {'day': 0.18, 'evening': 0.45, 'night': 1.05}[A.time]

if not A.no_beauty:
    rd.filepath = os.path.abspath(A.out)
    t = time.time()
    bpy.ops.render.render(write_still=True)
    print(f'{A.out}: {time.time() - t:.0f} s')

if A.masks:
    # Where the smoke of the two chimneys starts, in units of the plan.
    smoke = {}
    for name, (lx, ly, lz) in (('home', (0.42, 0.62, 1.34)), ('workshop', (-0.45, 0.62, 1.42))):
        s = sites[name]
        c, d = math.cos(s.turn) * s.scale, math.sin(s.turn) * s.scale
        wx, wy, wz = s.at[0] + lx * c - ly * d, s.at[1] + lx * d + ly * c, s.at[2] + lz * s.scale
        smoke[name] = [round(wx * 100), round(-(wy * S + wz * C) * 100)]
    json.dump(smoke, open(os.path.join(tmp, f'smoke-{A.shape}.json'), 'w'))
    # One white place on black. What stands in front of it stays black.
    m = Mat('mask')
    info = m.node('ShaderNodeObjectInfo')
    e = m.node('ShaderNodeEmission')
    pick = m.node('ShaderNodeMath', operation='COMPARE')
    pick.inputs[2].default_value = 0.1
    m.link(info.outputs['Object Index'], pick.inputs[0])
    m.link(pick.outputs[0], e.inputs['Strength'])
    m.link(e.outputs[0], m.out.inputs[0])
    bpy.context.view_layer.material_override = m.m
    bg.inputs[1].default_value = 0
    cy.samples, cy.use_denoising, cy.max_bounces, cy.use_adaptive_sampling = 6, False, 0, False
    scene.view_settings.view_transform, scene.view_settings.exposure = 'Raw', 0
    rd.film_transparent = False
    rd.image_settings.color_mode = 'BW'
    for i, name in enumerate(plan['places']):
        pick.inputs[1].default_value = i + 1
        rd.filepath = os.path.join(os.path.dirname(os.path.abspath(A.out)), f'mask-{A.shape}-{name}.png')
        bpy.ops.render.render(write_still=True)
