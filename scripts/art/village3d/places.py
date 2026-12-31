"""The buildings of the village. x is right, y is away from the viewer, z is up. 1 unit = 100 map units.
The front wall stands at y = 0, so the middle of the front foot is the point of the plan."""

import math

import numpy as np

import future
from kit import Mesh, cloud_mesh, leaves_at

PI = math.pi


class Site:
    """One place: hard parts with a bevel, soft parts without, and plants."""

    def __init__(self, name, k, at, turn, index, scale=1.0):
        self.k, self.at, self.turn, self.index, self.scale = k, at, turn, index, scale
        self.r = np.random.default_rng(sum(map(ord, name)))
        self.hard = Mesh(f'{name}-hard', 1)
        self.soft = Mesh(f'{name}-soft', 2)
        self.name = name
        self.plants = []
        self.lights = []

    def leaves(self, mat, centres, size, flat=0.0):
        self.plants.append((mat, np.asarray(centres, dtype=float), size, flat))

    def puff(self, mat, at, radius, n, size, flat=0.0):
        """Leaves in a soft round shape."""
        d = self.r.normal(size=(n, 3))
        d /= np.linalg.norm(d, axis=1, keepdims=True)
        d *= self.r.uniform(0.45, 1, size=(n, 1)) ** 0.5
        self.leaves(mat, np.asarray(at) + d * np.asarray(radius), size, flat)

    def finish(self):
        obs = []
        for mesh, bevel in ((self.hard, 0.009), (self.soft, 0)):
            if mesh.faces:
                obs.append(mesh.build(self.at, self.turn, bevel, self.index))
        for i, (mat, c, size, flat) in enumerate(self.plants):
            v = leaves_at(self.r, c, size, flat)
            ob = cloud_mesh(f'{self.name}-plant{i}', v, 4, self.k[mat], self.r.random(len(c)), self.at, self.index)
            ob.rotation_euler = (0, 0, self.turn)
            obs.append(ob)
        for ob in obs:
            ob.scale = (self.scale,) * 3
        return obs

    # ---- Parts ------------------------------------------------------------------
    def tiles(self, x, y, z, w, run, rise, away, mat='tiles'):
        """One side of a roof: rows of round clay tiles. (x, y, z) is the middle of the lower edge.
        `away` is 1 when the roof goes up away from the viewer, or -1."""
        m, r, k = self.soft, self.r, self.k[mat]
        long = math.hypot(run, rise)
        cols = max(3, round(w / 0.072))
        rows = max(2, round(long / 0.105))
        cw, rl = w / cols, long / rows
        ey, ez = run / long * away, rise / long
        ny, nz = -ez * away, abs(run) / long
        m.add([(x - w / 2, y, z - 0.012), (x + w / 2, y, z - 0.012), (x + w / 2, y + run * away, z + rise - 0.012), (x - w / 2, y + run * away, z + rise - 0.012)], [(0, 1, 2, 3)], k, seed=0.1)
        sides = 5
        for row in range(rows):
            for col in range(cols):
                cx = x - w / 2 + (col + 0.5) * cw + r.normal(0, 0.003)
                s0, s1 = row * rl - 0.018 + r.normal(0, 0.006), (row + 1) * rl + 0.012
                v = []
                for s, rad, lift in ((s0, cw * 0.54, 0.016), (s1, cw * 0.44, 0.0)):
                    for j in range(sides + 1):
                        a = PI * j / sides
                        h = rad * math.sin(a) * 0.85 + lift
                        v.append((cx - rad * math.cos(a), y + ey * s + ny * h, z + ez * s + nz * h))
                n = sides + 1
                f = [(j, j + 1, n + j + 1, n + j) if away > 0 else (j + 1, j, n + j, n + j + 1) for j in range(sides)]
                f.append(tuple(range(n)))
                m.add(v, f, k, smooth=False, seed=r.random())
        future.solar_roof(self, x, y, z, w, run, rise, away)

    def gable(self, x, y, z, w, d, rise, over=0.09, end='white', mat='tiles'):
        """A roof with its ridge from left to right. (x, y) is the middle of the front wall."""
        run = d / 2 + over
        slope = rise / (d / 2)
        low = z - over * slope
        for sx in (-1, 1):
            ex = x + sx * w / 2
            self.hard.add([(ex, y, z), (ex, y + d, z), (ex, y + d / 2, z + rise - 0.01), (ex - sx * 0.05, y, z), (ex - sx * 0.05, y + d, z), (ex - sx * 0.05, y + d / 2, z + rise - 0.01)],
                          [(0, 1, 2), (3, 5, 4)], self.k[end])
        self.tiles(x, y - over, low, w + over * 2, run, run * slope, 1, mat)
        self.tiles(x, y + d + over, low, w + over * 2, run, run * slope, -1, mat)
        n = max(3, round((w + over * 2) / 0.12))
        for i in range(n):
            a = x - w / 2 - over + (w + over * 2) * i / n
            self.soft.tube([(a - 0.01, y + d / 2, z + rise + 0.008), (a + (w + over * 2) / n, y + d / 2, z + rise + 0.002)], [0.05, 0.042], self.k[mat], 8)
        # The beams below the edge.
        for i in range(int(w / 0.16)):
            bx = x - w / 2 + 0.08 + i * 0.16
            self.hard.box((bx, y - over / 2, low - 0.02), (0.035, over + 0.02, 0.035), self.k['beam'])

    def walls(self, x, y, w, d, h, mat='white', band=None, band_h=0.2):
        self.hard.box((x, y + d / 2, -0.1), (w, d, h + 0.1), self.k[mat])
        if band:
            self.hard.box((x, y + d / 2, -0.1), (w + 0.025, d + 0.025, band_h + 0.1), self.k[band])

    def window(self, x, z, w=0.2, h=0.28, y=0.0, frame='pale', shutters=None, pots=None, bars=False, arch=False):
        k, H = self.k, self.hard
        H.box((x, y, z - 0.03), (w + 0.09, 0.05, h + 0.06), k[frame])
        H.box((x, y - 0.012, z), (w, 0.05, h), k['window'])
        for sx in (0,):
            H.box((x + sx, y - 0.036, z), (0.016, 0.02, h), k['beam'])
        H.box((x, y - 0.036, z + h * 0.55), (w, 0.02, 0.016), k['beam'])
        H.box((x, y - 0.03, z - 0.055), (w + 0.13, 0.11, 0.03), k[frame])
        if shutters:
            for sx in (-1, 1):
                H.box((x + sx * (w / 2 + 0.075), y - 0.03, z - 0.01), (0.1, 0.022, h + 0.02), k[shutters], turn=sx * 0.12)
        if bars:
            for i in range(5):
                bx = x - w / 2 + w * i / 4
                self.soft.tube([(bx, y - 0.075, z - 0.03), (bx, y - 0.075, z + h + 0.02)], 0.006, k['iron'], 5)
            for bz in (z, z + h * 0.6, z + h):
                self.soft.tube([(x - w / 2 - 0.01, y - 0.075, bz), (x + w / 2 + 0.01, y - 0.075, bz)], 0.006, k['iron'], 5)
        if pots:
            for i in range(2):
                self.pot(x - w / 4 + i * w / 2, y - 0.065, z - 0.025, 0.036, pots)

    def pot(self, x, y, z, size, flower='f_red'):
        self.soft.lathe((x, y, z), [(size * 0.7, 0), (size, size * 1.5), (size * 1.1, size * 1.5), (size * 1.1, size * 1.8), (size * 0.8, size * 1.8)], self.k['pot'], 12)
        self.puff('vine_leaf', (x, y, z + size * 2.3), (size * 1.4, size * 1.4, size), int(40 + size * 700), 0.016 + size * 0.12)
        self.puff(flower, (x, y - size * 0.2, z + size * 2.9), (size * 1.4, size * 1.3, size * 0.9), int(30 + size * 420), 0.013 + size * 0.1)

    def door(self, x, w, h, mat, frame='pale', y=0.0, round_top=True):
        k, H = self.k, self.hard

        def outline(hw, hh, n=10):
            if not round_top:
                return [(x - hw, 0), (x + hw, 0), (x + hw, hh), (x - hw, hh)]
            pts = [(x - hw, 0), (x + hw, 0)]
            pts += [(x + hw * math.cos(PI * i / n), hh - hw + hw * math.sin(PI * i / n)) for i in range(n + 1)]
            return pts

        H.slab(outline(w / 2 + 0.055, h + 0.055), y - 0.03, y + 0.02, k[frame])
        H.slab(outline(w / 2, h), y - 0.042, y + 0.0, k[mat])
        H.box((x, y - 0.045, 0.02), (0.012, 0.012, h - 0.05), k['iron'])
        self.soft.ball((x + w * 0.13, y - 0.055, h * 0.45), (0.014,) * 3, k['brass'], seg=8)
        H.box((x, y - 0.09, -0.05), (w + 0.2, 0.18, 0.08), k['pale'])

    def chimney(self, x, y, z, h=0.3, mat='white'):
        self.hard.box((x, y, z), (0.16, 0.14, h), self.k[mat])
        self.hard.box((x, y, z + h), (0.21, 0.19, 0.035), self.k['pale'])
        self.hard.box((x, y, z + h + 0.035), (0.12, 0.1, 0.05), self.k['iron'])

    def lantern(self, x, y, z, s=0.05):
        k = self.k
        self.soft.lathe((x, y, z), [(s * 0.55, 0), (s, s * 2.1)], k['lamp'], 6, smooth=False)
        self.soft.lathe((x, y, z + s * 2.1), [(s * 1.25, 0), (s * 0.7, s * 0.6), (s * 0.15, s * 1.0), (s * 0.15, s * 1.4)], k['iron'], 6, smooth=False)
        self.soft.lathe((x, y, z - s * 0.3), [(s * 0.3, 0), (s * 0.7, s * 0.3)], k['iron'], 6, smooth=False)
        for i in range(6):
            a = 2 * PI * i / 6
            self.soft.tube([(x + s * 0.57 * math.cos(a), y + s * 0.57 * math.sin(a), z), (x + s * 1.02 * math.cos(a), y + s * 1.02 * math.sin(a), z + s * 2.1)], s * 0.07, k['iron'], 4)
        self.lights.append((x, y, z + s, s))

    def wall_lamp(self, x, z, y=0.0):
        self.soft.tube([(x, y, z + 0.13), (x, y - 0.1, z + 0.15), (x, y - 0.1, z + 0.12)], 0.007, self.k['iron'], 5)
        self.lantern(x, y - 0.1, z, 0.034)

    def creeper(self, x0, x1, z0, z1, y, n, flower=None):
        """A plant on a wall, thicker at some points."""
        u = self.r.random((n, 2))
        px = x0 + (x1 - x0) * u[:, 0]
        pz = z0 + (z1 - z0) * u[:, 1] ** 0.8
        keep = np.sin(px * 17 + pz * 9) + np.sin(pz * 23 - px * 5) > -0.7
        c = np.stack([px, y - 0.02 - self.r.random(n) * 0.06, pz], 1)[keep]
        self.leaves('vine_leaf', c, 0.026)
        if flower:
            c = c[self.r.random(len(c)) < 0.45]
            self.leaves(flower, c + [0, -0.03, 0.005], 0.022)

    def bench(self, x, y, turn=0.0):
        k = self.k
        for sx in (-0.17, 0.17):
            self.hard.box((x + sx * math.cos(turn), y + sx * math.sin(turn), 0), (0.03, 0.11, 0.11), k['iron'], turn)
        self.hard.box((x, y, 0.11), (0.44, 0.13, 0.022), k['deck'], turn)
        self.hard.box((x - 0.06 * math.sin(turn), y + 0.06 * math.cos(turn), 0.17), (0.44, 0.02, 0.09), k['deck'], turn)

    def person(self, x, y, turn, top, low, hair='hair', dress=False, size=1.0, wave=False, hat=None):
        k, S = self.k, self.soft
        c, s = math.cos(turn), math.sin(turn)

        def p(a, b, z):
            return (x + (a * c - b * s) * size, y + (a * s + b * c) * size, z * size)

        if dress:
            S.lathe(p(0, 0, 0.03), [(q * size, h * size) for q, h in ((0.085, 0), (0.075, 0.1), (0.045, 0.24), (0.042, 0.26))], k[low], 14)
        for sx in (-0.03, 0.03):
            S.tube([p(sx, 0, 0.0), p(sx, 0, 0.24)], [0.022 * size, 0.032 * size], k['skin' if dress else low], 8)
            S.ball(p(sx, -0.018, 0.014), (0.022 * size, 0.036 * size, 0.016 * size), k['beam'], (0, 0, turn), 8)
        S.lathe(p(0, 0, 0.22), [(q * size, h * size) for q, h in ((0.045, 0), (0.052, 0.05), (0.062, 0.13), (0.055, 0.165), (0.02, 0.19), (0.02, 0.21))], k[top], 14, squash=0.8)
        for sx in (-1, 1):
            up = wave and sx > 0
            hand = p(0.12, -0.03, 0.5) if up else p(sx * 0.082, -0.05, 0.225)
            elbow = p(0.115, -0.01, 0.39) if up else p(sx * 0.09, 0.0, 0.3)
            S.tube([p(sx * 0.055, 0, 0.375), elbow, hand], [0.022 * size, 0.019 * size, 0.014 * size], k[top], 8)
            S.ball(hand, (0.017 * size,) * 3, k['skin'], seg=8)
        S.ball(p(0, 0, 0.475), (0.048 * size, 0.05 * size, 0.058 * size), k['skin'])
        S.ball(p(0, 0.012, 0.49), (0.054 * size, 0.054 * size, 0.055 * size), k[hair])
        if dress:
            S.ball(p(0, 0.055, 0.51), (0.03 * size,) * 3, k[hair], seg=10)
        if hat:
            S.lathe(p(0, 0.0, 0.515), [(q * size, h * size) for q, h in ((0.095, 0), (0.052, 0.008), (0.045, 0.045), (0.0, 0.052))], k[hat], 16)


