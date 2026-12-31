"""The materials of the village: plaster, clay, stone, wood, plants, water."""

import future
from kit import Mat, lin

NIGHT = {'on': False, 'power': 1.0}


def leaf(name, dark, bright, through=0.35):
    m = Mat(name, rough=0.6, spec=0.25)
    c = m.ramp(m.seed(), [(0, dark), (1, bright)])
    m.colour(c)
    t = m.node('ShaderNodeBsdfTranslucent')
    m.link(c, t.inputs['Color'])
    x = m.node('ShaderNodeMixShader')
    x.inputs[0].default_value = through
    m.link(m.b.outputs[0], x.inputs[1])
    m.link(t.outputs[0], x.inputs[2])
    m.link(x.outputs[0], m.out.inputs[0])
    return m.m


def plaster(name, base, dirt='#B79F7C', rough=0.9):
    m = Mat(name, rough=rough, spec=0.2)
    p = m.coords()
    big = m.noise(2.2, 5, p)
    runs = m.noise(3.0, 5, p, stretch=(5, 5, 0.7))
    c = m.mix(m.step(big, 0.42, 0.72, 0, 0.30), base, dirt)
    c = m.mix(m.step(runs, 0.55, 0.78, 0, 0.32), c, dirt)
    # The foot of a wall is darker: rain and earth.
    z = m.node('ShaderNodeSeparateXYZ')
    m.link(p, z.inputs[0])
    foot = m.math('ADD', z.outputs['Z'], m.math('MULTIPLY', big, 0.12))
    c = m.mix(m.step(foot, 0.04, 0.24, 0.55, 0), c, '#8E7450')
    m.colour(c)
    m.bump(m.math('ADD', m.noise(26, 5, p), m.math('MULTIPLY', big, 2.0)), 0.012, 0.7)
    return m.m


def clay():
    m = Mat('tiles', rough=0.85, spec=0.2)
    c = m.ramp(m.seed(), [(0, '#85472F'), (0.3, '#A85C40'), (0.6, '#BE7450'), (0.85, '#CF9470'), (1, '#A58A70')])
    moss = m.step(m.noise(4.5, 5), 0.56, 0.74, 0, 0.55)
    c = m.mix(moss, c, '#7C7A4C')
    m.colour(m.mix(m.step(m.noise(30, 3), 0.4, 0.7, 0, 0.3), c, '#6E3A26'))
    m.bump(m.noise(50, 3), 0.004, 0.6)
    return m.m


def stone(name, a, b, mortar, size=(0.17, 0.075), rough=0.9):
    m = Mat(name, rough=rough, spec=0.2)
    uv = m.coords('UV')
    n = m.node('ShaderNodeTexBrick', offset=0.5)
    m.link(uv, n.inputs['Vector'])
    m.put(n.inputs['Color1'], a)
    m.put(n.inputs['Color2'], b)
    m.put(n.inputs['Mortar'], mortar)
    for k, v in (('Scale', 1), ('Mortar Size', 0.006), ('Mortar Smooth', 0.4), ('Brick Width', size[0]), ('Row Height', size[1])):
        n.inputs[k].default_value = v
    grain = m.noise(16, 6)
    c = m.mix(m.step(grain, 0.35, 0.75, 0, 0.4), n.outputs['Color'], mortar)
    m.colour(m.mix(m.step(m.noise(1.8, 4), 0.5, 0.75, 0, 0.35), c, '#77704F'))
    m.bump(m.math('SUBTRACT', m.math('MULTIPLY', grain, 0.5), n.outputs['Fac']), 0.012, 0.8)
    return m.m


