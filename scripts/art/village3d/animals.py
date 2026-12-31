"""The animals and the sails of the mill: small pictures with a clear background, in the same light."""

import argparse
import math
import os
import sys

import bpy
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import Mat, Mesh, cloud_mesh, leaves_at, lin  # noqa: E402
import materials  # noqa: E402

args = argparse.ArgumentParser()
args.add_argument('--out', required=True)
args.add_argument('--samples', type=int, default=96)
A = args.parse_args()
PITCH = math.radians(41)
S, C = math.sin(PITCH), math.cos(PITCH)


def fur(name, base, dark, scale=30):
    m = Mat(name, rough=0.95, spec=0.1)
    m.colour(m.mix(m.step(m.noise(7, 5), 0.35, 0.7, 0, 0.55), base, dark))
    m.bump(m.noise(scale, 5, stretch=(1, 1, 2.5)), 0.02, 0.6)
    return m.m


def soft(parts, mat, name, voxel=0.018, rounds=6):
    """Joins balls and tubes to one smooth body."""
    m = Mesh(name)
    for kind, *a in parts:
        getattr(m, kind)(*a[:2], mat, *a[2:])
    ob = m.build()
    r = ob.modifiers.new('join', 'REMESH')
    r.mode, r.voxel_size, r.use_smooth_shade = 'VOXEL', voxel, True
    s = ob.modifiers.new('smooth', 'SMOOTH')
    s.factor, s.iterations = 0.5, rounds
    return ob


def donkey():
    grey, pale, dark = fur('grey', '#8E8480', '#6B625F'), fur('pale', '#D9CFC2', '#B9AD9E'), fur('dark', '#3B3230', '#2A2322')
    eye = materials.plain('eye', '#15110F', 0.15, change=0)
    legs = [('tube', [(x, y, 0.62), (x + 0.01, y, 0.35), (x, y, 0.06)], [0.105, 0.065, 0.05], 10) for x in (-0.42, 0.36) for y in (-0.14, 0.14)]
    soft([('ball', (-0.05, 0, 0.78), (0.58, 0.27, 0.29)), ('ball', (-0.42, 0, 0.8), (0.27, 0.26, 0.28)), ('ball', (0.36, 0, 0.8), (0.24, 0.24, 0.29)),
          ('tube', [(0.4, 0, 0.88), (0.62, -0.03, 1.12), (0.72, -0.05, 1.28)], [0.2, 0.15, 0.13], 12),
          ('ball', (0.8, -0.07, 1.27), (0.19, 0.13, 0.14), (0, 0.5, -0.2)), ('ball', (0.93, -0.1, 1.17), (0.13, 0.1, 0.1), (0, 0.6, -0.2)),
          ('tube', [(0.68, 0.04, 1.36), (0.63, 0.12, 1.55), (0.6, 0.15, 1.7)], [0.05, 0.065, 0.015], 8),
          ('tube', [(0.7, -0.13, 1.37), (0.68, -0.2, 1.56), (0.7, -0.24, 1.71)], [0.05, 0.065, 0.015], 8), *legs], grey, 'body')
    soft([('ball', (0.99, -0.12, 1.12), (0.095, 0.095, 0.085), (0, 0.6, -0.2))], pale, 'nose')
    soft([('ball', (-0.05, 0, 0.62), (0.45, 0.2, 0.16))], pale, 'belly')
    m = Mesh('bits')
    for x in (-0.42, 0.36):
        for y in (-0.14, 0.14):
            m.tube([(x, y, 0.0), (x, y, 0.09)], [0.07, 0.055], dark, 10)
    m.ball((0.86, -0.19, 1.31), (0.024, 0.02, 0.028), eye, seg=10)
    for y in (-0.16, -0.08):
        m.ball((1.075, y, 1.12), (0.012, 0.014, 0.018), dark, seg=8)
    m.tube([(-0.62, 0, 0.88), (-0.72, 0, 0.7), (-0.72, 0, 0.5)], [0.035, 0.028, 0.02], grey, 8)
    m.ball((-0.72, 0, 0.44), (0.045, 0.045, 0.1), dark, seg=10)
    red, gold, straw = materials.plain('red', '#B4383A', 0.95, change=0.15), materials.plain('gold', '#E0AE3E', 0.95), materials.wood('straw', '#A87B45', '#D9B077', 0.03, False)
    n = 14
    for w, mat, rr in ((0.27, red, 0.315), (0.045, gold, 0.325)):
        for cx in ((-0.05,) if mat is red else (-0.27, 0.17)):
            v = [(cx + sx * w, rr * 0.98 * math.sin(a), 0.78 + rr * 1.02 * math.cos(a)) for a in np.linspace(-1.75, 1.75, n) for sx in (-1, 1)]
            m.add(v, [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(n - 1)], mat, smooth=True)
    for y in (-0.42, 0.42):
        m.lathe((-0.05, y, 0.55), [(0.13, 0), (0.17, 0.24), (0.185, 0.25), (0.185, 0.28), (0.15, 0.28)], straw, 20)
    m.build(bevel=0)
    r = np.random.default_rng(3)
    p = np.stack([-0.05 + r.normal(0, 0.06, 260), -0.42 + r.normal(0, 0.06, 260), 0.86 + r.normal(0, 0.03, 260)], 1)
    cloud_mesh('greens', leaves_at(r, p, 0.045), 4, materials.leaf('g', '#4B7A33', '#9BBB55'), r.random(260))
    ps = [(0.42 + 0.3 * t + r.normal(0, 0.01), 0.0 + r.normal(0, 0.02), 1.05 + 0.38 * t) for t in r.random(500)]
    cloud_mesh('mane', leaves_at(r, np.array(ps), 0.05), 4, dark, r.random(500))
    return 1.0, 200, 180, 2.4


