"""神殿：黎明前的柱廊。blender -b -P temple.py -- <d|m> <full|bg|dawn|near|mid> <寬> <samples> <輸出.png>"""
import bpy, sys, math, random
from mathutils import Vector
view, part, width, spp, out = sys.argv[sys.argv.index('--')+1:]
width, spp = int(width), int(spp); dawn = part == 'dawn'; D = view == 'd'
bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene; C = S.collection; rnd = random.Random(5)
S.render.engine = 'CYCLES'; cy = S.cycles; cy.samples = spp; cy.use_denoising = True; cy.max_bounces = 6; cy.volume_bounces = 0
cy.sample_clamp_indirect = 4
p = bpy.context.preferences.addons['cycles'].preferences
try:
    p.compute_device_type = 'METAL'; p.get_devices()
    for d in p.devices: d.use = d.type == 'METAL'
    cy.device = 'GPU'
except Exception as e: print('CPU', e)
def mat(name, col, rough, bump, scale, tint=.35):
    m = bpy.data.materials.new(name); m.use_nodes = True; n = m.node_tree.nodes; l = m.node_tree.links; b = n['Principled BSDF']
    g = n.new('ShaderNodeNewGeometry'); a = n.new('ShaderNodeTexNoise'); a.inputs['Scale'].default_value = scale; a.inputs['Detail'].default_value = 12; a.inputs['Roughness'].default_value = .68
    l.new(g.outputs['Position'], a.inputs['Vector'])
    big = n.new('ShaderNodeTexNoise'); big.inputs['Scale'].default_value = scale*.16; big.inputs['Detail'].default_value = 6; l.new(g.outputs['Position'], big.inputs['Vector'])
    r = n.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = .32; r.color_ramp.elements[1].position = .7
    r.color_ramp.elements[0].color = (*[c*tint for c in col], 1); r.color_ramp.elements[1].color = (*col, 1); l.new(big.outputs['Fac'], r.inputs['Fac']); l.new(r.outputs['Color'], b.inputs['Base Color'])
    u = n.new('ShaderNodeBump'); u.inputs['Strength'].default_value = bump; u.inputs['Distance'].default_value = .06; l.new(a.outputs['Fac'], u.inputs['Height']); l.new(u.outputs['Normal'], b.inputs['Normal'])
    b.inputs['Roughness'].default_value = rough
    return m
basalt = mat('basalt', (.17, .165, .17), .62, .9, 3.2); slab = mat('slab', (.3, .28, .265), .55, .75, 2.4, .5)
def mesh(name, v, f, m, bev=.02):
    me = bpy.data.meshes.new(name); me.from_pydata(v, [], f); me.update(); o = bpy.data.objects.new(name, me); C.objects.link(o); me.materials.append(m)
    if bev: b = o.modifiers.new('b', 'BEVEL'); b.width = bev; b.segments = 2; b.limit_method = 'ANGLE'
    return o
def prism(v, f, pts, z0, z1):
    k = len(v); n = len(pts); v += [(x, y, z0) for x, y in pts]+[(x, y, z1) for x, y in pts]
    f += [tuple(range(k+n-1, k-1, -1)), tuple(range(k+n, k+2*n))]+[(k+i, k+(i+1) % n, k+n+(i+1) % n, k+n+i) for i in range(n)]
def column(x, y, h, tag):
    v, f = [], []; r = .29
    for i in range(-3, 4):
        for j in range(-3, 4):
            cx, cy = (i+j/2)*r*math.sqrt(3), j*r*1.5
            if math.hypot(cx, cy) > .98: continue
            a0 = math.pi/6; z = -1
            while z < h:  # 一節一節的石柱，每節歪一點點
                z1 = min(h, z+rnd.uniform(.9, 2.3)); dx, dy, k = rnd.uniform(-.018, .018), rnd.uniform(-.018, .018), rnd.uniform(.955, .99)
                prism(v, f, [(x+cx+dx+r*k*math.cos(a0+q*math.pi/3), y+cy+dy+r*k*math.sin(a0+q*math.pi/3)) for q in range(6)], z+.012, z1); z = z1
    o = [mesh('col', v, f, basalt, .022)]; v, f = [], []
    for w, z0, z1 in ((1.22, -1, .34), (1.42, -1, .14), (1.2, h, h+.28), (1.42, h+.3, h+.75)):
        prism(v, f, [(x+a*w, y+b*w) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))], z0, z1)
    o.append(mesh('cap', v, f, slab, .05))
    for q in o: q['tag'] = tag
X = 6.4 if D else 4.0
rows = [(-8.2, 'near'), (-2.2, 'mid')]+[(4+6*i, 'far') for i in range(6)]
if not D: rows = [(-5.5, 'near'), (.4, 'mid')]+[(6+5.6*i, 'far') for i in range(6)]
H = 11
for y, t in rows:
    for s in (-1, 1): column(s*X, y, H, t)