def wood(name, a, b, boards=0.085, upright=True):
    m = Mat(name, rough=0.75, spec=0.25)
    uv = m.node('ShaderNodeSeparateXYZ')
    m.link(m.coords('UV'), uv.inputs[0])
    across, along = (uv.outputs[0], uv.outputs[1]) if upright else (uv.outputs[1], uv.outputs[0])
    k = m.math('DIVIDE', across, boards)
    v = m.node('ShaderNodeCombineXYZ')
    m.link(m.math('MULTIPLY', across, 60), v.inputs[0])
    m.link(m.math('MULTIPLY', along, 4), v.inputs[1])
    m.link(m.math('FLOOR', k), v.inputs[2])
    grain = m.noise(1.0, 5, v.outputs[0])
    one = m.node('ShaderNodeTexWhiteNoise', noise_dimensions='1D')
    m.link(m.math('FLOOR', k), one.inputs['W'])
    tone = m.math('ADD', m.math('MULTIPLY', grain, 0.7), m.math('MULTIPLY', one.outputs[0], 0.4))
    gap = m.math('PINGPONG', k, 0.5)
    c = m.mix(m.step(gap, 0.0, 0.07, 0.8, 0), m.ramp(tone, [(0.25, a), (0.8, b)]), '#2A1A10')
    m.colour(c)
    m.bump(m.math('ADD', m.math('MULTIPLY', grain, 0.3), m.step(gap, 0, 0.08)), 0.008, 0.7)
    return m.m


def plain(name, colour, rough=0.7, metal=0.0, spec=0.3, change=0.25):
    m = Mat(name, rough=rough, spec=spec)
    m.colour(m.mix(m.step(m.noise(9, 4), 0.35, 0.75, 0, change), colour, '#4A3828'))
    m.b.inputs['Metallic'].default_value = metal
    m.bump(m.noise(40, 3), 0.003, 0.4)
    return m.m


def lit(name, day, night, power, day_power=0.0):
    """Glass or a lamp: dark in the day, warm at night."""
    m = Mat(name, rough=0.12, spec=0.8)
    m.colour(day)
    m.glow(night, power * NIGHT['power'] if NIGHT['on'] else day_power)
    return m.m


def water():
    m = Mat('water', rough=0.06, spec=0.6)
    p = m.coords()
    c = m.mix(m.step(m.noise(1.3, 4, p), 0.35, 0.7), '#2C5F68', '#5F9A98')
    m.colour(c)
    m.bump(m.math('ADD', m.noise(9, 4, p, stretch=(1, 0.5, 1)), m.math('MULTIPLY', m.noise(28, 3, p), 0.4)), 0.03, 0.5)
    return m.m


def picture(name, path, rough=0.6, glow=0.0):
    m = Mat(name, rough=rough)
    n = m.image(path, m.coords('UV'))
    m.colour(n.outputs[0])
    if glow:
        m.glow(n.outputs[0], glow)
    return m.m