def sheep():
    r = np.random.default_rng(5)
    wool, dark = fur('wool', '#F1E8D6', '#D2C3A6', 20), fur('face', '#4A403C', '#352D2A')
    eye = materials.plain('eye', '#F0E6D0', 0.3, change=0)
    parts = [('ball', (0, 0, 0.62), (0.48, 0.32, 0.3))]
    d = r.normal(size=(190, 3))
    d /= np.linalg.norm(d, axis=1, keepdims=True)
    for q in d:
        parts.append(('ball', (q[0] * 0.5, q[1] * 0.34, 0.63 + q[2] * 0.31), (r.uniform(0.06, 0.095),) * 3, (0, 0, 0), 10))
    for q in d[:22]:
        parts.append(('ball', (0.5 + q[0] * 0.07, -0.1 + q[1] * 0.08, 0.98 + q[2] * 0.05), (0.055,) * 3, (0, 0, 0), 10))
    soft(parts, wool, 'wool', 0.016, 2)
    soft([('ball', (0.55, -0.12, 0.86), (0.13, 0.11, 0.15), (0, 0.45, -0.2)), ('ball', (0.62, -0.15, 0.77), (0.09, 0.08, 0.09)),
          ('ball', (0.47, 0.03, 0.9), (0.05, 0.11, 0.035), (0.5, 0, 0.3)), ('ball', (0.45, -0.25, 0.88), (0.05, 0.11, 0.035), (-0.5, 0, -0.3)),
          *[('tube', [(x, y, 0.45), (x, y, 0.0)], [0.05, 0.036], 10) for x in (-0.28, 0.28) for y in (-0.14, 0.14)]], dark, 'face', 0.013)
    m = Mesh('eyes')
    for x, y in ((0.6, -0.22), (0.66, -0.07)):
        m.ball((x, y, 0.89), (0.02, 0.02, 0.022), eye, seg=10)
        m.ball((x + 0.012, y - 0.012, 0.89), (0.011, 0.012, 0.014), materials.plain('pupil', '#0E0B0A', 0.2, change=0), seg=8)
    m.build()
    return 1.0, 170, 140, 1.9


def cat():
    fur_o = Mat('ginger', rough=0.95, spec=0.1)
    w = fur_o.node('ShaderNodeTexWave', wave_type='BANDS', bands_direction='Z')
    w.inputs['Scale'].default_value, w.inputs['Distortion'].default_value = 5.0, 3.0
    fur_o.link(fur_o.coords(), w.inputs[0])
    fur_o.colour(fur_o.mix(fur_o.step(w.outputs['Fac'], 0.45, 0.75, 0, 0.75), '#DB9250', '#A5571F'))
    fur_o.bump(fur_o.noise(50, 4), 0.01, 0.5)
    fur_o = fur_o.m
    white = fur('white', '#F5EDDF', '#DCCFB8')
    soft([('ball', (0, 0.05, 0.3), (0.24, 0.25, 0.3)), ('ball', (0, -0.02, 0.5), (0.17, 0.17, 0.22)), ('ball', (0, -0.08, 0.8), (0.2, 0.18, 0.17)),
          ('tube', [(-0.12, -0.06, 0.88), (-0.15, -0.06, 1.05)], [0.075, 0.008], 8), ('tube', [(0.12, -0.06, 0.88), (0.15, -0.06, 1.05)], [0.075, 0.008], 8),
          ('ball', (-0.17, -0.02, 0.15), (0.11, 0.17, 0.15)), ('ball', (0.17, -0.02, 0.15), (0.11, 0.17, 0.15)),
          ('tube', [(-0.08, -0.12, 0.45), (-0.08, -0.17, 0.06)], [0.07, 0.05], 10), ('tube', [(0.08, -0.12, 0.45), (0.08, -0.17, 0.06)], [0.07, 0.05], 10),
          ('tube', [(0.1, 0.25, 0.1), (0.32, 0.2, 0.06), (0.4, 0.02, 0.07), (0.33, -0.12, 0.08)], [0.055, 0.05, 0.05, 0.035], 10)], fur_o, 'body', 0.012, 5)
    soft([('ball', (0, -0.21, 0.76), (0.09, 0.06, 0.06)), ('ball', (0, -0.15, 0.5), (0.1, 0.07, 0.15)), ('ball', (-0.08, -0.2, 0.04), (0.055, 0.07, 0.04)), ('ball', (0.08, -0.2, 0.04), (0.055, 0.07, 0.04))], white, 'white', 0.012, 4)
    m = Mesh('eyes')
    for x in (-0.08, 0.08):
        m.ball((x, -0.245, 0.84), (0.034, 0.02, 0.036), materials.plain('iris', '#8FA23C', 0.15, change=0), seg=12)
        m.ball((x, -0.262, 0.842), (0.013, 0.01, 0.028), materials.plain('pupil', '#0E0B0A', 0.15, change=0), seg=10)
    m.ball((0, -0.27, 0.785), (0.018, 0.012, 0.012), materials.plain('nose', '#C4625A', 0.4, change=0), seg=8)
    for sx in (-1, 1):
        for i in range(3):
            m.tube([(sx * 0.06, -0.26, 0.765 - i * 0.012), (sx * 0.24, -0.27, 0.79 - i * 0.03)], 0.0035, white, 4)
    m.build()
    return 1.0, 130, 140, 1.5


