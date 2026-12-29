"""The five photographs on the desktop, made in Blender without its window.
   pip install bpy    then    python tools/pictures/render.py out 160 [pond,mug,...]"""
import bpy, math, random, sys, os
from mathutils import Vector
OUT, SAMPLES = sys.argv[1], int(sys.argv[2]); os.makedirs(OUT, exist_ok=True)
D = math.radians
def hexc(h):
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple((x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4) for x in c) + (1,)
def reset():
    global S, C, MATS; bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; C = S.collection; MATS = {}; random.seed(11)
def mat(c, rough=.4, metal=0, sss=0, coat=0, emit=0, trans=0, bump=None):
    k = (c, rough, metal, sss, coat, emit, trans, bump)
    if k in MATS: return MATS[k]
    m = bpy.data.materials.new('m'); m.use_nodes = True; n, l = m.node_tree.nodes, m.node_tree.links; p = n['Principled BSDF']; i = p.inputs
    i['Base Color'].default_value = hexc(c); i['Roughness'].default_value = rough; i['Metallic'].default_value = metal
    if sss: i['Subsurface Weight'].default_value = sss; i['Subsurface Radius'].default_value = (.3, .16, .05); i['Subsurface Scale'].default_value = .18
    if coat: i['Coat Weight'].default_value = coat; i['Coat Roughness'].default_value = .08
    if emit: i['Emission Color'].default_value = hexc(c); i['Emission Strength'].default_value = emit
    if trans: i['Transmission Weight'].default_value = trans; i['IOR'].default_value = 1.33
    if bump:
        t = n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = bump[0]; t.inputs['Detail'].default_value = bump[2] if len(bump) > 2 else 3; b = n.new('ShaderNodeBump'); b.inputs['Strength'].default_value = bump[1]; b.inputs['Distance'].default_value = .1
        g = n.new('ShaderNodeNewGeometry'); mp = n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1, 2.2, 1); l.new(g.outputs['Position'], mp.inputs[0]); l.new(mp.outputs[0], t.inputs['Vector']); l.new(t.outputs[0], b.inputs['Height']); l.new(b.outputs[0], i['Normal'])
    MATS[k] = m; return m
def put(o, m=None, loc=(0, 0, 0), rot=(0, 0, 0), scale=1, parent=None, smooth=True):
    if o.name not in C.objects: C.objects.link(o)
    if m: o.data.materials.clear(); o.data.materials.append(m)
    o.location = loc; o.rotation_euler = [D(r) for r in rot]; o.scale = (scale,) * 3 if isinstance(scale, (int, float)) else scale
    if parent: o.parent = parent
    if smooth and o.type == 'MESH': o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons))
    return o
def grab(op, **k): op(**k); o = bpy.context.object; [c.objects.unlink(o) for c in list(o.users_collection)]; C.objects.link(o); return o
def ball(m, loc, scale, rot=(0, 0, 0), parent=None): return put(grab(bpy.ops.mesh.primitive_uv_sphere_add, segments=48, ring_count=24), m, loc, rot, scale, parent)
def box(m, loc, size, rot=(0, 0, 0), r=.05, parent=None):
    o = put(grab(bpy.ops.mesh.primitive_cube_add, size=1), m, loc, rot, 1, parent, False); o.data.transform(__import__('mathutils').Matrix.Diagonal((*size, 1)))
    if r: b = o.modifiers.new('b', 'BEVEL'); b.width = r; b.segments = 4; o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons))
    return o
def cyl(m, loc, r, h, rot=(0, 0, 0), bev=.03, parent=None):
    o = put(grab(bpy.ops.mesh.primitive_cylinder_add, vertices=72, radius=r, depth=h), m, loc, rot, 1, parent)
    b = o.modifiers.new('b', 'BEVEL'); b.width = bev; b.segments = 3; b.limit_method = 'ANGLE'; return o