# ---- The places ---------------------------------------------------------------------


def home(s):
    s.walls(0, 0, 1.42, 0.95, 0.78, 'white', 'indigo', 0.2)
    s.gable(0, 0, 0.78, 1.42, 0.95, 0.36)
    s.chimney(0.42, 0.62, 0.92, 0.34)
    s.door(0.0, 0.3, 0.52, 'teal')
    s.window(-0.47, 0.33, shutters='olive', pots='f_red')
    s.window(0.47, 0.33, bars=True, pots='f_red')
    s.wall_lamp(0.24, 0.46)
    s.creeper(-0.3, 0.3, 0.5, 0.74, 0, 420, 'f_pink')
    s.creeper(-0.3, -0.19, 0.0, 0.62, 0, 200, 'f_pink')
    s.pot(0.3, -0.14, 0, 0.06)
    s.pot(-0.66, -0.12, 0, 0.07, 'f_pink')
    s.bench(0.52, -0.2, 0.05)
    # A small room on the side.
    s.walls(0.95, 0.12, 0.5, 0.7, 0.5, 'white', 'indigo', 0.2)
    s.tiles(0.95, 0.03, 0.47, 0.6, 0.88, 0.22, 1)
    s.window(0.95, 0.2, 0.14, 0.18, 0.12)


