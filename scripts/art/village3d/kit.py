"""Small tools to make meshes and materials for the village model. Nothing here knows the village."""

import math

import bpy
import numpy as np


def lin(hex_colour):
    """A colour like '#E9B73E' as the linear values that Blender uses."""
    h = hex_colour.lstrip('#')
    c = np.array([int(h[i : i + 2], 16) / 255 for i in (0, 2, 4)])
    return tuple(np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)) + (1.0,)


# ---- Meshes ------------------------------------------------------------------------


class Mesh:
    """Collects faces in lists, then makes one object. `seed` is one random value for each face."""

    def __init__(self, name, seed=0):
        self.name = name
        self.verts, self.faces, self.mats, self.uvs, self.seeds, self.smooth = [], [], [], [], [], []
        self.slots = []
        self.count = 0
        self.r = np.random.default_rng(seed)
        self.turn, self.move = 0.0, (0.0, 0.0, 0.0)

    def slot(self, mat):
        if mat not in self.slots:
            self.slots.append(mat)
        return self.slots.index(mat)

    def add(self, verts, faces, mat, uvs=None, smooth=False, seed=None):
        verts = np.asarray(verts, dtype=float)
        slot = self.slot(mat)
        value = self.r.random() if seed is None else seed
        for i, face in enumerate(faces):
            self.faces.append([v + self.count for v in face])
            self.mats.append(slot)
            self.smooth.append(smooth)
            self.seeds.append(value)
            if uvs is None:
                p = verts[list(face)]
                n = np.cross(p[1] - p[0], p[2] - p[0])
                k = int(np.argmax(np.abs(n)))
                a, b = [(1, 2), (0, 2), (0, 1)][k]
                self.uvs.extend([(q[a], q[b]) for q in p])
            else:
                self.uvs.extend(uvs[i])
        self.verts.append(verts)
        self.count += len(verts)

    # -- Shapes. All sizes are full sizes. `at` is the middle of the bottom.
    def box(self, at, size, mat, turn=0, seed=None, taper=1.0):
        (x, y, z), (w, d, h) = at, size
        w, d = w / 2, d / 2
        v = [(-w, -d, 0), (w, -d, 0), (w, d, 0), (-w, d, 0)]
        v += [(a * taper, b * taper, h) for a, b, _ in v]
        c, s = math.cos(turn), math.sin(turn)
        v = [(x + a * c - b * s, y + a * s + b * c, z + e) for a, b, e in v]
        f = [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7), (3, 2, 1, 0)]
        self.add(v, f, mat, seed=seed)

    def tube(self, points, radius, mat, sides=8, seed=None, cap=True):
        """A round bar along points. `radius` is one number or one for each point."""
        p = np.asarray(points, dtype=float)
        rad = np.broadcast_to(np.asarray(radius, dtype=float), (len(p),))
        rings, faces = [], []
        for i in range(len(p)):
            t = p[min(i + 1, len(p) - 1)] - p[max(i - 1, 0)]
            t = t / (np.linalg.norm(t) or 1)
            up = np.array([0, 0, 1.0]) if abs(t[2]) < 0.9 else np.array([1.0, 0, 0])
            a = np.cross(up, t)
            a /= np.linalg.norm(a)
            b = np.cross(t, a)
            for k in range(sides):
                q = 2 * math.pi * k / sides
                rings.append(p[i] + rad[i] * (math.cos(q) * a + math.sin(q) * b))
        for i in range(len(p) - 1):
            for k in range(sides):
                m = (k + 1) % sides
                faces.append((i * sides + k, i * sides + m, (i + 1) * sides + m, (i + 1) * sides + k))
        if cap:
            faces.append(tuple(range(sides))[::-1])
            faces.append(tuple((len(p) - 1) * sides + k for k in range(sides)))
        self.add(rings, faces, mat, smooth=sides > 6, seed=seed)

    def lathe(self, at, profile, mat, sides=32, smooth=True, seed=None, squash=1.0):
        """A round shape from (radius, height) pairs."""
        x, y, z = at
        v, f, uv = [], [], []
        for rr, h in profile:
            for k in range(sides):
                q = 2 * math.pi * k / sides
                v.append((x + rr * math.cos(q), y + rr * math.sin(q) * squash, z + h))
        for i in range(len(profile) - 1):
            r0 = max(profile[i][0], profile[i + 1][0])
            for k in range(sides):
                m = (k + 1) % sides
                f.append((i * sides + k, i * sides + m, (i + 1) * sides + m, (i + 1) * sides + k))
                u0, u1 = 2 * math.pi * k / sides * r0, 2 * math.pi * (k + 1) / sides * r0
                uv.append([(u0, profile[i][1]), (u1, profile[i][1]), (u1, profile[i + 1][1]), (u0, profile[i + 1][1])])
        n = len(profile) - 1
        f.append(tuple(n * sides + k for k in range(sides)))
        uv.append([(v[j][0], v[j][1]) for j in f[-1]])
        self.add(v, f, mat, uvs=uv, smooth=smooth, seed=seed)

    def ball(self, at, size, mat, turn=(0, 0, 0), seg=16, seed=None):
        import mathutils

        m = mathutils.Euler(turn).to_matrix()
        v, f = [], []
        rows = seg // 2
        for i in range(rows + 1):
            a = math.pi * i / rows
            for k in range(seg):
                q = 2 * math.pi * k / seg
                p = m @ mathutils.Vector(
                    (size[0] * math.sin(a) * math.cos(q), size[1] * math.sin(a) * math.sin(q), size[2] * math.cos(a))
                )
                v.append((at[0] + p.x, at[1] + p.y, at[2] + p.z))
        for i in range(rows):
            for k in range(seg):
                n = (k + 1) % seg
                f.append((i * seg + k, (i + 1) * seg + k, (i + 1) * seg + n, i * seg + n))
        self.add(v, f, mat, smooth=True, seed=seed)

    def slab(self, outline, y0, y1, mat, seed=None):
        """A flat shape in the front (x, z) with a thickness from y0 to y1."""
        n = len(outline)
        v = [(x, y0, z) for x, z in outline] + [(x, y1, z) for x, z in outline]
        f = [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))]
        f += [((i + 1) % n, i, n + i, n + (i + 1) % n) for i in range(n)]
        self.add(v, f, mat, seed=seed)

    def build(self, at=(0, 0, 0), turn=0.0, bevel=0.0, index=0):
        me = bpy.data.meshes.new(self.name)
        verts = np.concatenate(self.verts)
        me.from_pydata(verts.tolist(), [], self.faces)
        for m in self.slots:
            me.materials.append(m)
        me.polygons.foreach_set('material_index', self.mats)
        me.polygons.foreach_set('use_smooth', self.smooth)
        me.uv_layers.new(name='UVMap').data.foreach_set('uv', np.asarray(self.uvs, dtype=float).ravel())
        me.attributes.new('seed', 'FLOAT', 'FACE').data.foreach_set('value', self.seeds)
        me.update()
        ob = bpy.data.objects.new(self.name, me)
        ob.location, ob.rotation_euler = at, (0, 0, turn)
        ob.pass_index = index
        bpy.context.collection.objects.link(ob)
        if bevel:
            b = ob.modifiers.new('bevel', 'BEVEL')
            b.width, b.segments, b.limit_method, b.angle_limit = bevel, 2, 'ANGLE', math.radians(50)
        return ob