def empty(loc=(0, 0, 0), rot=(0, 0, 0), s=1): e = bpy.data.objects.new('e', None); C.objects.link(e); e.location = loc; e.rotation_euler = [D(r) for r in rot]; e.scale = (s,) * 3; return e
BODY = None
def shell():
    """Balls melted together into one rubber skin."""
    global BODY
    parts = [((0, 0, .62), (1.12, .86, .64), 0), ((-.55, 0, .82), (.62, .6, .5), 0), ((-1.02, 0, 1.12), (.34, .3, .2), 38), ((.45, 0, 1.0), (.55, .55, .55), 0), ((.62, 0, 1.72), (.62, .6, .6), 0), ((.56, 0, 2.28), (.12, .1, .16), -24), ((-.12, .72, .82), (.6, .2, .34), 0), ((-.12, -.72, .82), (.6, .2, .34), 0), ((-.62, .74, .98), (.24, .13, .15), 25), ((-.62, -.74, .98), (.24, .13, .15), 25)]
    obs = [ball(None, l, s, (0, r, 0)) for l, s, r in parts]
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in obs]; bpy.context.view_layer.objects.active = obs[0]; bpy.ops.object.join(); o = bpy.context.object
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    r = o.modifiers.new('r', 'REMESH'); r.mode = 'VOXEL'; r.voxel_size = .035; s = o.modifiers.new('s', 'SMOOTH'); s.factor = .8; s.iterations = 14
    bpy.ops.object.convert(target='MESH'); o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons)); BODY = o.data; BODY.materials.clear(); bpy.data.objects.remove(o)
def duck(loc, turn=0, s=1, color='#FFC814', beak='#FF6F1A', tilt=0, look=0):
    g = empty(loc, (tilt, 0, turn), s); y = mat(color, .28, sss=.35, coat=.5); o = bpy.data.objects.new('duck', BODY.copy()); put(o, y, parent=g)
    bk = mat(beak, .3, sss=.2, coat=.4); ball(bk, (1.24, 0, 1.66), (.3, .34, .085), (0, -10, 0), g); ball(bk, (1.2, 0, 1.55), (.24, .28, .07), (0, 12, 0), g); ball(bk, (1.12, 0, 1.63), (.2, .27, .15), parent=g)
    for q in (-1, 1): ball(mat('#ffffff', .15, coat=1), (1.03, .33 * q, 1.93), (.12, .14, .17), (0, 0, 28 * q), g); ball(mat('#15161c', .08, coat=1), (1.115, .35 * q, 1.93), (.07, .09, .115), (0, 0, 28 * q), g); ball(mat('#ffffff', .1, emit=2), (1.175, .33 * q, 1.99), .024, parent=g)
    return g