v, f = [], []
for s in (-1, 1):  # 後面的柱子上還架著石樑
    for i in range(2, len(rows)-1):
        a, b = rows[i][0], rows[i+1][0]; prism(v, f, [(s*X-1.15, a+.02), (s*X+1.15, a+.02), (s*X+1.15, b-.02), (s*X-1.15, b-.02)], H+.78, H+1.95)
mesh('beam', v, f, slab, .06)
# 祭壇：一塊塊石頭圍成的三層圓階
R0 = 4.7 if D else 3.15; v, f = [], []
for k in range(3):
    R = R0-k*R0*.15; n = 30-k*4
    for i in range(n):
        a, b = [(i+q+k*.5)/n*2*math.pi for q in (.004, .996)]; m = (a+b)/2; z = .3*(k+1)+rnd.uniform(-.012, .012)
        for ra, rb in ((R*.62, R*.995),) if k < 2 else ((R*.68, R*.995), (R*.36, R*.675), (.02, R*.355)):
            prism(v, f, [(q*math.cos(t), q*math.sin(t)) for q, t in ((ra, a), (rb, a), (rb, m), (rb, b), (ra, b), (ra, m))], -.4, z if k < 2 else z+rnd.uniform(-.008, .008))
mesh('dais', v, f, slab, .022)

# 和牌同一套材料：金箔、藍色玻璃、燙金縫線
def node(m): return m.node_tree.nodes, m.node_tree.links
gold = bpy.data.materials.new('gold'); gold.use_nodes = True; n, l = node(gold); b = n['Principled BSDF']; b.inputs['Metallic'].default_value = 1; b.inputs['Base Color'].default_value = (.95, .56, .17, 1); b.inputs['Roughness'].default_value = .27
q = n.new('ShaderNodeTexNoise'); q.inputs['Scale'].default_value = 7; q.inputs['Detail'].default_value = 8; ge = n.new('ShaderNodeNewGeometry'); l.new(ge.outputs['Position'], q.inputs['Vector']); u = n.new('ShaderNodeBump'); u.inputs['Strength'].default_value = .35; u.inputs['Distance'].default_value = .05; l.new(q.outputs['Fac'], u.inputs['Height']); l.new(u.outputs['Normal'], b.inputs['Normal'])
def glass(name, img):
    m = bpy.data.materials.new(name); m.use_nodes = True; n, l = node(m); b = n['Principled BSDF']; b.inputs['Roughness'].default_value = .2
    if img:
        c = n.new('ShaderNodeTexImage'); c.image = bpy.data.images.load(HERE+'/rose.png'); g = n.new('ShaderNodeTexImage'); g.image = bpy.data.images.load(HERE+'/rose-gold.png'); g.image.colorspace_settings.name = 'Non-Color'
        l.new(c.outputs['Color'], b.inputs['Base Color']); l.new(g.outputs['Color'], b.inputs['Metallic']); h = g.outputs['Color']
    else:
        c = n.new('ShaderNodeTexBrick'); c.inputs['Scale'].default_value = 1; c.inputs['Color1'].default_value = (.012, .04, .2, 1); c.inputs['Color2'].default_value = (.04, .13, .42, 1); c.inputs['Mortar'].default_value = (.95, .56, .17, 1); c.inputs['Mortar Size'].default_value = .035; c.inputs['Brick Width'].default_value = .62; c.inputs['Row Height'].default_value = .5
        t = n.new('ShaderNodeTexCoord'); k = n.new('ShaderNodeMapping'); k.inputs['Scale'].default_value = (34, 3, 1); l.new(t.outputs['UV'], k.inputs['Vector']); l.new(k.outputs['Vector'], c.inputs['Vector']); l.new(c.outputs['Color'], b.inputs['Base Color']); l.new(c.outputs['Fac'], b.inputs['Metallic']); h = c.outputs['Fac']
    u = n.new('ShaderNodeBump'); u.inputs['Strength'].default_value = .4; u.inputs['Distance'].default_value = .02; l.new(h, u.inputs['Height']); l.new(u.outputs['Normal'], b.inputs['Normal']); return m
import os; HERE = os.path.dirname(os.path.abspath(__file__)); rose, blue = glass('rose', 1), glass('blue', 0)
def cyl(x, y, z0, z1, r, m, tag=''):
    bpy.ops.mesh.primitive_cylinder_add(vertices=96, radius=r, depth=z1-z0, location=(x, y, (z0+z1)/2)); o = bpy.context.object; o.data.materials.append(m); o['tag'] = tag
    bpy.ops.object.shade_auto_smooth() if hasattr(bpy.ops.object, 'shade_auto_smooth') else None; return o