def cloud_mesh(name, verts, size, mat, seeds, at=(0, 0, 0), index=0, smooth=False):
    """Many separate faces of the same number of corners: leaves, grass, petals."""
    n = len(verts) // size
    me = bpy.data.meshes.new(name)
    me.vertices.add(len(verts))
    me.vertices.foreach_set('co', np.asarray(verts, dtype=np.float32).ravel())
    me.loops.add(n * size)
    me.loops.foreach_set('vertex_index', np.arange(n * size, dtype=np.int32))
    me.polygons.add(n)
    me.polygons.foreach_set('loop_start', np.arange(0, n * size, size, dtype=np.int32))
    me.materials.append(mat)
    me.attributes.new('seed', 'FLOAT', 'FACE').data.foreach_set('value', np.asarray(seeds, dtype=np.float32))
    me.update(calc_edges=True)
    ob = bpy.data.objects.new(name, me)
    ob.location = at
    ob.pass_index = index
    bpy.context.collection.objects.link(ob)
    return ob


def leaves_at(r, centres, size, flat=0.0):
    """One small four-sided leaf at each point, turned at random."""
    n = len(centres)
    a = r.normal(size=(n, 3))
    a[:, 2] *= 1 - flat
    a /= np.linalg.norm(a, axis=1, keepdims=True)
    b = r.normal(size=(n, 3))
    b -= (b * a).sum(1, keepdims=True) * a
    b /= np.linalg.norm(b, axis=1, keepdims=True)
    s = size * r.uniform(0.7, 1.3, size=(n, 1))
    q = np.stack([centres - a * s, centres - b * s * 0.45, centres + a * s, centres + b * s * 0.45], 1)
    return q.reshape(-1, 3)


