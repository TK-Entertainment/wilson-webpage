"""日常碎念的車廂。blender -b -P cabin.py -- <d|m> <lamp|window> <寬> <samples> <茶 0–1> <all|cup> <輸出.png>
燈光分兩張：lamp＝桌燈和壁燈，window＝窗外的光（白色，網頁再染成窗外的顏色）"""
import bpy, sys, math, json
from mathutils import Vector
view, light, width, spp, tea, part, out = sys.argv[sys.argv.index('--')+1:]
width, spp, tea = int(width), int(spp), float(tea); D = view == 'd'
bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene; C = S.collection
S.render.engine = 'CYCLES'; cy = S.cycles; cy.samples = spp; cy.use_denoising = True; cy.max_bounces = 8; cy.transmission_bounces = 8; cy.sample_clamp_indirect = 3; cy.caustics_refractive = False
p = bpy.context.preferences.addons['cycles'].preferences
try:
    p.compute_device_type = 'METAL'; p.get_devices()
    for d in p.devices: d.use = d.type == 'METAL'
    cy.device = 'GPU'
except Exception as e: print('CPU', e)

def mat(name, col, rough=.5, metal=0, **kw):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    for k, v in kw.items(): b.inputs[k.replace('_', ' ')].default_value = v
    return m
def wood(name, a, c, axis, scale=1):
    """木紋：沿著 axis 拉長的雜訊＋年輪"""
    m = mat(name, a, .34); n = m.node_tree.nodes; l = m.node_tree.links; b = n['Principled BSDF']; b.inputs['Coat Weight'].default_value = .35; b.inputs['Coat Roughness'].default_value = .18
    g = n.new('ShaderNodeNewGeometry'); mp = n.new('ShaderNodeMapping'); s = [9*scale]*3; s[axis] = .75*scale; mp.inputs['Scale'].default_value = s; l.new(g.outputs['Position'], mp.inputs['Vector'])
    w = n.new('ShaderNodeTexNoise'); w.inputs['Scale'].default_value = 2.2; w.inputs['Detail'].default_value = 7; w.inputs['Distortion'].default_value = 1.4; l.new(mp.outputs['Vector'], w.inputs['Vector'])
    r = n.new('ShaderNodeValToRGB'); e = r.color_ramp.elements; e[0].position = .3; e[0].color = (*a, 1); e[1].position = .72; e[1].color = (*c, 1); l.new(w.outputs['Fac'], r.inputs['Fac']); l.new(r.outputs['Color'], b.inputs['Base Color'])
    u = n.new('ShaderNodeBump'); u.inputs['Strength'].default_value = .08; u.inputs['Distance'].default_value = .01; l.new(w.outputs['Fac'], u.inputs['Height']); l.new(u.outputs['Normal'], b.inputs['Normal'])
    return m
walnut = wood('walnut', (.075, .028, .013), (.21, .088, .038), 2); walnutH = wood('walnutH', (.07, .026, .012), (.2, .082, .036), 0); burl = wood('burl', (.13, .05, .02), (.36, .165, .068), 2, .7); top = wood('top', (.12, .045, .018), (.31, .135, .055), 0, 1.2)
brass = mat('brass', (.82, .52, .2), .24, 1); dark = mat('dark', (.02, .018, .02), .5)
def velvet(name, col):
    m = mat(name, col, .85, 0, Sheen_Weight=.22, Sheen_Roughness=.35); m.node_tree.nodes['Principled BSDF'].inputs['Sheen Tint'].default_value = (*[min(1, c*3+.05) for c in col], 1); return m
navy = velvet('navy', (.012, .032, .095)); rust = velvet('rust', (.42, .13, .035)); linen = mat('linen', (.78, .7, .56), .9)

def mesh(name, v, f, m, bev=.004, seg=3, smooth=False):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(q) for q in v], [], f); me.update(); o = bpy.data.objects.new(name, me); C.objects.link(o); me.materials.append(m)
    if bev: b = o.modifiers.new('b', 'BEVEL'); b.width = bev; b.segments = seg; b.limit_method = 'ANGLE'
    if smooth or bev:
        for q in me.polygons: q.use_smooth = True
        if not smooth: o.modifiers.new('n', 'WEIGHTED_NORMAL')
    return o