def tube(R, r, m, y, z):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=180, minor_segments=20, location=(0, y, z), rotation=(math.pi/2, 0, 0)); o = bpy.context.object; o.data.materials.append(m); bpy.ops.object.shade_smooth()
for y, t in rows:
    for s in (-1, 1):
        for a, b_ in ((.36, .5), (3.5, 3.62), (4.5, 4.62), (H-.5, H-.36)): cyl(s*X, y, a, b_, 1.1, gold, t)
        cyl(s*X, y, 3.6, 4.52, 1.05, blue, t)
bpy.ops.mesh.primitive_circle_add(vertices=128, radius=R0*.688, fill_type='NGON', location=(0, 0, .918)); bpy.context.object.data.materials.append(rose)
for k in range(3): tube_r = (R0-k*R0*.15)*.995; bpy.ops.mesh.primitive_torus_add(major_radius=tube_r, minor_radius=.035, major_segments=180, minor_segments=10, location=(0, 0, .3*(k+1)-.02)); bpy.context.object.data.materials.append(gold)
# 牌後面的大光環，中間是空的，太陽從裡面透過來
RY, RZ, RR = (4.6, 4.5, 5.0) if D else (4.6, 5.2, 3.0)
tube(RR, .13, gold, RY, RZ); tube(RR*.8, .09, gold, RY, RZ)
v, f = [], []; N = 180; ra, rb = RR*.8, RR
for i in range(N):
    a = 2*math.pi*i/N; v += [(r_*math.cos(a), RY-d, RZ+r_*math.sin(a)) for d in (.07, -.07) for r_ in (ra, rb)]
for i in range(N):
    p0, p1 = 4*i, 4*((i+1) % N); f += [(p0, p0+1, p1+1, p1), (p0+2, p1+2, p1+3, p0+3)]
o = mesh('band', v, f, rose, 0); uv = o.data.uv_layers.new()
for lp in o.data.loops:
    c = o.data.vertices[lp.vertex_index].co; rr = math.hypot(c.x, c.z-RZ); k = (.985 if rr > (ra+rb)/2 else .73)*.5/rr; uv.data[lp.index].uv = (.5+c.x*k, .5+(c.z-RZ)*k)
# 水
w = bpy.data.materials.new('w'); w.use_nodes = True; n = w.node_tree.nodes; l = w.node_tree.links; b = n['Principled BSDF']
b.inputs['Base Color'].default_value = (.006, .012, .03, 1); b.inputs['Roughness'].default_value = .045; b.inputs['IOR'].default_value = 1.6
g = n.new('ShaderNodeNewGeometry'); mp = n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (.7, 1.6, 1); l.new(g.outputs['Position'], mp.inputs['Vector'])
t = n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = 1.3; t.inputs['Detail'].default_value = 5; l.new(mp.outputs['Vector'], t.inputs['Vector'])
u = n.new('ShaderNodeBump'); u.inputs['Strength'].default_value = .16; u.inputs['Distance'].default_value = .16; l.new(t.outputs['Fac'], u.inputs['Height']); l.new(u.outputs['Normal'], b.inputs['Normal'])
mesh('water', [(-300, -40, 0), (300, -40, 0), (300, 400, 0), (-300, 400, 0)], [(0, 1, 2, 3)], w, 0)
# 遠山
for y, hh, seed in ((170, 8, 1), (240, 17, 2)):
    from mathutils import noise
    N = 240; v = []
    for i in range(N+1):
        x = -330+660*i/N; z = hh*(.45+.9*abs(noise.fractal(Vector((x*.012+seed*9, seed, 0)), 1, 2, 7)))*min(1, .3+abs(x)/110); v += [(x, y, -1), (x, y+z*2, z)]
    mesh('hill', v, [(2*i, 2*i+2, 2*i+3, 2*i+1) for i in range(N)], basalt, 0)
# 祭壇兩側的燭光，照亮金色的正面
for s_ in (-1, 1):
    for x, y, z, e_ in ((R0*.92, -3.4, 1.5, 120), (R0*1.02, 1.2, 1.4, 90), (X-1.6, -7.5, 1.2, 80)):
        Lp = bpy.data.lights.new('c', 'POINT'); Lp.energy = e_; Lp.color = (1, .55, .22); Lp.shadow_soft_size = .25; q = bpy.data.objects.new('c', Lp); q.location = (s_*x, y, z); q.visible_glossy = True; C.objects.link(q)