# ---- Materials -----------------------------------------------------------------------


class Mat:
    """A material with a few nodes. The methods give back sockets, so they go together."""

    def __init__(self, name, rough=0.85, spec=0.3):
        self.m = bpy.data.materials.new(name)
        self.m.use_nodes = True
        self.t = self.m.node_tree
        self.out = next(n for n in self.t.nodes if n.type == 'OUTPUT_MATERIAL')
        self.b = next(n for n in self.t.nodes if n.type == 'BSDF_PRINCIPLED')
        self.b.inputs['Roughness'].default_value = rough
        self.b.inputs['Specular IOR Level'].default_value = spec

    def node(self, kind, **props):
        n = self.t.nodes.new(kind)
        for k, v in props.items():
            setattr(n, k, v)
        return n

    def link(self, a, b):
        self.t.links.new(a, b)

    def put(self, socket, value):
        if hasattr(value, 'is_output'):
            self.link(value, socket)
        elif isinstance(value, str):
            socket.default_value = lin(value)
        else:
            socket.default_value = value

    def coords(self, kind='Object'):
        return self.node('ShaderNodeTexCoord').outputs[kind]

    def seed(self):
        return self.node('ShaderNodeAttribute', attribute_name='seed').outputs['Fac']

    def noise(self, scale, detail=4, at=None, rough=0.55, stretch=None):
        n = self.node('ShaderNodeTexNoise')
        n.inputs['Scale'].default_value = scale
        n.inputs['Detail'].default_value = detail
        n.inputs['Roughness'].default_value = rough
        at = at or self.coords()
        if stretch:
            m = self.node('ShaderNodeMapping')
            m.inputs['Scale'].default_value = stretch
            self.link(at, m.inputs['Vector'])
            at = m.outputs['Vector']
        self.link(at, n.inputs['Vector'])
        return n.outputs['Fac']

    def math(self, op, a, b=0.0, c=None):
        n = self.node('ShaderNodeMath', operation=op)
        self.put(n.inputs[0], a)
        self.put(n.inputs[1], b)
        if c is not None:
            self.put(n.inputs[2], c)
        return n.outputs[0]

    def step(self, value, lo, hi, a=0.0, b=1.0):
        n = self.node('ShaderNodeMapRange', interpolation_type='SMOOTHSTEP')
        for k, v in enumerate((value, lo, hi, a, b)):
            self.put(n.inputs[k], v)
        return n.outputs[0]

    def mix(self, fac, a, b, mode='MIX'):
        n = self.node('ShaderNodeMix', data_type='RGBA', blend_type=mode)
        self.put(n.inputs[0], fac)
        self.put(n.inputs[6], a)
        self.put(n.inputs[7], b)
        return n.outputs[2]

    def ramp(self, value, stops):
        n = self.node('ShaderNodeValToRGB')
        e = n.color_ramp.elements
        while len(e) < len(stops):
            e.new(0.5)
        for el, (p, c) in zip(e, stops):
            el.position, el.color = p, lin(c)
        self.put(n.inputs[0], value)
        return n.outputs[0]

    def colour(self, value):
        self.put(self.b.inputs['Base Color'], value)
        return self

    def bump(self, height, distance=0.01, strength=0.6):
        n = self.node('ShaderNodeBump')
        n.inputs['Strength'].default_value = strength
        n.inputs['Distance'].default_value = distance
        self.link(height, n.inputs['Height'])
        self.link(n.outputs[0], self.b.inputs['Normal'])
        return self

    def glow(self, colour, strength):
        self.put(self.b.inputs['Emission Color'], colour)
        self.put(self.b.inputs['Emission Strength'], strength)
        return self

    def image(self, path, at=None):
        n = self.node('ShaderNodeTexImage', extension='EXTEND')
        n.image = bpy.data.images.load(path)
        if at:
            self.link(at, n.inputs['Vector'])
        return n