def box(x0, x1, y0, y1, z0, z1, m, bev=.004, seg=3):
    v = [(x, y, z) for x in (x0, x1) for y in (y0, y1) for z in (z0, z1)]
    return mesh('box', v, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], m, bev, seg)
def soft(pts, r=.04, N=6):
    """把剖面的每個角磨圓"""
    out = []; n = len(pts); V = [Vector(q) for q in pts]
    for i in range(n):
        a, b, c = V[i-1], V[i], V[(i+1) % n]; d = min(r, (a-b).length*.48, (c-b).length*.48); p0 = b+(a-b).normalized()*d; p1 = b+(c-b).normalized()*d
        out += [tuple((1-t)**2*p0+2*t*(1-t)*b+t*t*p1) for t in [k/N for k in range(N+1)]]
    return out
def extr(pts, y0, y1, m, bev, seg=5):
    """x–z 剖面沿 y 拉長"""
    n = len(pts); v = [(x, y, z) for y in (y0, y1) for x, z in pts]
    o = mesh('ex', v, [tuple(range(n)), tuple(range(2*n-1, n-1, -1))]+[(i, i+n, (i+1) % n+n, (i+1) % n) for i in range(n)], m, bev, seg)
    bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT'); o.select_set(False); return o
def lathe(prof, at, m, N=64):
    v = [(at[0]+r*math.cos(a), at[1]+r*math.sin(a), at[2]+z) for r, z in prof for a in [2*math.pi*i/N for i in range(N)]]; k = len(prof)
    o = mesh('l', v, [(j*N+i, j*N+(i+1) % N, (j+1)*N+(i+1) % N, (j+1)*N+i) for j in range(k-1) for i in range(N)], m, 0, 1, True)
    import bmesh
    b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.remove_doubles(b, verts=b.verts, dist=1e-6); bmesh.ops.recalc_face_normals(b, faces=b.faces)
    for e in b.edges:
        if len(e.link_faces) == 2 and e.calc_face_angle(0) > .7: e.smooth = False
    b.to_mesh(o.data); b.free(); return o