def sails():
    m = Mesh('sails')
    beam = materials.wood('beam', '#5D3C22', '#8A603A', boards=5)
    cloth = materials.plain('cloth', '#F4EAD6', 0.95, change=0.15)
    for i in range(4):
        a = math.pi / 2 * i
        c, s = math.cos(a), math.sin(a)
        f = lambda u, v, y: (u * c - v * s, y, u * s + v * c)  # noqa: E731
        m.tube([f(0, 0, 0), f(1.0, 0, 0)], [0.03, 0.02], beam, 6)
        for k in range(8):
            u = 0.22 + k * 0.108
            m.tube([f(u, 0, -0.01), f(u, 0.25, -0.01)], 0.009, beam, 5)
        for v in (0.12, 0.25):
            m.tube([f(0.22, v, -0.01), f(0.98, v, -0.01)], 0.009, beam, 5)
        q = [f(0.24, 0.015, 0.01), f(0.97, 0.015, 0.01), f(0.97, 0.24, 0.01), f(0.24, 0.24, 0.01)]
        m.add(q, [(0, 1, 2, 3)], cloth)
    m.tube([(0, 0.02, 0), (0, -0.08, 0)], 0.065, beam, 14)
    m.build()
    return 0.0, 240, 240, 2.1


for name, make in (('donkey', donkey), ('sheep', sheep), ('cat', cat), ('sails', sails)):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    ground, w, h, wide = make()
    if ground:
        bpy.ops.mesh.primitive_plane_add(size=20)
        bpy.context.object.is_shadow_catcher = True
        turn = {'donkey': -0.35, 'sheep': -0.45, 'cat': 0.3}[name]
        for ob in list(sc.objects):
            if not ob.is_shadow_catcher:
                ob.rotation_euler = (0, 0, turn)
    world = bpy.data.worlds.new('sky')
    sc.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes['Background']
    bg.inputs[0].default_value, bg.inputs[1].default_value = lin('#B4CCF0'), 1.05
    sun = bpy.data.lights.new('sun', 'SUN')
    sun.color, sun.energy, sun.angle = lin('#FFE9C4')[:3], 4.1, math.radians(1.4)
    ob = bpy.data.objects.new('sun', sun)
    ob.rotation_euler = (math.radians(47), 0, math.radians(-52))
    sc.collection.objects.link(ob)
    cam = bpy.data.cameras.new('cam')
    co = bpy.data.objects.new('cam', cam)
    sc.collection.objects.link(co)
    sc.camera = co
    cam.type, cam.sensor_fit, cam.ortho_scale, cam.clip_end = 'ORTHO', 'HORIZONTAL', wide, 60
    if ground:
        # The feet are near the lower edge of the picture.
        up = wide * h / w * 0.36
        co.location = np.array([0, -C, S]) * 20 + np.array([0, S, C]) * up
        co.rotation_euler = (math.pi / 2 - PITCH, 0, 0)
    else:
        co.location, co.rotation_euler = (0, -20, 0), (math.pi / 2, 0, 0)
    rd = sc.render
    rd.engine, rd.film_transparent = 'CYCLES', True
    rd.resolution_x, rd.resolution_y = w * 2, h * 2
    rd.image_settings.file_format, rd.image_settings.color_mode = 'PNG', 'RGBA'
    sc.cycles.samples, sc.cycles.use_denoising = A.samples, True
    sc.view_settings.view_transform, sc.view_settings.exposure = 'Khronos PBR Neutral', 0.18
    rd.filepath = os.path.join(os.path.abspath(A.out), f'{name}.png')
    bpy.ops.render.render(write_still=True)
