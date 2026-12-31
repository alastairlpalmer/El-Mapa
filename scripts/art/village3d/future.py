"""The futuristic parts of the village: solar roofs, light rings, the glass garden, drones, the gate of the river."""

import math

import numpy as np

from kit import Mat, Mesh

AQUA, AMBER, GLASS = '#35E0DA', '#FFB84A', '#D8FBFA'
TAU = 2 * math.pi


# ---- Materials ----------------------------------------------------------------------
def light(name, colour, power):
    m = Mat(name, rough=0.3)
    m.colour(colour)
    m.glow(colour, power)
    return m.m


def clear(name, colour, amount, power=0.0):
    """Glass or a beam of light: `amount` is how much of its colour you see."""
    m = Mat(name, rough=0.05, spec=0.8)
    m.colour(colour)
    if power:
        m.glow(colour, power)
    t = m.node('ShaderNodeBsdfTransparent')
    x = m.node('ShaderNodeMixShader')
    x.inputs[0].default_value = amount
    m.link(t.outputs[0], x.inputs[1])
    m.link(m.b.outputs[0], x.inputs[2])
    m.link(x.outputs[0], m.out.inputs[0])
    return m.m


def solar(power):
    """Dark blue cells with thin bright lines."""
    m = Mat('solar', rough=0.12, spec=0.8)
    n = m.node('ShaderNodeTexBrick', offset=0.0)
    m.link(m.coords('UV'), n.inputs['Vector'])
    m.put(n.inputs['Color1'], '#14506E')
    m.put(n.inputs['Color2'], '#1C6484')
    m.put(n.inputs['Mortar'], '#8FE9EC')
    for name, value in (('Scale', 1), ('Mortar Size', 0.005), ('Mortar Smooth', 0.1), ('Brick Width', 0.15), ('Row Height', 0.13)):
        n.inputs[name].default_value = value
    m.colour(n.outputs['Color'])
    m.glow('#8FE9EC', m.math('MULTIPLY', n.outputs['Fac'], power))
    return m.m


def materials(dark):
    """In the dark the camera takes more light, so the large lights are weaker."""
    return {
        'solar': solar(0.12 if dark else 0.35),
        'ring': light('ring', AQUA, 1.5),
        'ring_warm': light('ring_warm', AMBER, 1.3),
        'glass': clear('glass', GLASS, 0.09),
        'beam_light': clear('beam_light', AQUA, 0.3, 0.2 if dark else 0.8),
    }


def road_light(m, road, square):
    """A thin line of light on both edges of each road, and around the squares."""
    edge = m.math('MULTIPLY', m.step(road, 0.335, 0.365), m.step(road, 0.40, 0.43, 1, 0))
    edge = m.math('MULTIPLY', edge, m.step(square, 0.3, 0.4, 1, 0))
    rim = m.math('MULTIPLY', m.step(square, 0.36, 0.39), m.step(square, 0.43, 0.46, 1, 0))
    m.glow(AQUA, m.math('MULTIPLY', m.math('MAXIMUM', edge, rim), 1.25))


# ---- Parts of a building ------------------------------------------------------------
def solar_roof(site, x, y, z, w, run, rise, away):
    """A solar panel on one side of a roof. The numbers are the same as for `Site.tiles`."""
    if w < 0.5:
        return
    long = math.hypot(run, rise)
    ny, nz = -rise / long * away, run / long

    def p(u, v, lift):
        return (x - w / 2 + w * u, y + run * away * v + ny * lift, z + rise * v + nz * lift)

    u0, u1, v0, v1 = 0.13, 0.87, 0.2, 0.86
    for mat, edge, low, high in (('frame_light', 0.02 / w, 0.05, 0.066), ('solar', 0, 0.05, 0.074)):
        e = edge * w / long
        corners = [(u0 - edge, v0 - e), (u1 + edge, v0 - e), (u1 + edge, v1 + e), (u0 - edge, v1 + e)]
        verts = [p(*c, high) for c in corners] + [p(*c, low) for c in corners]
        faces = [(0, 1, 2, 3), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)]
        wide, deep = w * (u1 - u0), long * (v1 - v0)
        uvs = [[(0, 0), (wide, 0), (wide, deep), (0, deep)]] + [[(0.05, 0.05)] * 4] * 4
        if away < 0:
            faces = [f[::-1] for f in faces]
            uvs[0] = uvs[0][::-1]
        site.soft.add(verts, faces, site.k[mat], uvs=uvs, seed=0.5)
    if away > 0:
        ends = [(x + s * (w / 2 - 0.02), y + 0.02, z - 0.035) for s in (-1, 1)]
        site.soft.tube(ends, 0.011, site.k['ring'], 6)