def plaza(s):
    # The church, with a bell tower.
    s.hard.box((0, 0.75, -0.1), (0.95, 1.4, 1.0), s.k['stone'])
    s.gable(0, 0.05, 0.9, 0.95, 1.4, 0.3, end='stone')
    s.hard.box((0, 0.2, -0.1), (0.62, 0.5, 1.75), s.k['stone'])
    for z in (0.9, 1.62):
        s.hard.box((0, 0.2, z), (0.7, 0.58, 0.05), s.k['pale'])
    for x, y, turn in ((0, -0.055, 0), (-0.312, 0.2, PI / 2), (0.312, 0.2, PI / 2)):
        pts = [(-0.11, 1.12), (0.11, 1.12)] + [(0.11 * math.cos(PI * i / 8), 1.4 + 0.11 * math.sin(PI * i / 8)) for i in range(9)]
        if turn == 0:
            s.hard.slab(pts, y, y + 0.03, s.k['window'])
        else:
            s.hard.box((x, y, 1.12), (0.02, 0.2, 0.34), s.k['window'])
    s.soft.lathe((0, -0.05, 1.2), [(0.08, 0), (0.06, 0.05), (0.045, 0.13), (0.0, 0.16)], s.k['brass'], 14)
    s.soft.lathe((0, 0.2, 1.67), [(0.44, 0), (0.2, 0.32), (0.0, 0.72)], s.k['slate'], 4, smooth=False)
    s.soft.tube([(0, 0.2, 2.36), (0, 0.2, 2.6)], 0.012, s.k['iron'], 6)
    s.soft.tube([(-0.06, 0.2, 2.52), (0.06, 0.2, 2.52)], 0.012, s.k['iron'], 6)
    s.door(0, 0.28, 0.52, 'planks', 'pale', -0.05)
    s.soft.tube([(0, -0.05, 0.76), (0, -0.065, 0.76)], 0.1, s.k['pale'], 20)
    s.soft.tube([(0, -0.06, 0.76), (0, -0.075, 0.76)], 0.075, s.k['window'], 20)
    # Two houses at the sides.
    for sx, mat, fl in ((-1, 'white', 'f_red'), (1, 'cream', 'f_pink')):
        x = sx * 0.92
        s.walls(x, 0.12, 0.82, 0.75, 0.72, mat, 'indigo' if sx < 0 else 'terra', 0.17)
        s.gable(x, 0.12, 0.72, 0.82, 0.75, 0.27, end=mat)
        s.window(x - 0.2, 0.38, 0.15, 0.2, 0.12, pots=fl)
        s.window(x + 0.2, 0.38, 0.15, 0.2, 0.12, pots=fl)
        s.door(x, 0.17, 0.36, 'green' if sx < 0 else 'blue', y=0.12)
        s.wall_lamp(x + 0.02, 0.44, 0.12)
    # The flags of the fiesta.
    colours = ['cloth_red', 'cloth_gold', 'cloth_blue', 'cloth_white', 'cloth_green']
    for a, b in (((-1.3, 0.05, 0.78), (-0.31, -0.06, 0.98)), ((0.31, -0.06, 0.98), (1.3, 0.05, 0.78))):
        a, b = np.array(a), np.array(b)
        pts = [a * (1 - t) + b * t - np.array([0, 0.05, 0.14 * math.sin(PI * t)]) for t in np.linspace(0, 1, 12)]
        s.soft.tube(pts, 0.005, s.k['beam'], 5)
        for i in range(1, 11):
            p = pts[i]
            s.soft.add([p + [-0.036, 0, 0], p + [0.036, 0, 0], p + [0, -0.02, -0.095]], [(0, 1, 2)], s.k[colours[i % 5]])
    for x in (-0.5, 0.5):
        s.pot(x, -0.16, 0, 0.075)