# 太陽和天空
az, el = math.radians(-8.5), math.radians(9 if dawn else 6); sd = Vector((math.sin(az)*math.cos(el), math.cos(az)*math.cos(el), math.sin(el)))
L = bpy.data.lights.new('sun', 'SUN'); L.energy = 20 if dawn else 13; L.color = (1, .62, .32) if dawn else (1, .5, .24); L.angle = math.radians(.9)
o = bpy.data.objects.new('sun', L); C.objects.link(o); o.rotation_euler = sd.to_track_quat('Z', 'Y').to_euler()
W = bpy.data.worlds.new('w'); S.world = W; W.use_nodes = True; n = W.node_tree.nodes; l = W.node_tree.links
tc = n.new('ShaderNodeTexCoord'); sx = n.new('ShaderNodeSeparateXYZ'); l.new(tc.outputs['Generated'], sx.inputs[0]); r = n.new('ShaderNodeValToRGB'); e = r.color_ramp.elements; e[0].position = 0; e[0].color = (.8, .27, .09, 1); e[1].position = 1; e[1].color = (.015, .06, .34, 1)
for q, c in ((.045, (.5, .17, .13, 1)), (.1, (.2, .12, .3, 1)), (.2, (.07, .13, .5, 1)), (.42, (.03, .1, .48, 1))): e.new(q).color = c
l.new(sx.outputs['Z'], r.inputs[0])
dt = n.new('ShaderNodeVectorMath'); dt.operation = 'DOT_PRODUCT'; dt.inputs[1].default_value = sd; l.new(tc.outputs['Generated'], dt.inputs[0])
def powr(k, m):
    c = n.new('ShaderNodeMath'); c.operation = 'MAXIMUM'; c.inputs[1].default_value = 0; l.new(dt.outputs['Value'], c.inputs[0]); a = n.new('ShaderNodeMath'); a.operation = 'POWER'; a.inputs[1].default_value = k; l.new(c.outputs[0], a.inputs[0])
    b = n.new('ShaderNodeMath'); b.operation = 'MULTIPLY'; b.inputs[1].default_value = m; l.new(a.outputs[0], b.inputs[0]); return b
def add(a, b):
    c = n.new('ShaderNodeMath'); l.new(a.outputs[0], c.inputs[0]); l.new(b.outputs[0], c.inputs[1]); return c
K = 1.9 if dawn else 1
gl = add(add(powr(7000, 60*K), powr(420, 1.8*K)), powr(40, .3*K))
gc = n.new('ShaderNodeVectorMath'); gc.operation = 'SCALE'; gc.inputs[0].default_value = (1, .5, .2); l.new(gl.outputs[0], gc.inputs['Scale'])
ad = n.new('ShaderNodeVectorMath'); l.new(r.outputs['Color'], ad.inputs[0]); l.new(gc.outputs[0], ad.inputs[1]); l.new(ad.outputs[0], n['Background'].inputs['Color']); n['Background'].inputs['Strength'].default_value = .75 if dawn else .3
# 霧：光束就是光照在霧上
v, f = [], []; prism(v, f, [(-45, -30), (45, -30), (45, 95), (-45, 95)], .02, 24); vm = bpy.data.materials.new('v'); vm.use_nodes = True; nn = vm.node_tree.nodes; nn.remove(nn['Principled BSDF'])
vs = nn.new('ShaderNodeVolumeScatter'); vs.inputs['Density'].default_value = .0018 if dawn else .0011; vs.inputs['Anisotropy'].default_value = .55; vs.inputs['Color'].default_value = (.62, .8, 1, 1); vm.node_tree.links.new(vs.outputs[0], nn['Material Output'].inputs['Volume']); fog = mesh('fog', v, f, vm, 0)
cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); C.objects.link(co); S.camera = co
if D: co.location = (0, -17, 2.5); cam.lens = 27; co.rotation_euler = (math.radians(94.5), 0, 0); asp = 9/16
else: co.location = (0, -15, 2.7); cam.lens = 30; cam.sensor_fit = 'VERTICAL'; cam.sensor_height = 36; co.rotation_euler = (math.radians(93.5), 0, 0); asp = 16/9
S.render.resolution_x = width; S.render.resolution_y = round(width*asp); S.render.resolution_percentage = 100
S.view_settings.view_transform = 'AgX'; S.view_settings.look = 'AgX - High Contrast'; S.view_settings.exposure = .15 if not dawn else .4
for o in C.objects:
    if part == 'bg' and o.get('tag') in ('near', 'mid'): o.visible_camera = False
if part in ('near', 'mid'):  # 只要形狀，當透明遮罩
    S.render.film_transparent = True; S.render.image_settings.color_mode = 'RGBA'; cy.use_denoising = False
    for o in list(C.objects):
        if o.type == 'MESH' and o.get('tag') != part: bpy.data.objects.remove(o)
S.render.filepath = out; bpy.ops.render.render(write_still=True)