def ground(mask_path, size, corner):
    """Grass, dry earth, roads and stones. The mask holds: red road, green worn yard, blue wet bank."""
    m = Mat('ground', rough=0.95, spec=0.1)
    p = m.coords()
    mp = m.node('ShaderNodeMapping')
    mp.inputs['Scale'].default_value = (1 / size[0], 1 / size[1], 1)
    mp.inputs['Location'].default_value = (-corner[0] / size[0], -corner[1] / size[1], 0)
    m.link(p, mp.inputs[0])
    img = m.image(mask_path, mp.outputs[0])
    img.image.colorspace_settings.name = 'Non-Color'
    img.image.alpha_mode = 'CHANNEL_PACKED'
    s = m.node('ShaderNodeSeparateColor')
    m.link(img.outputs[0], s.inputs[0])
    road, yard, bank = s.outputs[0], s.outputs[1], s.outputs[2]
    big, mid, fine = m.noise(0.55, 5, p), m.noise(2.6, 6, p), m.noise(24, 5, p)
    c = m.ramp(big, [(0.3, '#6C7B3C'), (0.5, '#8A9250'), (0.68, '#B0A763')])
    c = m.mix(m.step(mid, 0.5, 0.72, 0, 0.65), c, '#B9A462')
    c = m.mix(m.step(fine, 0.45, 0.7, 0, 0.45), c, '#566A2C')
    # A soft edge that follows the noise, not a clean line.
    ragged = m.math('MULTIPLY', m.math('SUBTRACT', m.noise(7, 6, p), 0.5), 0.75)
    earth = m.ramp(m.math('ADD', m.math('MULTIPLY', mid, 0.6), m.math('MULTIPLY', fine, 0.4)), [(0.3, '#A98455'), (0.55, '#CDAA76'), (0.75, '#DFC596')])
    c = m.mix(m.step(m.math('ADD', yard, ragged), 0.35, 0.75, 0, 0.9), c, earth)
    c = m.mix(m.step(m.math('ADD', bank, ragged), 0.35, 0.7, 0, 0.95), c, '#B09A6C')
    # Round stones in the squares. Grass grows between them at the edge.
    cob = m.node('ShaderNodeTexVoronoi', feature='DISTANCE_TO_EDGE')
    cob.inputs['Scale'].default_value = 10.5
    m.link(p, cob.inputs['Vector'])
    cell = m.node('ShaderNodeTexVoronoi')
    cell.inputs['Scale'].default_value = 10.5
    m.link(p, cell.inputs['Vector'])
    joint = m.step(cob.outputs['Distance'], 0.02, 0.11)
    pave = m.step(m.math('ADD', img.outputs['Alpha'], ragged), 0.42, 0.62)
    tone = m.node('ShaderNodeSeparateColor')
    m.link(cell.outputs['Color'], tone.inputs[0])
    stones = m.mix(joint, '#7D6B4A', m.ramp(tone.outputs[0], [(0, '#B39A73'), (0.5, '#CDB68F'), (1, '#DCCBA9')]))
    way = m.step(m.math('ADD', road, ragged), 0.40, 0.60)
    # The two lines of the cart wheels.
    ruts = m.step(road, 0.74, 0.86)
    ruts = m.math('MULTIPLY', ruts, m.step(road, 0.86, 0.97, 1, 0))
    path = m.mix(m.math('MULTIPLY', ruts, 0.4), earth, '#94714A')
    c = m.mix(way, c, path)
    m.colour(m.mix(pave, c, stones))
    v = m.node('ShaderNodeTexVoronoi')
    v.inputs['Scale'].default_value = 17
    m.link(p, v.inputs['Vector'])
    pebbles = m.math('MULTIPLY', m.step(v.outputs['Distance'], 0.1, 0.4, 1, 0), way)
    m.bump(m.math('ADD', m.math('MULTIPLY', fine, 1.0), m.math('ADD', m.math('MULTIPLY', pebbles, 0.5), m.math('ADD', m.math('MULTIPLY', ruts, -0.7), m.math('MULTIPLY', m.math('MULTIPLY', pave, joint), 1.1)))), 0.025, 0.7)
    future.road_light(m, road, img.outputs['Alpha'])
    return m.m


def far(name, near, haze, amount):
    """A hill far away: the air takes its colour."""
    m = Mat(name, rough=1, spec=0)
    p = m.coords()
    c = m.mix(m.step(m.noise(1.3, 6, p), 0.4, 0.65), near, '#8E9450')
    c = m.mix(m.step(m.noise(7, 5, p), 0.52, 0.6, 0, 0.7), c, '#4E6238')
    m.colour(m.mix(amount, c, haze))
    return m.m