def fountain(s):
    k = s.k
    y = 0.42
    s.soft.lathe((0, y, 0), [(0.62, 0), (0.62, 0.05), (0.56, 0.05)], k['cobble'], 40, smooth=False)
    s.soft.lathe((0, y, 0.05), [(0.47, 0), (0.45, 0.04), (0.45, 0.17), (0.49, 0.19), (0.49, 0.225), (0.41, 0.225), (0.41, 0.15)], k['pale'], 40, smooth=False)
    s.soft.lathe((0, y, 0.05), [(0.41, 0.0), (0.41, 0.17)], k['water'], 40)
    s.soft.lathe((0, y, 0.2), [(0.09, 0), (0.06, 0.06), (0.05, 0.26), (0.08, 0.3)], k['pale'], 20)
    s.soft.lathe((0, y, 0.5), [(0.06, 0), (0.2, 0.06), (0.225, 0.1), (0.19, 0.1)], k['pale'], 32)
    s.soft.lathe((0, y, 0.5), [(0.1, 0.05), (0.19, 0.088)], k['water'], 32)
    s.soft.lathe((0, y, 0.58), [(0.045, 0), (0.03, 0.1), (0.05, 0.14), (0.03, 0.19), (0.0, 0.21)], k['pale'], 16)
    for i in range(7):
        a = 2 * PI * i / 7 + 0.2
        c, d = math.cos(a), math.sin(a)
        s.soft.tube([(q * c, y + q * d, h) for q, h in ((0.21, 0.6), (0.27, 0.6), (0.31, 0.5), (0.335, 0.36), (0.345, 0.225))], [0.004, 0.004, 0.005, 0.006, 0.011], k['foam'], 5)
    for i in range(5):
        a = 2 * PI * i / 5 + 0.3
        s.soft.tube([(q * math.cos(a), y + q * math.sin(a), h) for q, h in ((0.02, 0.76), (0.07, 0.83), (0.12, 0.75), (0.145, 0.6))], 0.006, k['foam'], 5)
    s.person(-0.62, 0.0, 0.7, 'cloth_white', 'cloth_red', dress=True, size=0.92)
    s.person(-0.40, -0.1, -0.9, 'cloth_blue', 'beam', size=1.0, hat='paper')
    s.person(0.66, 0.12, -0.5, 'cloth_gold', 'indigo', size=0.96, wave=True)