# ---- Parts of the village -----------------------------------------------------------
def circle(centre, r, tilt=0.0, turn=0.0, n=72):
    q = np.linspace(0, TAU, n)
    v = np.stack([r * np.cos(q), r * np.sin(q) * math.cos(tilt), r * np.sin(q) * math.sin(tilt)], 1)
    a, b = math.cos(turn), math.sin(turn)
    return np.stack([v[:, 0] * a - v[:, 2] * b, v[:, 1], v[:, 0] * b + v[:, 2] * a], 1) + np.asarray(centre)


# Each ring: place, position from the place, radius, thickness, tilt, turn, material.
RINGS = (
    ('plaza', (0, 0.25, 1.98), 0.6, 0.02, -0.4, 0.12, 'ring'),
    ('plaza', (0, 0.25, 1.92), 0.76, 0.011, -0.4, 0.12, 'ring_warm'),
    ('world', (0, 0.42, 1.0), 0.82, 0.018, -0.44, 0.2, 'ring'),
    ('fountain', (0, 0.3, 0.95), 0.2, 0.012, -0.3, 0, 'ring'),
    ('well', (0, 0.45, 0.44), 0.36, 0.014, 0, 0, 'ring'),
    ('lamp', (0, 0.42, 0.14), 0.52, 0.014, 0, 0, 'ring'),
)
DRONES = {
    'wide': (('tower', 'museum'), ('library', 'school'), ('post', 'plaza')),
    'tall': (('tower', 'museum'), ('lamp', 'school'), ('plaza', 'painting')),
}


def glass_house(m, centre, size, k):
    """A dome of glass over the garden."""
    a = math.radians(8)
    w, d, h = 1.12 * size, 0.86 * size, 1.32 * size

    def f(q, up):
        x, y = w * math.cos(up) * math.cos(q), d * math.cos(up) * math.sin(q)
        return centre + np.array([x * math.cos(a) - y * math.sin(a), x * math.sin(a) + y * math.cos(a), h * math.sin(up)])

    n, rows = 40, 12
    verts = [f(TAU * i / n, math.pi / 2 * j / rows) for j in range(rows + 1) for i in range(n)]
    faces = [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(rows) for i in range(n)]
    m.add(verts, faces, k['glass'], smooth=True)
    for i in range(6):
        m.tube([f(math.pi * i / 3 + 0.52, up) for up in np.linspace(0, math.pi / 2, 14)], 0.013, k['frame_light'], 6)
    m.tube([f(q, 0.55) for q in np.linspace(0, TAU, 50)], 0.011, k['frame_light'], 6)
    m.tube([f(q, 0.02) for q in np.linspace(0, TAU, 50)], 0.018, k['ring'], 6)


def drone(m, p, k):
    """A small post drone with four rotors and a parcel."""
    m.box(p, (0.3, 0.2, 0.11), k['frame_light'], 0.3)
    m.box(p + [0, 0, 0.025], (0.306, 0.206, 0.03), k['teal'], 0.3)
    m.box(p - [0, 0, 0.13], (0.18, 0.12, 0.1), k['postbox'], 0.3)
    for sx in (-1, 1):
        for sy in (-1, 1):
            q = p + [sx * 0.23, sy * 0.16, 0.11]
            m.tube([p + [0, 0, 0.05], q], 0.011, k['iron'], 5)
            m.tube(circle(q, 0.085), 0.012, k['ring'], 6)


def river_gate(m, p, k):
    """The river comes out of a gate of light."""
    m.tube(circle(p, 0.42, 0.98), 0.04, k['frame_light'], 10)
    m.tube(circle(p - [0, 0.03, -0.02], 0.36, 0.98), 0.025, k['ring'], 8)
    q = circle(p, 0.35, 0.98, n=40)[:-1]
    m.add(q, [tuple(range(len(q)))], k['beam_light'])


def extras(plan, shape, spot, k):
    """The parts that are not part of one roof. A part of a place has the number of the place, for its outline."""
    size = plan['size'] / 192
    stops = {name: np.array(spot(*at)) for name, at in plan['places'].items()}
    for number, name in enumerate(plan['places'], 1):
        m = Mesh(f'future-{name}', 9)
        for place, at, r, thick, tilt, turn, mat in RINGS:
            if place == name:
                m.tube(circle(stops[name] + np.array(at) * size, r * size, tilt, turn), thick, k[mat], 8)
        if name == 'garden':
            glass_house(m, stops[name] + np.array([0, 0.62, 0]) * size, size * 0.92, k)
        if m.faces:
            m.build(index=number)
    m = Mesh('future', 9)
    if shape == 'wide':
        x, y = plan['river'][0]
        river_gate(m, np.array(spot(x, y + 26)) + [0, 0, 0.3], k)
    for a, b in DRONES[shape]:
        drone(m, (stops[a] + stops[b]) / 2 + [0, 0.3, 0.75], k)
    m.build()