def tube(pts, r, m, cyc=False):
    c = bpy.data.curves.new('t', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = 5; s = c.splines.new('NURBS' if not cyc else 'POLY'); s.points.add(len(pts)-1)
    for q, w in zip(s.points, pts): q.co = (*w, 1)
    s.use_cyclic_u = cyc; s.use_endpoint_u = True; o = bpy.data.objects.new('t', c); C.objects.link(o); c.materials.append(m); return o
def rrect(x0, x1, z0, z1, r, N=12):
    out = []
    for cx, cz, a0 in ((x1-r, z1-r, 0), (x0+r, z1-r, 90), (x0+r, z0+r, 180), (x1-r, z0+r, 270)):
        out += [(cx+r*math.cos(math.radians(a0+90*i/N)), cz+r*math.sin(math.radians(a0+90*i/N))) for i in range(N+1)]
    return out
def ring(outer, inner, y0, y1, m, bev=.004):
    n = len(outer); v = [(x, y0, z) for x, z in outer]+[(x, y0, z) for x, z in inner]+[(x, y1, z) for x, z in outer]+[(x, y1, z) for x, z in inner]; f = []
    for i in range(n):
        j = (i+1) % n; f += [(i, j, n+j, n+i), (n+i, n+j, 3*n+j, 3*n+i), (2*n+i, 3*n+i, 3*n+j, 2*n+j), (i, 2*n+i, 2*n+j, j)]
    return mesh('ring', v, f, m, bev)

WX0, WX1, WZ0, WZ1 = -1.31, .17, .93, 1.76; R = .07; cx = (WX0+WX1)/2
# 牆：挖一個窗洞。外圈對應到大方框，讓洞的四周補滿
inn = rrect(WX0, WX1, WZ0, WZ1, R); BX0, BX1, BZ0, BZ1 = -3.2, 3.2, -.4, 3.2
def far(x, z):
    dx, dz = x-cx, z-(WZ0+WZ1)/2; t = min((BX1-cx if dx > 0 else cx-BX0)/max(abs(dx), 1e-6), (BZ1-1.345 if dz > 0 else 1.345-BZ0)/max(abs(dz), 1e-6)); return cx+dx*t, 1.345+dz*t
ring([far(*q) for q in inn], inn, 0, .1, walnut, 0)
# 窗框：木、銅、深色膠條
ring(rrect(WX0-.055, WX1+.055, WZ0-.055, WZ1+.055, R+.055), inn, -.03, .02, burl, .01)
ring(rrect(WX0-.062, WX1+.062, WZ0-.062, WZ1+.062, R+.062), rrect(WX0-.054, WX1+.054, WZ0-.054, WZ1+.054, R+.054), -.036, 0, brass, .003)
ring(inn, rrect(WX0+.012, WX1-.012, WZ0+.012, WZ1-.012, R-.012), -.012, .09, brass, .003)
ring(rrect(WX0+.012, WX1-.012, WZ0+.012, WZ1-.012, R-.012), rrect(WX0+.022, WX1-.022, WZ0+.022, WZ1-.022, R-.022), .03, .09, dark, 0)
box(WX0-.04, WX1+.04, -.085, .0, WZ0-.075, WZ0-.05, burl, .008)
# 上下牆板的線條
def molding(x0, x1, z0, z1, m=burl):
    ring(rrect(x0, x1, z0, z1, .012, 3), rrect(x0+.018, x1-.018, z0+.018, z1-.018, .008, 3), -.014, 0, m, .005); ring(rrect(x0+.024, x1-.024, z0+.024, z1-.024, .006, 3), rrect(x0+.028, x1-.028, z0+.028, z1-.028, .005, 3), -.004, 0, brass, .001)
box(-3, 3, -.03, 0, .74, .775, burl, .008); box(-3, 3, -.036, -.03, .754, .761, brass, .001)
for i in range(-4, 5): molding(cx+i*.52-.24, cx+i*.52+.24, .14, .7)
molding(.44, 1.72, .84, 2.02)
box(.31, .375, -.035, 0, .775, 2.5, burl, .008); box(.339, .346, -.04, -.035, .8, 2.5, brass, .001)
box(-3, 3, -.05, 0, 2.075, 2.12, burl, .012); box(-3, 3, -.056, -.05, 2.092, 2.1, brass, .001)
# 方向幕的框（中間是黑的，網頁在上面放會捲動的字）
SX0, SX1, SZ0, SZ1 = cx-.4, cx+.4, 1.872, 2.0
box(SX0, SX1, -.045, 0, SZ0, SZ1, dark, .002)
ring(rrect(SX0-.022, SX1+.022, SZ0-.022, SZ1+.022, .02, 5), rrect(SX0, SX1, SZ0, SZ1, .006, 5), -.066, 0, brass, .005)
for x in (SX0-.012, SX1+.012):
    for z in (SZ0-.012, SZ1+.012): lathe([(0, .0), (.004, 0)], (x, -.07, z), brass, 8)
# 窗簾
tube([(WX0-.13, -.1, 1.83), (WX1+.13, -.1, 1.83)], .009, brass)
def curtain(x, d):
    NU, NV = 90, 40; v = []
    for j in range(NV+1):
        t = j/NV; z = 1.825-t*.98; tie = math.exp(-((t-.68)/.13)**2); w = .235*(1-.62*tie)*(1-.1*t); sag = .02*tie
        for i in range(NU+1):
            s = i/NU; ph = s*math.pi*2*6.5+math.sin(t*3+s*4)*.35; v.append((x+d*(s*w), -.1-.021*(1-.35*tie)*math.sin(ph)-.006*math.sin(ph*2.1+1), z+sag*math.sin(s*3.1)))
    mesh('cur', v, [(j*(NU+1)+i, j*(NU+1)+i+1, (j+1)*(NU+1)+i+1, (j+1)*(NU+1)+i) for j in range(NV) for i in range(NU)], rust, 0, 1, True).modifiers.new('s', 'SOLIDIFY').thickness = .004
    z = 1.825-.68*.98; tube([(x-d*.02, -.08, z+.03), (x+d*.02, -.145, z), (x+d*.07, -.15, z-.006), (x+d*.105, -.1, z+.012)], .009, brass)
curtain(WX0-.09, 1); curtain(WX1+.09, -1)
for i in range(12):
    for x0, d in ((WX0-.09, 1), (WX1+.09, -1)):
        if i < 7: tube([(x0+d*(.018+i*.036), -.1+.014*math.cos(a), 1.83+.014*math.sin(a)) for a in [k*math.pi/6 for k in range(12)]], .0022, brass, True)
# 小桌
TX0, TX1, TY = cx-.36, cx+.36, -.5; TZ = .8
extr([(TX0, TZ-.028), (TX1, TZ-.028), (TX1, TZ), (TX0, TZ)], TY, -.0, top, .009); 
tube([(TX0, -.02, TZ-.014), (TX0, TY+.0, TZ-.014), (TX0+.001, TY-.001, TZ-.014), (TX1-.001, TY-.001, TZ-.014), (TX1, TY, TZ-.014), (TX1, -.02, TZ-.014)], .006, brass)
lathe([(.026, 0), (.026, .5), (.04, .53), (.1, .555), (.1, .57)], (cx, -.27, .2), brass)
# 桌燈
LX, LY = cx-.24, -.2
lathe([(0, 0), (.055, 0), (.056, .008), (.04, .016), (.014, .026), (.009, .05), (.012, .07), (.008, .09), (.0075, .17), (0, .172)], (LX, LY, TZ), brass)
sh = mat('shade', (.86, .62, .34), .9); sb = sh.node_tree.nodes['Principled BSDF']; sb.inputs['Transmission Weight'].default_value = 0; sb.inputs['Subsurface Weight'].default_value = 0
if light == 'lamp': sb.inputs['Emission Color'].default_value = (1, .6, .27, 1); sb.inputs['Emission Strength'].default_value = .62
lathe([(.078, .13), (.074, .15), (.05, .225), (.044, .24)], (LX, LY, TZ), sh); lathe([(.0785, .129), (.0785, .135)], (LX, LY, TZ), brass); lathe([(.0445, .238), (.0445, .243)], (LX, LY, TZ), brass)
# 茶：玻璃杯放在銅杯架裡
UX, UY = cx+.1, -.3; B = 1.22
glass = bpy.data.materials.new('glass'); glass.use_nodes = True; gn = glass.node_tree.nodes; gl = glass.node_tree.links
gt = gn.new('ShaderNodeBsdfTransparent'); gt.inputs[0].default_value = (.93, .95, .95, 1); gg = gn.new('ShaderNodeBsdfGlossy'); gg.inputs['Roughness'].default_value = .05; gf = gn.new('ShaderNodeLayerWeight'); gf.inputs[0].default_value = .22; gm = gn.new('ShaderNodeMixShader')
gk = gn.new('ShaderNodeMath'); gk.operation = 'MULTIPLY'; gk.inputs[1].default_value = .3; gl.new(gf.outputs['Fresnel'], gk.inputs[0]); gl.new(gk.outputs[0], gm.inputs[0]); gl.new(gt.outputs[0], gm.inputs[1]); gl.new(gg.outputs[0], gm.inputs[2]); gl.new(gm.outputs[0], gn['Material Output'].inputs[0])
liquid = mat('tea', (.42, .1, .008), .06, 0, Coat_Weight=.6); lb = liquid.node_tree.nodes['Principled BSDF']; lb.inputs['Emission Color'].default_value = (.9, .24, .02, 1); lb.inputs['Emission Strength'].default_value = .22 if light == 'lamp' else .05
def P(q): return [(r*B, z*B) for r, z in q]
lathe(P([(0, .004), (.0285, .004), (.031, .02), (.0345, .108), (.0333, .108), (.0297, .02), (.027, .008), (0, .008)]), (UX, UY, TZ), glass)
if tea > .02:
    h = .012+tea*.082; rr = .0296+(h-.02)*.0412; lathe(P([(0, .0085), (.0268, .0085), (.0293, .02), (rr-.0008, h), (0, h)]), (UX, UY, TZ), liquid)
    if light == 'lamp': pass
lathe(P([(0, 0), (.036, 0), (.037, .003), (.033, .006), (.0318, .01), (.0322, .016)]), (UX, UY, TZ), brass)
for z in (.016, .05): lathe(P([(.0322+z*.045, z), (.0338+z*.045, z+.001), (.0338+z*.045, z+.0045), (.0322+z*.045, z+.0055)]), (UX, UY, TZ), brass)
for i in range(16):
    a = 2*math.pi*i/16; e = a+2*math.pi/16
    for a0, a1 in ((a, e), (e, a)): tube([(UX+(.0334+.0017*t)*B*math.cos(a0+(a1-a0)*t), UY+(.0334+.0017*t)*B*math.sin(a0+(a1-a0)*t), TZ+(.02+.031*t)*B) for t in (0, .33, .66, 1)], .0011*B, brass)
tube([(UX+x*B, UY-.008, TZ+z*B) for x, z in ((.0345, .052), (.05, .06), (.066, .05), (.064, .028), (.048, .014), (.0335, .018))], .0031*B, brass)
# 一本翻開的書
paper = mat('paper', (.8, .73, .6), .85)
for d in (-1, 1):
    pts = [(cx+.255+d*t*.075, TZ+.004+.012*math.sin(min(1, t*1.5)*2.4)*(1-t*.6)) for t in [i/12 for i in range(13)]]
    n = len(pts); v = [(x, y, z) for y in (-.42, -.3) for x, z in pts]; mesh('pg', v, [(i, i+1, n+i+1, n+i) for i in range(n-1)], paper, 0, 1, True).modifiers.new('s', 'SOLIDIFY').thickness = .004
# 座椅：面對面兩張。剖面是椅背、坐墊；側邊有木框和銅邊
def seat(x, d):
    X = lambda q: [(x+d*a, z) for a, z in q]; y0, y1 = -.98, -.13
    back = [(-.2, .3), (-.2, 1.22), (-.185, 1.28), (-.14, 1.31), (-.08, 1.3), (-.04, 1.26), (-.035, 1.18), (-.055, 1.08), (-.03, .9), (-.005, .72), (.01, .5), (.01, .3)]
    extr(soft(X(back), .07), y0+.03, y1, navy, .022)
    extr(soft(X([(-.0, .3), (.4, .3), (.43, .34), (.43, .43), (.4, .465), (.2, .47), (-.0, .455)])), y0+.03, y1, navy, .03)
    # 椅頭巾
    extr(soft(X([(-.12, 1.318), (-.075, 1.309), (-.031, 1.265), (-.026, 1.18), (-.044, 1.09), (-.05, 1.09), (-.034, 1.18), (-.039, 1.262), (-.08, 1.302), (-.12, 1.31)]), .03), y0+.14, y1-.1, linen, .001, 1)
    side = [(-.215, .1), (-.215, 1.23), (-.195, 1.3), (-.14, 1.328), (-.07, 1.315), (-.02, 1.27), (-.012, 1.18), (-.03, 1.07), (-.005, .9), (.03, .74), (.3, .7), (.35, .675), (.36, .64), (.33, .615), (.07, .6), (.06, .5), (.42, .47), (.45, .44), (.45, .1)]
    extr(soft(X(side), .06), y0-.012, y0+.03, burl, .009)
    ins = [(-.17, .16), (-.17, 1.21), (-.14, 1.265), (-.1, 1.265), (-.065, 1.235), (-.06, 1.17), (-.077, 1.07), (-.05, .88), (-.02, .7), (.0, .5), (.02, .42), (.39, .4), (.4, .16)]
    extr(soft(X(ins), .05), y0-.02, y0-.01, navy, .006); tube([(a, y0-.02, z) for a, z in soft(X(ins), .05)], .0036, brass, True)
seat(WX0-.0, 1); seat(WX1+.02, -1)

# 光
def area(at, to, sx, sz, e, col, spread=180):
    q = bpy.data.lights.new('a', 'AREA'); q.shape = 'RECTANGLE'; q.size = sx; q.size_y = sz; q.energy = e; q.color = col; q.spread = math.radians(spread); o = bpy.data.objects.new('a', q); C.objects.link(o); o.location = at; o.rotation_euler = (Vector(to)-Vector(at)).to_track_quat('-Z', 'Y').to_euler(); o.visible_camera = False; return o
W = bpy.data.worlds.new('w'); S.world = W; W.use_nodes = True; bg = W.node_tree.nodes['Background']
if light == 'window':
    bg.inputs['Color'].default_value = (1, 1, 1, 1); bg.inputs['Strength'].default_value = .035
    area((cx, .35, 1.4), (cx, -2, 1.1), 1.5, .85, 34, (1, 1, 1))
    sn = bpy.data.lights.new('s', 'SUN'); sn.energy = 4.5; sn.angle = math.radians(1.6); o = bpy.data.objects.new('s', sn); C.objects.link(o); o.rotation_euler = Vector((.42, 1, .62)).to_track_quat('Z', 'Y').to_euler()
    area((cx, -2.6, 2.3), (cx+.6, 0, 1.1), 2.5, 1, 7, (1, 1, 1))
else:
    bg.inputs['Color'].default_value = (1, .6, .32, 1); bg.inputs['Strength'].default_value = .012
    for z, e in ((TZ+.175, 5.5),):
        q = bpy.data.lights.new('p', 'POINT'); q.energy = e; q.color = (1, .64, .34); q.shadow_soft_size = .02; o = bpy.data.objects.new('p', q); C.objects.link(o); o.location = (LX, LY, z)
    area((1.08, -.3, 2.3), (1.08, .02, 1.0), .7, .05, 7, (1, .7, .44), 120)
    area((cx, -1.6, 2.5), (cx, -.4, .6), 1.6, .4, 9, (1, .74, .5), 130)
cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); C.objects.link(co); S.camera = co; cam.sensor_width = 36; cam.sensor_fit = 'HORIZONTAL'
if D: co.location = (0, -3.35, 1.27); cam.lens = 38; asp = 9/16
else: co.location = (cx, -3.35, 1.31); cam.lens = 66; asp = .86
co.rotation_euler = (math.radians(90), 0, 0)
S.render.resolution_x = width; S.render.resolution_y = round(width*asp); S.render.film_transparent = True; S.render.image_settings.color_mode = 'RGBA'
S.view_settings.view_transform = 'AgX'; S.view_settings.look = 'AgX - Medium High Contrast'; S.view_settings.exposure = .5
# 各部位在圖上的位置（0–1），給網頁對位用
from bpy_extras.object_utils import world_to_camera_view as wv
bpy.context.view_layer.update()
def at(x, y, z): q = wv(S, co, Vector((x, y, z))); return [round(q.x, 5), round(1-q.y, 5)]
rect = lambda a, b: [*a, round(b[0]-a[0], 5), round(b[1]-a[1], 5)]
cup = rect(at(UX-.075, UY-.05, TZ+.155), at(UX+.1, UY-.05, TZ-.02))
pos = {'asp': asp, 'win': rect(at(WX0, 0, WZ1), at(WX1, 0, WZ0)), 'sign': rect(at(SX0, -.045, SZ1), at(SX1, -.045, SZ0)), 'cup': cup, 'steam': at(UX, UY, TZ+.13), 'lamp': at(LX, LY, TZ+.18), 'panel': rect(at(.44, 0, 2.02), at(1.72, 0, .84)), 'rail': at(0, 0, .755)[1]}
print('POS', json.dumps(pos))
if part == 'cup':
    S.render.use_border = True; S.render.use_crop_to_border = True; S.render.border_min_x = cup[0]; S.render.border_max_x = cup[0]+cup[2]; S.render.border_max_y = 1-cup[1]; S.render.border_min_y = 1-cup[1]-cup[3]
S.render.filepath = out; bpy.ops.render.render(write_still=True)