def make():
    P = plaster
    k = {
        'white': P('white', '#F6EBD6'),
        'cream': P('cream', '#F0DDB8'),
        'rose': P('rose', '#E3B795'),
        'yellow': P('yellow', '#E4AC35'),
        'indigo': P('indigo', '#40578F'),
        'terra': P('terra', '#B4573A'),
        'tiles': clay(),
        'stone': stone('stone', '#D9C29A', '#C2A878', '#8F7A56'),
        'pale': stone('pale', '#EADFC8', '#DCCDAE', '#B7A483', (0.3, 0.13)),
        'cobble': stone('cobble', '#CDB48A', '#B1976C', '#85704C', (0.085, 0.07)),
        'rubble': stone('rubble', '#B9A583', '#988362', '#6A5A41', (0.1, 0.06)),
        'slate': stone('slate', '#55617F', '#6F7C99', '#39425A', (0.09, 0.06), 0.6),
        'planks': wood('planks', '#7E5331', '#B8854F'),
        'beam': wood('beam', '#5D3C22', '#8A603A', boards=5),
        'deck': wood('deck', '#8B6540', '#C09A68', upright=False),
        'teal': wood('teal', '#0F5A60', '#1F7F83'),
        'green': wood('green', '#2F6A46', '#4A8A5E'),
        'blue': wood('blue', '#33477C', '#4E66A3'),
        'red': wood('red', '#6E2A26', '#934038'),
        'olive': wood('olive', '#5F6B35', '#7F8C4B', upright=False),
        'iron': plain('iron', '#23242B', 0.45, 0.7),
        'gold': plain('gold', '#D9A035', 0.3, 0.9, change=0.15),
        'brass': plain('brass', '#B98A3A', 0.35, 0.9),
        'pot': plain('pot', '#B7603C'),
        'cloth_red': plain('cloth_red', '#C23B3B', 0.95, change=0.1),
        'cloth_blue': plain('cloth_blue', '#3F5CA6', 0.95, change=0.1),
        'cloth_gold': plain('cloth_gold', '#E3B23C', 0.95, change=0.1),
        'cloth_white': plain('cloth_white', '#F4EBDC', 0.95, change=0.1),
        'cloth_green': plain('cloth_green', '#6F8C4C', 0.95, change=0.1),
        'skin': plain('skin', '#C98F6A', 0.7, change=0.05),
        'hair': plain('hair', '#33231B', 0.8, change=0.05),
        'paper': plain('paper', '#F5EBD2', 0.9, change=0.12),
        'board': plain('board', '#2F4A3C', 0.9),
        'frame_light': plain('frame_light', '#F3EAD6', 0.5, change=0.05),
        'postbox': plain('postbox', '#E8AE22', 0.35, change=0.1),
        'soil': plain('soil', '#6B4A2E', 1),
        'window': lit('window', '#4F8FA8', '#FFB347', 3, 0.25),
        'inside': lit('inside', '#8A5A30', '#FFB04A', 2.4, 0.25),
        'lamp': lit('lamp', '#FFE9BC', '#FFC466', 14, 0.9),
        'water': water(),
        'foam': plain('foam', '#F3FBFF', 0.3, change=0.0),
        'olive_leaf': leaf('olive_leaf', '#5F7A3F', '#B3C07A'),
        'oak_leaf': leaf('oak_leaf', '#4A6D35', '#93AE55'),
        'cypress_leaf': leaf('cypress_leaf', '#37573A', '#63844B', 0.2),
        'vine_leaf': leaf('vine_leaf', '#3F6A2C', '#8FB04C'),
        'grass': leaf('grass', '#5F7630', '#BDB766', 0.45),
        'wheat': leaf('wheat', '#B98C3C', '#EBCB79', 0.4),
        'lavender': leaf('lavender', '#6C5E9E', '#AEA0D2', 0.3),
        'f_red': leaf('f_red', '#B32134', '#EE4B57', 0.3),
        'f_pink': leaf('f_pink', '#C4457F', '#F59AC0', 0.3),
        'f_gold': leaf('f_gold', '#E09A1E', '#FFD863', 0.3),
        'f_white': leaf('f_white', '#E6DCCB', '#FFFDF6', 0.3),
        'f_violet': leaf('f_violet', '#5F4AA8', '#A78BE0', 0.3),
        'trunk': plain('trunk', '#6E5740', 1),
        'rock': plain('rock', '#A99B82', 1),
        'bronze': plain('bronze', '#6E5A3C', 0.45, 0.6),
    }
    k.update(future.materials(NIGHT['on']))
    return k