def sun(rot, power, color='#fff1d8', angle=3): l = bpy.data.lights.new('s', 'SUN'); l.energy = power; l.color = hexc(color)[:3]; l.angle = D(angle); o = bpy.data.objects.new('s', l); C.objects.link(o); o.rotation_euler = [D(r) for r in rot]
def lamp(loc, to, power, size, color='#ffffff'): l = bpy.data.lights.new('a', 'AREA'); l.energy = power; l.size = size; l.color = hexc(color)[:3]; o = bpy.data.objects.new('a', l); C.objects.link(o); o.location = loc; o.rotation_euler = (Vector(to) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
def sky(top, low, k=1):
    w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; n, l = w.node_tree.nodes, w.node_tree.links; t = n.new('ShaderNodeTexCoord'); x = n.new('ShaderNodeSeparateXYZ'); r = n.new('ShaderNodeValToRGB')
    r.color_ramp.elements[0].color = hexc(low); r.color_ramp.elements[0].position = .5; r.color_ramp.elements[1].color = hexc(top); r.color_ramp.elements[1].position = .72
    m = n.new('ShaderNodeMapRange'); m.inputs['From Min'].default_value = -1; l.new(t.outputs['Generated'], x.inputs[0]); l.new(x.outputs['Z'], m.inputs[0]); l.new(m.outputs[0], r.inputs[0]); l.new(r.outputs[0], n['Background'].inputs[0]); n['Background'].inputs[1].default_value = k
def cam(loc, to, lens=50, focus=None, f=2.8): c = bpy.data.cameras.new('c'); c.lens = lens; o = bpy.data.objects.new('c', c); C.objects.link(o); o.location = loc; o.rotation_euler = (Vector(to) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); S.camera = o; c.dof.use_dof = bool(focus); c.dof.focus_distance = (Vector(focus) - Vector(loc)).length if focus else 1; c.dof.aperture_fstop = f
def shoot(name, w, h, exp=0):
    S.render.engine = 'CYCLES'; c = S.cycles; c.samples = SAMPLES; c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.max_bounces = 8; S.render.resolution_x, S.render.resolution_y = w, h; S.render.filepath = f'{OUT}/{name}.png'; S.view_settings.view_transform = 'AgX'; S.view_settings.look = 'AgX - Medium High Contrast'; S.view_settings.exposure = exp; bpy.ops.render.render(write_still=True); print('OK', name, flush=True)

def pond():
    "A calm pond in the morning, with a lot of ducks thinking."
    sky('#3FA6C4', '#FFE9C9', 1.05); sun((48, 0, 40), 3.6, '#ffe0b0', 4)
    put(grab(bpy.ops.mesh.primitive_plane_add, size=400), mat('#0E6E74', .04, coat=1, bump=(.42, .32, 4)))
    pad = mat('#5FA64A', .45, coat=.3); 
    for _ in range(60):
        x, y = random.uniform(-26, 26), random.uniform(3, 60); r = random.uniform(.5, 1.25)
        if abs(x) < 3 and y < 9: continue
        cyl(pad, (x, y, .03), r, .035, bev=.01)
        if random.random() < .35:
            for k in range(9): a = k * .698; ball(mat('#FFD7E4', .4, sss=.3), (x + math.cos(a) * .17, y + math.sin(a) * .17, .22), (.2, .075, .05), (0, -48, math.degrees(a)))
            ball(mat('#FFC814', .4), (x, y, .24), .09)
    spots = [(-7.5, 6, 20), (8.2, 7.5, 160), (3.6, 13, 205), (-3.2, 15, -30), (12, 18, 190), (-13, 17, 10), (0, 25, 250), (-8, 31, 40), (9, 32, 200), (18, 34, 160), (-20, 36, 0)]
    for x, y, t in spots: duck((x, y, -.32), t, random.uniform(.92, 1.08), tilt=random.uniform(-4, 4))
    cam((0, -9, 3.1), (0, 14, .9), 38, (3.6, 13, 1), 1.6); shoot('pond', 2000, 1120, .1)
def mug():
    "Coffee number seven."
    sky('#CFE2E0', '#F3EEE4', .8); lamp((-5, -3, 7), (0, 0, 1), 620, 3, '#fff0dc'); lamp((6, 2, 4), (0, 0, 1), 160, 4, '#bfe9e4')
    put(grab(bpy.ops.mesh.primitive_plane_add, size=60), mat('#2F8F86', .5))
    def cup(x, y, c, full=True, t=0):
        g = empty((x, y, 0), (0, 0, t)); m = mat(c, .22, coat=.7); o = put(grab(bpy.ops.mesh.primitive_cylinder_add, vertices=96, radius=1.0, depth=2.0, end_fill_type='NOTHING'), m, (0, 0, 1.0), parent=g); s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = .12; b = o.modifiers.new('b', 'BEVEL'); b.width = .05; b.segments = 4
        cyl(m, (0, 0, .06), .98, .12, parent=g); put(grab(bpy.ops.mesh.primitive_torus_add, major_radius=.52, minor_radius=.12, major_segments=64), m, (1.22, 0, 1.0), (90, 0, 0), 1, g)
        cyl(mat('#2A1006', .35, coat=.25), (0, 0, 1.62 if full else .5), .9, .02, bev=.001, parent=g)
    cup(0, 0, '#FFFFFF', t=-35)
    for x, y, c, t in [(-3.3, 2.6, '#FF7A4D', 200), (3.4, 2.9, '#9ED8CF', 20), (-.4, 4.8, '#FFD21F', 80), (-6.4, 5.4, '#FFFFFF', 10), (6.4, 6, '#FF7A4D', 120), (3.0, 7.8, '#FFFFFF', 60)]: cup(x, y, c, False, t)
    duck((0, 0, 1.52), -62, .5, tilt=6)
    cam((.5, -8.6, 5.0), (0, .55, 1.5), 62, (.1, -.4, 2.2), 1.8); shoot('mug', 960, 720, .1)
def bug():
    "The actual bug."
    sky('#9fd8d0', '#0d2f2b', .35); lamp((-4, -2, 5), (0, 0, 0), 330, 1.6, '#fff0d8'); lamp((5, 4, 3), (0, 0, 0), 170, 2, '#7fe3d2')
    put(grab(bpy.ops.mesh.primitive_plane_add, size=60), mat('#0F5B4B', .38, coat=.5)); tr = mat('#1E8068', .35, coat=.5); gold = mat('#E7B64C', .25, metal=1); chip = mat('#17181C', .42)
    for i in range(26): box(tr, (random.uniform(-9, 9), -4 + i * .52, .012), (random.uniform(3, 11), .09, .02), r=0)
    for i in range(18): box(tr, (-8 + i * .95, random.uniform(-3, 8), .012), (.09, random.uniform(2, 7), .02), r=0)
    def ic(x, y, w, h, n):
        box(chip, (x, y, .3), (w, h, .42), r=.05)
        for k in range(n):
            for q in (-1, 1): box(gold, (x - w / 2 + (k + .5) * w / n, y + q * (h / 2 + .14), .1), (.13, .36, .06), r=.01)
    ic(-3.6, 2.6, 3.4, 2.2, 9); ic(4.0, 3.4, 2.6, 2.6, 7); ic(3.6, -2.0, 1.8, 1.2, 5); ic(0, 7, 5, 2, 12)
    for x, y in [(-3.3, -1.4), (-2.6, -1.9), (1.9, 1.9), (5.7, .4), (-6, -.4), (6.4, -2.2)]: cyl(mat('#C9CED2', .2, metal=1), (x, y, .5), .32, 1.0); cyl(mat('#E05A2B', .3, coat=.5), (x, y, .42), .335, .72)
    g = empty((0, 0, .02), (0, 0, 28), 1.0); red = mat('#E8442B', .16, coat=1, sss=.1); blk = mat('#14141A', .2, coat=1)
    ball(blk, (0, 0, .42), (1.0, .82, .36), parent=g)
    for q in (-1, 1):
        o = ball(red, (-.08, .05 * q, .5), (1.02, .84, .52), (0, 0, 7 * q), g); b = box(None, (0, -2 * q + .015 * q, 0), (6, 4, 6), r=0); b.hide_render = True; b.parent = g; b.location = (0, -2 * q + .02 * q, .5); m = o.modifiers.new('c', 'BOOLEAN'); m.object = b; m.operation = 'DIFFERENCE'
        for x, y, r in [(.42, .4, .17), (-.18, .5, .2), (-.6, .28, .15), (.12, .16, .1)]:
            z = .5 + .52 * math.sqrt(max(0, 1 - ((x + .08) / 1.02) ** 2 - (y / .84) ** 2)); ball(blk, (x, y * q, z - .0), (r, r, .05), (math.degrees(-y * q * .62) * 1.0 * -1 * 1.0 if False else -y * q * 62, x * 42, 0), g)
        for x, a in [(.5, 38), (0, 90), (-.5, 140)]:
            ang = D(a) * q; p1 = Vector((x, .6 * q, .38)); p2 = p1 + Vector((math.cos(ang) * .42, math.sin(ang) * .42, .16)); p3 = p2 + Vector((math.cos(ang) * .38, math.sin(ang) * .38, -.52))
            for u, v in ((p1, p2), (p2, p3)): c = cyl(blk, (u + v) / 2, .045, (v - u).length + .05, parent=g, bev=.01); c.rotation_euler = (v - u).to_track_quat('Z', 'Y').to_euler()
        ball(mat('#ffffff', .1, coat=1), (1.16, .24 * q, .56), .12, parent=g); ball(blk, (1.25, .27 * q, .58), .065, parent=g)
        u, v = Vector((1.2, .14 * q, .62)), Vector((1.62, .36 * q, .98)); c = cyl(blk, (u + v) / 2, .02, (v - u).length, parent=g, bev=.005); c.rotation_euler = (v - u).to_track_quat('Z', 'Y').to_euler(); ball(blk, v, .055, parent=g)
    ball(blk, (1.0, 0, .42), (.36, .44, .3), parent=g)
    cam((1.9, -5.6, 3.7), (.1, .2, .35), 58, (.7, -.2, .6), 1.5); shoot('bug', 960, 720, .25)
def night():
    "3 am, still explaining."
    sky('#0B2430', '#12333B', .28); lamp((0, 3.0, 3.4), (0, -1.6, .4), 210, 3.4, '#8DEBD8'); lamp((-5, -6, 5), (2, 0, 1), 420, 1.5, '#FFC48A')
    put(grab(bpy.ops.mesh.primitive_plane_add, size=60), mat('#3A2A22', .45, coat=.2)); box(mat('#22262B', .4), (0, 3.8, 2.9), (8.6, .25, 5.0), r=.12); box(mat('#0E3B3A', .3, emit=.55), (0, 3.66, 2.9), (8.2, .02, 4.6), r=0)
    cols = ['#F6E27A', '#9CF0DE', '#FF9A6B', '#FFFFFF']
    for i in range(13):
        x = -3.7 + (i % 4 in (1, 2)) * .5 + (i % 5 == 3) * .5
        for k in range(random.randint(1, 4)): w = random.uniform(.35, 1.4); box(mat(random.choice(cols), .4, emit=2.4), (x + w / 2, 3.64, 4.85 - i * .32), (w, .02, .13), r=.0); x += w + .16
    box(mat('#1C1F24', .4), (0, .1, .16), (7.4, 2.6, .28), (3, 0, 0), .1)
    for r in range(4):
        for k in range(13): box(mat('#EFEDE6' if (r * 13 + k) % 17 else '#FF7A4D', .5, sss=.1), (-3.2 + k * .535, 1.0 - r * .57, .4 - r * .03), (.46, .48, .2), (3, 0, 0), .06)
    duck((2.3, -.1, .38), -118, .86); cyl(mat('#FF7A4D', .3, coat=.5), (-4.9, .6, .85), .72, 1.7); cyl(mat('#2B140A', .1, coat=1), (-4.9, .6, 1.69), .64, .04, bev=.001)
    cam((-2.0, -7.6, 3.6), (.55, 1.0, 1.45), 45, (2.1, -.8, 1.8), 2.0); shoot('night', 960, 720, .55)
def meeting():
    "The daily stand-up."
    sky('#DCEDEA', '#F6F1E6', .9); lamp((-6, -6, 9), (0, 0, 1), 900, 4, '#fff3e2'); lamp((7, -4, 5), (0, 0, 1), 220, 4, '#c9f1ea')
    put(grab(bpy.ops.mesh.primitive_plane_add, size=80), mat('#F2B9A6', .6)); box(mat('#F7CDBD', .7), (0, 5.4, 6), (80, .4, 14), r=0)
    for i in range(24): x, z = -7.2 + (i % 8) * 2.05 + random.uniform(-.2, .2), 3.2 + (i // 8) * 1.75 + random.uniform(-.15, .15); box(mat(['#FFE36E', '#9ED8CF', '#FFFFFF', '#FF9A6B'][(i * 7) % 4], .8), (x, 5.15, z), (1.3, .03, 1.3), (random.uniform(-3, 3), random.uniform(-8, 8), 0), .01)
    for i, x in enumerate([-5.4, -2.7, 0, 2.7, 5.4]): duck((x, .5 + abs(x) * .16, 0), -90 + x * -4.5 + [0, 9, -4, 30, 0][i], 1 if i != 2 else 1.12, color='#FFFFFF' if i == 3 else '#FFC814')
    cam((0, -13.5, 3.4), (0, 1, 2.2), 46, (0, .2, 1.8), 2.8); shoot('meeting', 1200, 720, .05)
if __name__ == '__main__':
    for n in (sys.argv[3].split(',') if len(sys.argv) > 3 else ['pond', 'mug', 'bug', 'night', 'meeting']): reset(); shell(); globals()[n]()