def garden(s):
    k, r = s.k, s.r
    # Beds of flowers with a wooden edge.
    kinds = ['f_red', 'f_gold', 'f_violet', 'f_pink', 'f_white']
    for row, y in enumerate((0.05, 0.42, 0.79)):
        for i, x in enumerate((-0.5, 0.5)):
            s.hard.box((x, y + 0.11, 0), (0.86, 0.26, 0.09), k['planks'])
            s.hard.box((x, y + 0.11, 0.03), (0.8, 0.2, 0.075), k['soil'])
            for j in range(6):
                fx = x - 0.34 + j * 0.136
                s.puff('vine_leaf', (fx, y + 0.11, 0.16), (0.075, 0.09, 0.07), 110, 0.022)
                s.puff(kinds[(row * 2 + i + j // 3) % 5], (fx, y + 0.09, 0.215), (0.075, 0.09, 0.045), 70, 0.022, 0.5)
    # The arch with roses.
    for x in (-0.2, 0.2):
        for y in (1.08, 1.34):
            s.hard.box((x * 1.4, y, 0), (0.05, 0.05, 0.8), k['beam'])
    for y in (1.08, 1.34):
        s.soft.tube([(0.28 * math.cos(PI * i / 8), y, 0.78 + 0.26 * math.sin(PI * i / 8)) for i in range(9)], 0.025, k['beam'], 6)
    for i in range(15):
        a = PI * i / 14
        x, z = 0.29 * math.cos(a), 0.8 + 0.27 * math.sin(a)
        s.puff('vine_leaf', (x, 1.2, z), (0.09, 0.2, 0.08), 130, 0.026)
        s.puff('f_pink', (x, 1.13, z + 0.02), (0.1, 0.2, 0.09), 60, 0.026)
    for x in (-0.28, 0.28):
        for z in (0.12, 0.3, 0.48, 0.66):
            s.puff('vine_leaf', (x, 1.15, z), (0.07, 0.17, 0.1), 80, 0.026)
            s.puff('f_pink', (x, 1.08, z), (0.08, 0.15, 0.1), 26, 0.024)
    # A hedge at the back and at the sides.
    for x in np.arange(-1.0, 1.01, 0.1):
        if abs(x) > 0.38:
            s.puff('oak_leaf', (x, 1.25, 0.16), (0.11, 0.12, 0.17), 170, 0.026)
    # Fence.
    for sx in (-1, 1):
        for y in np.arange(0.0, 1.2, 0.17):
            s.hard.box((sx * 1.04, y, 0), (0.035, 0.035, 0.24), k['beam'])
        for z in (0.09, 0.18):
            s.hard.box((sx * 1.04, 0.57, z), (0.02, 1.15, 0.03), k['deck'])
    # The watering can.
    x, y = 0.16, -0.14
    s.soft.lathe((x, y, 0), [(0.075, 0), (0.07, 0.13), (0.055, 0.14)], k['slate'], 18)
    s.soft.tube([(x + 0.06, y, 0.05), (x + 0.15, y - 0.02, 0.12), (x + 0.19, y - 0.03, 0.19)], [0.018, 0.013, 0.02], k['slate'], 8)
    s.soft.tube([(x - 0.06, y, 0.05), (x - 0.12, y, 0.1), (x - 0.08, y, 0.19), (x + 0.02, y, 0.2), (x + 0.05, y, 0.14)], 0.009, k['slate'], 6)


def post(s):
    k = s.k
    s.walls(0, 0, 1.36, 0.9, 0.82, 'white', 'yellow', 0.34)
    s.hard.box((0, 0.45, 0.335), (1.4, 0.94, 0.03), k['indigo'])
    s.gable(0, 0, 0.82, 1.36, 0.9, 0.34)
    s.door(0, 0.28, 0.5, 'blue')
    s.window(-0.44, 0.42, 0.2, 0.24)
    s.window(0.44, 0.42, 0.2, 0.24)
    s.wall_lamp(-0.23, 0.45)
    # A board with a letter, on two small feet on the edge of the roof.
    s.hard.box((0, -0.12, 0.84), (0.56, 0.05, 0.36), k['yellow'])
    s.hard.box((0, -0.15, 0.89), (0.42, 0.02, 0.26), k['paper'])
    for a, b in (((-0.2, 1.14), (0, 1.0)), ((0, 1.0), (0.2, 1.14))):
        s.soft.tube([(a[0], -0.165, a[1]), (b[0], -0.165, b[1])], 0.009, k['indigo'], 5)
    s.soft.ball((0, -0.166, 1.0), (0.034, 0.012, 0.034), k['cloth_red'], seg=12)
    # The letter box.
    x, y = 0.88, -0.05
    s.soft.lathe((x, y, 0), [(0.125, 0), (0.125, 0.04), (0.105, 0.05), (0.105, 0.38), (0.125, 0.39), (0.12, 0.43), (0.06, 0.48), (0, 0.49)], k['postbox'], 26)
    s.hard.box((x, y - 0.105, 0.3), (0.12, 0.02, 0.022), k['iron'])
    s.hard.box((x, y - 0.105, 0.13), (0.1, 0.012, 0.1), k['paper'])
    s.pot(-0.5, -0.14, 0, 0.062)
    s.pot(0.3, -0.13, 0, 0.055, 'f_gold')
    # A bicycle would be nice, but a parcel is enough.
    s.hard.box((-0.28, -0.16, 0), (0.17, 0.13, 0.12), k['deck'], 0.3)


def workshop(s):
    k = s.k
    s.hard.box((0, 0.48, -0.1), (1.42, 0.96, 0.9), k['planks'])
    s.hard.box((0, 0.48, -0.1), (1.46, 1.0, 0.24), k['rubble'])
    for x in (-0.71, 0.71):
        s.hard.box((x, 0, 0.1), (0.07, 0.07, 0.72), k['beam'])
    s.gable(0, 0, 0.8, 1.42, 0.96, 0.4, 0.12, 'planks')
    s.chimney(-0.45, 0.62, 0.95, 0.4, 'rubble')
    # The open gate, with the light of the fire.
    s.hard.box((0.02, -0.03, -0.02), (0.72, 0.05, 0.64), k['beam'])
    s.hard.box((0.02, -0.04, 0.0), (0.62, 0.05, 0.57), k['inside'])
    for x, a in ((-0.42, 0.5), (0.46, -0.5)):
        s.hard.box((x, -0.12, 0.01), (0.3, 0.03, 0.57), k['planks'], a)
    s.window(-0.56, 0.38, 0.13, 0.18)
    s.window(0.58, 0.38, 0.13, 0.18)
    # A bench with tools.
    s.hard.box((0.02, -0.17, 0.2), (0.44, 0.18, 0.03), k['deck'])
    for sx in (-0.17, 0.21):
        s.hard.box((sx, -0.17, 0), (0.035, 0.14, 0.2), k['beam'])
    s.hard.box((-0.06, -0.18, 0.23), (0.1, 0.06, 0.05), k['cloth_red'])
    s.soft.tube([(0.1, -0.2, 0.24), (0.2, -0.14, 0.24)], 0.012, k['beam'], 6)
    s.hard.box((0.2, -0.14, 0.235), (0.05, 0.03, 0.035), k['iron'], 0.6)
    # The gear.
    def ring(rad, y0, y1, mat, teeth=0):
        pts = []
        n = teeth * 4 if teeth else 24
        for i in range(n):
            q = 2 * PI * i / n
            rr = rad * (1.22 if teeth and i % 4 in (0, 1) else 1)
            pts.append((rr * math.sin(q), 1.02 - rr * math.cos(q)))
        s.hard.slab(pts, y0, y1, k[mat])

    ring(0.19, -0.13, -0.07, 'brass', 10)
    ring(0.11, -0.145, -0.12, 'beam')
    ring(0.045, -0.165, -0.12, 'brass')
    # Planks, logs.
    for i in range(4):
        s.hard.box((0.86 + i * 0.035, 0.1, 0), (0.024, 0.09, 0.66 - i * 0.07), k['deck'], 0.25)
    for i, (x, z) in enumerate(((0, 0), (0.11, 0), (0.22, 0), (0.055, 0.095), (0.165, 0.095))):
        s.soft.tube([(-1.02 + x, -0.05, 0.055 + z), (-1.02 + x, 0.4, 0.055 + z)], 0.054, k['trunk'], 10)
        s.soft.tube([(-1.02 + x, -0.055, 0.055 + z), (-1.02 + x, -0.05, 0.055 + z)], 0.045, k['deck'], 10)


def well(s):
    k = s.k
    y = 0.4
    s.soft.lathe((0, y, -0.02), [(0.66, 0), (0.64, 0.035)], k['cobble'], 36, smooth=False)
    s.soft.lathe((0, y, 0), [(0.41, 0), (0.41, 0.36), (0.45, 0.37), (0.45, 0.42), (0.32, 0.42), (0.32, 0.2)], k['rubble'], 36, smooth=False)
    s.soft.lathe((0, y, 0), [(0.1, 0.27), (0.32, 0.28)], k['water'], 36)
    for x in (-0.4, 0.4):
        s.hard.box((x, y, 0), (0.075, 0.075, 1.06), k['beam'])
    s.gable(0, y - 0.32, 1.02, 0.92, 0.64, 0.27, 0.1, 'planks')
    s.soft.tube([(-0.46, y, 0.8), (0.5, y, 0.8)], 0.03, k['beam'], 10)
    s.soft.tube([(-0.1, y, 0.8), (0.1, y, 0.8)], 0.048, k['paper'], 12)
    s.soft.tube([(0.5, y, 0.8), (0.5, y - 0.02, 0.68), (0.58, y - 0.02, 0.68)], 0.012, k['iron'], 6)
    s.soft.tube([(0, y - 0.04, 0.8), (0, y - 0.04, 0.56)], 0.009, k['paper'], 6)
    s.soft.lathe((0, y - 0.04, 0.4), [(0.055, 0), (0.075, 0.14), (0.065, 0.14), (0.05, 0.04)], k['planks'], 16)
    s.puff('vine_leaf', (0.42, 0.1, 0.12), (0.13, 0.1, 0.13), 220, 0.028)
    s.puff('f_red', (0.42, 0.06, 0.2), (0.13, 0.09, 0.09), 90, 0.024)
    s.pot(-0.5, 0.03, 0, 0.06, 'f_violet')


def lamp(s):
    k = s.k
    y = 0.4
    # A small round square with steps, a wall and one large street lamp.
    s.soft.lathe((0, y, -0.02), [(0.74, 0), (0.74, 0.07), (0.6, 0.07), (0.6, 0.13), (0.0, 0.13)], k['cobble'], 40, smooth=False)
    s.soft.lathe((0, y, 0.11), [(0.2, 0), (0.2, 0.09), (0.15, 0.1), (0.13, 0.2), (0.09, 0.22)], k['pale'], 8, smooth=False)
    s.soft.lathe((0, y, 0.33), [(0.075, 0), (0.05, 0.07), (0.035, 0.12), (0.03, 0.85), (0.05, 0.88), (0.03, 0.92), (0.025, 1.0)], k['iron'], 14)
    s.soft.tube([(-0.3, y, 1.12), (0.3, y, 1.12)], 0.014, k['iron'], 6)
    s.lantern(0, y, 1.36, 0.135)
    for sx in (-1, 1):
        c = [(sx * (0.03 + 0.14 * math.sin(t)), y, 1.0 + 0.12 * t / PI + 0.0) for t in np.linspace(0, PI, 8)]
        s.soft.tube(c, 0.01, k['iron'], 5)
        s.soft.tube([(sx * 0.3, y, 1.12), (sx * 0.3, y, 1.06)], 0.01, k['iron'], 5)
        s.lantern(sx * 0.3, y, 0.88, 0.075)
    # A low wall at the back.
    for i in range(9):
        a = PI * (0.12 + 0.76 * i / 8)
        s.hard.box((0.68 * math.cos(a), y + 0.68 * math.sin(a), 0), (0.27, 0.1, 0.3), k['white'], a - PI / 2)
        s.hard.box((0.68 * math.cos(a), y + 0.68 * math.sin(a), 0.297 + 0.006 * (i % 2)), (0.29, 0.13, 0.03), k['pale'], a - PI / 2)
    s.bench(-0.36, y + 0.12, 0.7)
    s.pot(0.44, y - 0.05, 0.11, 0.07, 'f_violet')
    s.pot(-0.5, 0.0, 0.0, 0.06, 'f_violet')


def painting(s):
    k = s.k
    # The easel: two legs in front and one behind.
    for sx in (-1, 1):
        s.hard.box((sx * 0.36, 0.05, 0), (0.06, 0.06, 1.62), k['beam'], taper=0.8)
    s.soft.tube([(0, 0.62, 0), (0, 0.1, 1.55)], 0.032, k['beam'], 8)
    s.hard.box((0, 0.02, 0.36), (1.26, 0.2, 0.05), k['beam'])
    s.hard.box((0, 0.05, 1.5), (0.86, 0.05, 0.06), k['beam'])
    # The frame and the picture.
    w, h, z = 1.2, 0.86, 0.42
    s.hard.box((0, -0.01, z), (w, 0.05, h), k['gold'])
    for sx in (-1, 1):
        s.hard.box((sx * (w / 2 - 0.035), -0.03, z), (0.07, 0.08, h), k['gold'])
    for zz in (z, z + h - 0.07):
        s.hard.box((0, -0.03, zz), (w, 0.08, 0.07), k['gold'])
    a, b = w / 2 - 0.06, -0.042
    s.soft.add([(-a, b, z + 0.06), (a, b, z + 0.06), (a, b, z + h - 0.06), (-a, b, z + h - 0.06)], [(0, 1, 2, 3)], k['canvas'], uvs=[[(0, 0), (1, 0), (1, 1), (0, 1)]])
    # A stool with paint.
    s.soft.lathe((0.62, -0.2, 0), [(0.1, 0.2), (0.1, 0.225), (0.0, 0.225)], k['deck'], 20)
    for i in range(3):
        q = 2 * PI * i / 3 + 0.5
        s.soft.tube([(0.62 + 0.1 * math.cos(q), -0.2 + 0.1 * math.sin(q), 0), (0.62 + 0.05 * math.cos(q), -0.2 + 0.05 * math.sin(q), 0.2)], 0.012, k['beam'], 6)
    for i, c in enumerate(('cloth_red', 'cloth_gold', 'cloth_blue')):
        q = 2 * PI * i / 3
        s.soft.lathe((0.62 + 0.045 * math.cos(q), -0.2 + 0.045 * math.sin(q), 0.225), [(0.026, 0), (0.026, 0.055)], k[c], 12)
    s.soft.lathe((-0.62, -0.12, 0), [(0.06, 0), (0.07, 0.15), (0.06, 0.15), (0.05, 0.05)], k['pot'], 16)
    for i in range(6):
        q = s.r.uniform(-0.05, 0.05, 2)
        s.soft.tube([(-0.62, -0.12, 0.05), (-0.62 + q[0] * 1.6, -0.12 + q[1], 0.33)], 0.007, k['deck'], 5)
        s.soft.ball((-0.62 + q[0] * 1.7, -0.12 + q[1], 0.345), (0.011, 0.011, 0.028), k[['cloth_red', 'cloth_blue', 'cloth_gold'][i % 3]], seg=8)


def museum(s):
    k = s.k
    for i in range(4):
        s.hard.box((0, 0.52 - i * 0.0, i * 0.055), (1.86 - i * 0.1, 1.36 - i * 0.16, 0.055), k['pale'])
    z = 0.22
    s.hard.box((0, 0.68, z), (1.36, 0.78, 0.84), k['rose'])
    s.hard.slab([(-0.15, z), (0.15, z), (0.15, z + 0.56), (-0.15, z + 0.56)], 0.27, 0.3, k['pale'])
    s.hard.slab([(-0.105, z), (0.105, z), (0.105, z + 0.5), (-0.105, z + 0.5)], 0.262, 0.3, k['inside'])
    for x in (-0.6, -0.36, 0.36, 0.6) + (-0.18, 0.18):
        s.hard.box((x, 0.06, z), (0.15, 0.15, 0.04), k['pale'])
        n = 14
        s.soft.lathe((x, 0.06, z + 0.04), [(0.058, 0), (0.052, 0.3), (0.046, 0.72)], k['column'], n)
        s.hard.box((x, 0.06, z + 0.76), (0.14, 0.14, 0.06), k['pale'])
    s.hard.box((0, 0.5, z + 0.82), (1.5, 1.08, 0.12), k['column'])
    # The front triangle and the roof.
    top = z + 0.94
    tri = [(-0.8, top), (0.8, top), (0.0, top + 0.36)]
    s.hard.slab(tri, -0.06, 0.04, k['column'])
    s.hard.slab([(-0.6, top + 0.045), (0.6, top + 0.045), (0.0, top + 0.31)], -0.075, 0, k['cloth_blue'])
    for sx in (-1, 1):
        s.hard.add([(sx * 0.84, -0.09, top), (sx * 0.84, 1.1, top), (0, 1.1, top + 0.4), (0, -0.09, top + 0.4), (sx * 0.84, -0.09, top + 0.035), (sx * 0.84, 1.1, top + 0.035), (0, 1.1, top + 0.435), (0, -0.09, top + 0.435)],
                   [(0, 1, 2, 3), (7, 6, 5, 4), (0, 3, 7, 4), (1, 5, 6, 2), (0, 4, 5, 1)], k['pale'], seed=0.4)
    # The ridge of this roof goes away from the viewer: make the tiles, then turn them.
    first = len(s.soft.verts)
    s.tiles(0.505, -0.86, top + 0.03, 1.2, 0.86, 0.41, 1)
    s.tiles(0.505, 0.86, top + 0.03, 1.2, 0.86, 0.41, -1)
    for i in range(first, len(s.soft.verts)):
        v = s.soft.verts[i]
        s.soft.verts[i] = np.stack([-v[:, 1], v[:, 0], v[:, 2]], 1)
    s.soft.tube([(0, -0.1, top + 0.455), (0, 1.12, top + 0.455)], 0.045, k['tiles'], 8)
    s.soft.lathe((0, -0.085, top + 0.05), [(0.03, 0), (0.028, 0.012), (0.06, 0.07), (0.066, 0.11), (0.03, 0.15), (0.028, 0.17), (0.045, 0.185)], k['gold'], 20)
    for x, c in ((-0.48, 'cloth_red'), (0.48, 'cloth_blue')):
        s.hard.slab([(x - 0.075, z + 0.76), (x + 0.075, z + 0.76), (x + 0.075, z + 0.3), (x, z + 0.24), (x - 0.075, z + 0.3)], 0.2, 0.215, k[c])
    for x in (-0.86, 0.86):
        s.pot(x, -0.2, 0, 0.085, 'f_white')


def library(s):
    k = s.k
    s.hard.box((0, 0.45, -0.1), (1.32, 0.9, 0.95), k['cream'])
    s.hard.box((0, 0.45, -0.1), (1.36, 0.94, 0.24), k['stone'])
    s.hard.box((0, 0.45, 0.83), (1.42, 1.0, 0.07), k['pale'])
    books = ['cloth_red', 'cloth_blue', 'cloth_gold', 'cloth_green', 'teal', 'f_violet', 'terra']
    for sx in (-1, 1):
        x = sx * 0.41
        s.hard.box((x, 0, 0.19), (0.44, 0.06, 0.55), k['beam'])
        s.hard.box((x, -0.012, 0.22), (0.38, 0.05, 0.49), k['inside'])
        for row in range(3):
            z = 0.225 + row * 0.165
            s.hard.box((x, -0.045, z - 0.012), (0.38, 0.05, 0.014), k['beam'])
            bx = x - 0.18
            while bx < x + 0.165:
                w = s.r.uniform(0.02, 0.034)
                s.hard.box((bx + w / 2, -0.045, z), (w * 0.94, 0.035, s.r.uniform(0.09, 0.135)), k[books[s.r.integers(7)]])
                bx += w
    s.door(0, 0.24, 0.56, 'red')
    s.wall_lamp(-0.165, 0.5, 0)
    s.wall_lamp(0.165, 0.5, 0)
    # The roof is an open book.
    n = 12
    for sx in (-1, 1):
        def page(z, t, edge):
            v, f = [], []
            for j, y in enumerate((-0.16, 1.02)):
                for i in range(n + 1):
                    u = i / n
                    v.append((sx * u * edge, y, z + 0.19 * math.sin(PI * min(1, u * 1.15) ** 0.62) + 0.16 * u))
            low = [(a, b, c - t) for a, b, c in v]
            m = n + 1
            f += [(i, i + 1, m + i + 1, m + i) for i in range(n)]
            f += [(2 * m + i + 1, 2 * m + i, 3 * m + i, 3 * m + i + 1) for i in range(n)]
            f += [(i, 2 * m + i, 2 * m + i + 1, i + 1) for i in range(n)]
            f += [(m + i + 1, 3 * m + i + 1, 3 * m + i, m + i) for i in range(n)]
            f += [(n, 2 * m + n, 3 * m + n, m + n)]
            return v + low, f

        s.soft.add(*page(0.965, 0.075, 0.82), k['pages'])
        s.soft.add(*page(0.895, 0.03, 0.88), k['red'])
        for line in range(8):
            y = 0.02 + line * 0.115
            pts = []
            for u in np.linspace(0.17, 0.86 if line % 4 != 3 else 0.55, 8):
                pts.append((sx * u * 0.82, y, 0.972 + 0.19 * math.sin(PI * min(1, u * 1.15) ** 0.62) + 0.16 * u))
            s.soft.tube(pts, 0.009, k['bronze'], 4)
    s.hard.slab([(0.1, 1.17), (0.17, 1.17), (0.17, 0.86), (0.135, 0.91), (0.1, 0.86)], -0.2, -0.175, k['cloth_red'])
    s.pot(-0.5, -0.13, 0, 0.06, 'f_gold')
    s.pot(0.5, -0.13, 0, 0.06, 'f_red')


def school(s):
    k = s.k
    s.walls(0, 0, 1.5, 0.9, 0.78, 'white', 'terra', 0.24)
    s.gable(0, 0, 0.78, 1.5, 0.9, 0.33)
    # The wall with the bell.
    s.hard.slab([(-0.22, 0.78), (0.22, 0.78), (0.22, 1.28), (0.0, 1.46), (-0.22, 1.28)], -0.03, 0.12, k['white'])
    s.hard.slab([(-0.1, 1.0), (0.1, 1.0)] + [(0.1 * math.cos(PI * i / 8), 1.2 + 0.1 * math.sin(PI * i / 8)) for i in range(9)], -0.04, 0, k['window'])
    s.soft.lathe((0, -0.05, 1.03), [(0.07, 0), (0.05, 0.05), (0.038, 0.12), (0.0, 0.14)], k['brass'], 14)
    s.door(0, 0.3, 0.52, 'green')
    s.window(-0.48, 0.36, 0.26, 0.26)
    s.window(0.48, 0.36, 0.26, 0.26)
    s.wall_lamp(0.24, 0.46)
    # The blackboard outside.
    x, y = 0.96, -0.1
    for sx in (-0.17, 0.17):
        s.soft.tube([(x + sx * 1.2, y - 0.07, 0), (x + sx, y, 0.56)], 0.016, k['beam'], 6)
        s.soft.tube([(x + sx * 1.2, y + 0.14, 0), (x + sx, y, 0.56)], 0.016, k['beam'], 6)
    s.hard.box((x, y - 0.03, 0.17), (0.44, 0.03, 0.34), k['deck'])
    s.hard.box((x, y - 0.045, 0.2), (0.37, 0.02, 0.28), k['board'])
    for i, w in enumerate((0.26, 0.18, 0.22)):
        s.soft.tube([(x - 0.14, y - 0.058, 0.42 - i * 0.07), (x - 0.14 + w, y - 0.058, 0.42 - i * 0.07)], 0.006, k['paper'], 5)
    s.pot(-0.62, -0.13, 0, 0.065, 'f_gold')
    s.pot(-0.28, -0.13, 0, 0.055, 'f_red')


def tower(s):
    k = s.k
    s.hard.box((0, 0.42, -0.1), (0.92, 0.84, 0.86), k['stone'])
    s.hard.box((0, 0.42, 0.76), (1.0, 0.92, 0.05), k['pale'])
    s.hard.box((0, 0.42, 0.8), (0.76, 0.7, 0.9), k['stone'])
    s.hard.box((0, 0.42, 1.68), (0.86, 0.8, 0.06), k['pale'])
    s.soft.lathe((0, 0.42, 1.74), [(0.6, 0), (0.28, 0.34), (0.0, 0.78)], k['slate'], 4, smooth=False)
    s.soft.tube([(0, 0.42, 2.48), (0, 0.42, 2.74)], 0.011, k['iron'], 6)
    s.hard.slab([(0.01, 2.72), (0.17, 2.67), (0.01, 2.62)], 0.415, 0.425, k['cloth_red'])
    # The clock.
    y, z = 0.07, 1.28
    s.soft.tube([(0, y, z), (0, y - 0.045, z)], 0.31, k['gold'], 36)
    s.soft.tube([(0, y - 0.04, z), (0, y - 0.055, z)], 0.265, k['face'], 36)
    for i in range(12):
        a = 2 * PI * i / 12
        l = 0.2 if i % 3 else 0.175
        s.soft.tube([(l * math.sin(a), y - 0.06, z + l * math.cos(a)), (0.24 * math.sin(a), y - 0.06, z + 0.24 * math.cos(a))], 0.009 if i % 3 else 0.014, k['iron'], 5)
    s.soft.tube([(0, y - 0.066, z - 0.03), (0, y - 0.066, z + 0.2)], 0.012, k['iron'], 5)
    s.soft.tube([(-0.03, y - 0.07, z + 0.015), (0.13, y - 0.07, z - 0.075)], 0.015, k['iron'], 5)
    s.soft.ball((0, y - 0.07, z), (0.026,) * 3, k['cloth_red'], seg=10)
    s.door(0, 0.26, 0.5, 'planks')
    s.window(-0.31, 0.34, 0.11, 0.2)
    s.window(0.31, 0.34, 0.11, 0.2)
    s.creeper(-0.46, -0.2, 0.0, 0.72, 0, 260)
    s.pot(-0.26, -0.13, 0, 0.065)
    s.pot(0.28, -0.13, 0, 0.065)


def world(s):
    k = s.k
    y = 0.42
    s.soft.lathe((0, y, -0.02), [(0.62, 0), (0.62, 0.07), (0.52, 0.07), (0.52, 0.12), (0, 0.12)], k['cobble'], 36, smooth=False)
    s.soft.lathe((0, y, 0.1), [(0.3, 0), (0.3, 0.05), (0.2, 0.08), (0.08, 0.14), (0.055, 0.25), (0.08, 0.31), (0.1, 0.33)], k['beam'], 28)
    c, q = np.array([0, y, 1.02]), 0.56
    lean = math.radians(23)
    import bpy

    bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=32, radius=q)
    ob = bpy.context.object
    bpy.ops.object.shade_smooth()
    ob.data.materials.append(k['globe'])
    ob.pass_index = s.index
    # Spain and Africa look at the player.
    ob.rotation_euler = (0, lean, 0)
    from mathutils import Euler, Matrix

    m = Matrix.Rotation(s.turn, 4, 'Z') @ Matrix.Translation(c.tolist()) @ Matrix.Rotation(lean, 4, 'Y') @ Matrix.Rotation(math.radians(-80), 4, 'Z')
    ob.matrix_world = Matrix.Translation(s.at) @ Matrix.Scale(s.scale, 4) @ m
    # The ring from pole to pole.
    pts = []
    for t in np.linspace(-0.12, PI + 0.12, 28):
        a = PI / 2 - t + lean * -1
        pts.append((c[0] + (q + 0.06) * math.cos(a), y, c[2] + (q + 0.06) * math.sin(a)))
    s.soft.tube(pts, 0.03, k['brass'], 8)
    for sg in (-1, 1):
        d = np.array([math.sin(lean), 0, math.cos(lean)]) * sg
        s.soft.tube([c + d * (q - 0.01), c + d * (q + 0.085)], 0.022, k['brass'], 8)
    s.pot(-0.58, 0.0, 0, 0.06, 'f_gold')
    s.pot(0.58, 0.0, 0, 0.06, 'f_red')


def mill(s):
    k = s.k
    s.soft.lathe((0, 0.4, -0.05), [(0.36, 0), (0.355, 0.12)], k['indigo'], 30)
    s.soft.lathe((0, 0.4, 0.05), [(0.35, 0), (0.29, 0.85)], k['white'], 30)
    s.soft.lathe((0, 0.4, 0.9), [(0.35, 0), (0.33, 0.04), (0.0, 0.36)], k['slate'], 24)
    s.door(0, 0.16, 0.34, 'blue', y=0.05)
    s.window(0, 0.55, 0.09, 0.11, 0.09)
    s.soft.tube([(0, 0.3, 0.98), (0, -0.02, 0.94)], 0.03, k['beam'], 8)


def cottage(s):
    """A small house of a neighbour. It opens nothing. Every one is different."""
    r = s.r
    w, d, h = r.uniform(0.72, 1.0), r.uniform(0.6, 0.78), r.uniform(0.5, 0.68)
    wall = r.choice(['white', 'white', 'cream', 'rose'])
    s.walls(0, 0, w, d, h, wall, r.choice(['indigo', 'terra', 'stone', 'yellow']), 0.13)
    s.gable(0, 0, h, w, d, r.uniform(0.2, 0.3), 0.07, wall)
    x = r.choice([-1, 1]) * w * 0.22
    s.door(x, 0.16, 0.34, r.choice(['teal', 'green', 'blue', 'planks', 'red']))
    s.window(-x, 0.25, 0.14, 0.17, shutters=r.choice(['olive', None]), pots=r.choice(['f_red', 'f_pink', None]))
    if r.random() < 0.6:
        s.chimney(-x * 1.2, d * 0.62, h + 0.08, 0.24, wall)


BUILD = {f.__name__: f for f in (home, plaza, fountain, garden, post, workshop, well, lamp, painting, museum, library, school, tower, world)}
# A small turn for each place, in degrees. A village has no straight rows.
TURN = {'home': -14, 'plaza': 0, 'fountain': 0, 'garden': 8, 'post': 18, 'workshop': -20, 'well': -10, 'lamp': 0, 'painting': -14, 'museum': 8, 'library': -10, 'school': -17, 'tower': 14, 'world': 6}
SCALE = {'plaza': 1.02, 'fountain': 0.92, 'garden': 0.92, 'tower': 0.9, 'museum': 1.0, 'library': 1.05, 'world': 0.98, 'well': 1.02}
