"""慕夏風的牌：python3 card.py <牌> → <牌>.svg"""
import json, sys
from math import sin, cos, pi, atan2, hypot
import numpy as np
A = json.load(open(__import__('os').environ.get('ANIMALS', __import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)), 'animals.json'))))
INK, IVORY, GOLD, GOLD2 = '#38231c', '#f1e4c3', '#c29a4a', '#e6c983'
f = lambda *v: ' '.join(f'{x:.1f}' for x in v)
def mix(a, b, t):
    a, b = [np.array([int(c[i:i+2], 16) for i in (1, 3, 5)], float) for c in (a, b)]
    return '#%02x%02x%02x' % tuple(int(x) for x in np.clip(a+(b-a)*t, 0, 255))
def P(d, fill='none', w=0, s=INK, x=''):
    return f'<path d="{d}" fill="{fill}" stroke="{s if w else "none"}" stroke-width="{w}" stroke-linejoin="round" stroke-linecap="round" {x}/>'
def poly(p): return 'M' + 'L'.join(f(*q) for q in p) + 'Z'
def bez(pts, n=60):
    """平滑曲線通過每個點"""
    p = np.array([2*np.array(pts[0])-pts[1], *pts, 2*np.array(pts[-1])-pts[-2]], float); o = []
    for i in range(1, len(p)-2):
        for t in np.linspace(0, 1, n//(len(p)-3), endpoint=False):
            a, b, c, d = p[i-1:i+3]; o.append(.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    return np.array(o+[p[-2]])
def ribbon(pts, w0, w1, fill, ink=3.4):
    """粗細會變的線：慕夏的鞭子線"""
    p = bez(pts); d = np.gradient(p, axis=0); n = np.stack([-d[:, 1], d[:, 0]], 1)/(np.hypot(*d.T)[:, None]+1e-6)
    w = np.linspace(w0, w1, len(p))[:, None]/2
    return P(poly(np.concatenate([p+n*w, (p-n*w)[::-1]])), fill, ink)
def curl(x, y, r, a0, turns, sgn=1):
    t = np.linspace(0, 1, 9); R = r*(1-t)**1.1
    return [(x+R[i]*cos(a0+sgn*t[i]*turns*2*pi), y+R[i]*sin(a0+sgn*t[i]*turns*2*pi)) for i in range(9)]
def T(s, x, y, a=0, k=1, sx=1): return f'<g transform="translate({x:.1f} {y:.1f}) rotate({a:.1f}) scale({k*sx} {k})">{s}</g>'
def leaf(l, w, c, ink=3):
    d = f'M0 0C{w} {-l*.3} {w*.8} {-l*.75} 0 {-l}C{-w*.8} {-l*.75} {-w} {-l*.3} 0 0Z'
    return P(d, c, ink)+P(f'M0 0C{w} {-l*.3} {w*.8} {-l*.75} 0 {-l}C{w*.2} {-l*.6} 0 {-l*.3} 0 0Z', mix(c, '#fff3cf', .28))+P(f'M0 0Q{w*.12} {-l*.5} 0 {-l*.93}', w=1.6)
def petal(l, w, c, c2, ink=3):
    d = f'M0 0C{-w} {-l*.35} {-w*.9} {-l*.8} 0 {-l}C{w*.9} {-l*.8} {w} {-l*.35} 0 0Z'
    return P(d, c, ink)+P(f'M0 {-l*.05}C{-w*.45} {-l*.35} {-w*.4} {-l*.7} 0 {-l*.88}C{w*.4} {-l*.7} {w*.45} {-l*.35} 0 {-l*.05}Z', c2)+P(f'M0 {-l*.1}L0 {-l*.62}', w=1.4)
def spider():  # 彼岸花
    s = ''
    for i in range(7):
        a = -1.45+i*.483
        s += ribbon([(0, 0), (sin(a)*70, -cos(a)*52-22), (sin(a)*118, -cos(a)*62-52), (sin(a)*128, -cos(a)*92-92)], 2.6, 1.4, '#c4523a', 1.1)+f'<circle cx="{sin(a)*128:.1f}" cy="{-cos(a)*92-92:.1f}" r="4.6" fill="{GOLD2}" stroke="{INK}" stroke-width="1.8"/>'
    for i, a in enumerate((-1.75, 1.75, -1.15, 1.15, -.55, .55, 0)):
        p = [(0, 0), (sin(a)*42, -cos(a)*46-6), (sin(a)*82, -cos(a)*62-6), (sin(a)*88+sin(a)*6, -cos(a)*46+(18 if abs(a) > .3 else -22))]
        s += ribbon(p, 19, 5, ('#b8432f', '#cf5f41')[i % 2], 2.8)
    return s
def lily(c='#f6ead6', c2='#efc3b2'):  # 睡蓮
    s = ''.join(T(petal(76, 24, mix(c, '#d99a8c', .4), c2), 0, 0, a) for a in (-82, 82, -58, 58))
    s += ''.join(T(petal(82, 25, c, mix(c2, c, .4)), 0, 0, a) for a in (-36, 36, -14, 14))+T(petal(72, 25, c, '#fff7e6'), 0, 0, 0)
    return s+''.join(T(petal(42, 15, c2, c), 0, 4, a, ink) for a, ink in ((-60, 1), (60, 1), (-25, 1), (25, 1)))
def shell(c='#ecc9a2', c2='#d58f72'):
    s = P('M0 0C-20 -6 -62 -38 -56 -72C-44 -106 44 -106 56 -72C62 -38 20 -6 0 0Z', c, 3.2)
    for i in range(-3, 4): s += P(f'M0 -2Q{i*11} {-44} {i*16.5} {-94+abs(i)*5.5}', w=2, s=mix(c2, INK, .25))
    return s+P('M-17 2Q0 -13 17 2Q0 12 -17 2Z', c2, 2.8)
def star(r=20, c=GOLD2):
    return P(poly([(sin(i*pi/4)*(r if i % 2 == 0 else r*.36), -cos(i*pi/4)*(r if i % 2 == 0 else r*.36)) for i in range(8)]), c, 2.4)
def tiles(cx, cy, r0, r1, rows, size, cols, rng, a0=0, a1=2*pi, gap=2.4):
    """一圈圈的小玻璃"""
    s = ''; h = (r1-r0)/rows
    for j in range(rows):
        r = r0+j*h; n = max(8, int((a1-a0)*(r+h/2)/size))
        for i in range(n):
            a, b = [a0+(a1-a0)*(i+(j % 2)*.5+k)/n for k in (0, 1)]
            g = gap/2/(r+h/2); a += g; b -= g
            q = [(cx+R*cos(t), cy+R*sin(t)) for R, t in ((r+gap/2, a), (r+h-gap/2, a), (r+h-gap/2, b), (r+gap/2, b))]
            c = cols(j/max(1, rows-1), i/n); s += P(poly(q), mix(c, ('#ffffff', '#3a2418')[rng.random() < .5], rng.random()*.13))
    return s
def halo(cx, cy, r, band, inner, motif, n, rng):
    s = f'<circle cx="{cx}" cy="{cy}" r="{r+13}" fill="{INK}"/><circle cx="{cx}" cy="{cy}" r="{r+10}" fill="{GOLD}"/><circle cx="{cx}" cy="{cy}" r="{r+1}" fill="{INK}"/><circle cx="{cx}" cy="{cy}" r="{r-1}" fill="{GOLD}"/>'
    s += tiles(cx, cy, r-62, r, 5, 15, lambda t, u: band[0] if t in (0, 1) else band[1], rng)
    for i in range(n): s += T(motif, cx+(r-31)*sin(2*pi*(i+.5)/n), cy-(r-31)*cos(2*pi*(i+.5)/n), 360*(i+.5)/n)
    s += f'<circle cx="{cx}" cy="{cy}" r="{r-62}" fill="{INK}"/><circle cx="{cx}" cy="{cy}" r="{r-66}" fill="{GOLD2}"/><circle cx="{cx}" cy="{cy}" r="{r-73}" fill="{INK}"/><circle cx="{cx}" cy="{cy}" r="{r-75}" fill="{GOLD}"/>'
    return s+tiles(cx, cy, 6, r-75, 11, 19, lambda t, u: mix(inner[0], inner[1], t), rng, gap=2.2)
# 舊牌背景黏在動物身上的碎片：（左、右、上、下，佔動物外框的比例）裡面的淺色片拿掉
DROP = dict(emperor=(0, .15, .1, .45), world=(.16, .4, 0, .46))
for _k, (_a, _b, _c, _d) in DROP.items():
    _q = np.concatenate([np.array(p).reshape(-1, 2) for p, _ in A[_k]]); _l, _h = _q.min(0), _q.max(0)
    A[_k] = [(p, c) for p, c in A[_k] if not (lambda m, l: _a <= m[0] <= _b and _c <= m[1] <= _d and l > 165)((np.array(p).reshape(-1, 2).mean(0)-_l)/(_h-_l), sum(int(c[i:i+2], 16)*w for i, w in ((1, .3), (3, .59), (5, .11))))]
def animal(key, cx, foot, height, warm, k=.2, ink=9):
    ps = [np.array(p).reshape(-1, 2) for p, _ in A[key]]; al = np.concatenate(ps); lo, hi = al.min(0), al.max(0)
    z = height/(hi[1]-lo[1]); m = (lo+hi)/2; ps = [(p-m)*z+[cx, foot-height/2] for p in ps]
    d = ''.join(poly(p) for p in ps)
    return P(d, INK, ink+17)+P(d, GOLD, ink+9, GOLD)+''.join(P(poly(p), mix(c, warm, k), 9, mix(c, warm, k)) for p, (_, c) in zip(ps, A[key]))+''.join(P(poly(p), mix(c, warm, k), .5, mix(mix(c, warm, k), INK, .2)) for p, (_, c) in zip(ps, A[key]))
def flow(cols):
    """一束像長髮的線：頭尾收成一束、中間散開，尾端一起捲成一個卷"""
    p = bez([(350, 1052), (200, 1010), (112, 900), (142, 760), (92, 610), (84, 440), (134, 288), (222, 212), (292, 236), (286, 296), (240, 300), (234, 264), (258, 258)], 260)
    d = np.gradient(p, axis=0); n = np.stack([-d[:, 1], d[:, 0]], 1)/(np.hypot(*d.T)[:, None]+1e-6)
    for _ in range(12): n[1:-1] = (n[:-2]+n[1:-1]*2+n[2:])/4
    t = np.linspace(0, 1, len(p)); s = ''
    for i in (0, 6, 1, 5, 2, 4, 3):
        o = (i-3)*(np.sin(pi*np.clip(t/.74, 0, 1))**1.2*10.5+.6)+np.sin(t*9+i*1.9)*3.5*np.sin(pi*np.clip(t/.74, 0, 1)); q = p+n*o[:, None]
        w = ((3.2+3.6*np.sin(pi*np.clip(t*.95+.05, 0, 1)))*(1.35 if i == 3 else 1))[:, None]/2
        s += P(poly(np.concatenate([q+n*w, (q-n*w)[::-1]])), cols[i % len(cols)], 1.8)
    return s
ARCH = 'M50 1040L50 352C50 160 186 54 360 54C534 54 670 160 670 352L670 1040Z'
def card(num, name, scene, front, corner, rng, plate, tone):
    """四層：景、光環、主角、金框"""
    sc, ring = scene; H = f'<svg xmlns="http://www.w3.org/2000/svg" width="720" height="1200" viewBox="0 0 720 1200"><defs><clipPath id="a"><path d="{ARCH}"/></clipPath><mask id="m"><rect width="720" height="1200" rx="30" fill="#fff"/><path d="{ARCH}" fill="#000"/></mask></defs>'
    fr = f'<g mask="url(#m)"><rect width="720" height="1200" fill="{GOLD}"/><rect x="9" y="9" width="702" height="1182" rx="23" fill="{IVORY}" stroke="{INK}" stroke-width="3"/>'
    fr += f'<clipPath id="k"><path d="M26 26H694V1060H26Z"/></clipPath><g clip-path="url(#k)"><rect x="26" y="26" width="668" height="1034" fill="{GOLD}"/>'+tiles(360, 380, 300, 520, 13, 18, lambda t, u: mix(tone, GOLD2, .15+.5*t), rng, pi, 2*pi)+''.join(P(f'M{x+1.2} {380+17*j+1.2}h{9.6}v14.6h-9.6Z', mix(mix(tone, GOLD2, .15+.2*(j%3)/2), '#3a2418', rng.random()*.18)) for j in range(41) for x in (26, 38, 670, 682))+'</g>'
    fr += P('M26 1174V26H694V1174Z', w=3)+P(ARCH, INK, 26)+P(ARCH, GOLD, 19, GOLD)+'</g>'+P(ARCH, w=4)+T(corner, 92, 104, -45)+T(corner, 628, 104, 45)
    whip = ribbon([(30, 1064), (44, 960), (31, 860), (45, 760), (33, 660), (42, 560), (34, 470)], 9, 3, GOLD, 2.2)+ribbon([(34, 420), (40, 330), (78, 236), (150, 160), (196, 172), (190, 206), (166, 200)], 4, 9, GOLD, 2.2)+ribbon([(60, 262), (44, 200), (58, 160), (84, 166), (80, 188)], 8, 3, GOLD, 2.2)
    fr += both(whip)
    fr += P('M26 1062C120 1040 220 1062 360 1048C500 1062 600 1040 694 1062V1174H26Z', plate, 4)+P('M40 1076C130 1056 220 1077 360 1063C500 1077 590 1056 680 1076V1160H40Z', w=2, s=GOLD2)
    fr += f'<text x="360" y="1138" text-anchor="middle" font-family="Herculanum" font-size="{min(58, 760/len(name)):.0f}" letter-spacing="2" fill="{GOLD2}">{name}</text>'
    fr += f'<circle cx="360" cy="50" r="37" fill="{IVORY}" stroke="{INK}" stroke-width="4"/><circle cx="360" cy="50" r="30" fill="none" stroke="{GOLD}" stroke-width="3"/><text x="360" y="62" text-anchor="middle" font-family="Herculanum" font-size="{33 if len(num) < 4 else 25 if len(num) < 5 else 21}" fill="{INK}">{num}</text>'
    an, vine = front; cut = '<clipPath id="r"><rect width="720" height="1200" rx="30"/></clipPath>'
    return [H+f'<g clip-path="url(#a)">{sc}</g></svg>', H+f'<g clip-path="url(#a)">{ring}</g></svg>', H+f'<g clip-path="url(#a)">{an}</g></svg>', H+fr+'</svg>', H+cut+f'<g clip-path="url(#r)">{vine}</g></svg>']
def both(s): return s+f'<g transform="translate(720 0) scale(-1 1)">{s}</g>'
def fox():
    rng = np.random.default_rng(2); sc = f'<rect width="720" height="1100" fill="#dcb98a"/>'
    for y, c, k in ((560, '#c98f6a', 0), (660, '#a9715a', 2), (770, '#7c5a50', 4)):
        p = bez([(-20, y+20*sin(k)), (150, y-46), (330, y+22), (520, y-40), (740, y+14)]); sc += P(poly([*p, (740, 1100), (-20, 1100)]), c, 4)
    ring = halo(360, 392, 292, ('#7d3a35', '#a9553f'), ('#fff0c4', '#eeb04f'), star(23), 16, rng)+both(flow((GOLD, '#8d3f35', GOLD2, '#d98a55')))
    # 柱狀玄武岩
    for i, x in enumerate(range(40, 690, 80)):
        t = 930+[34, 10, 26, 0, 0, 6, 22, 8, 30][i % 9]
        sc += P(poly([(x, t), (x+80, t), (x+80, 1100), (x, 1100)]), ('#5b5a5c', '#6d6a68')[i % 2], 4)+P(poly([(x, t), (x+18, t-15), (x+62, t-15), (x+80, t), (x+62, t+13), (x+18, t+13)]), '#a59c8b', 4)
    v = ribbon([(86, 1060), (60, 900), (98, 760), (92, 610)], 13, 8, '#7f8a55')+ribbon([(120, 1060), (150, 940), (128, 830), (160, 742)], 12, 7, '#7f8a55')
    v += ribbon([(60, 1050), (26, 900), (30, 780), (66, 700), (100, 730), (84, 764), (64, 748)], 15, 4, '#96a06a')
    v += T(spider(), 92, 612, -4, .82)+T(spider(), 162, 744, 10, .78)
    return card('I', 'The Magician', (sc, ring), (animal('magician', 360, 1012, 640, '#b5562f', .22), both(v)), T(spider(), 0, 26, 0, .5), rng, '#6b2f2c', '#8d4238')
def swans():
    rng = np.random.default_rng(4); sc = '<rect width="720" height="1100" fill="#c9d3bd"/>'
    for y, c in ((520, '#a9bda9'), (590, '#86a398')):
        p = bez([(-20, y), (150, y-60), (340, y+10), (540, y-50), (740, y)]); sc += P(poly([*p, (740, 1100), (-20, 1100)]), c, 4)
    ring = halo(360, 400, 292, ('#48706c', '#6d9488'), ('#fff3d2', '#efb9a0'), T(lily(), 0, 18, 0, .42), 14, rng)+both(flow((GOLD, '#5f8c7d', GOLD2, '#e8c9b0')))
    sc += P('M-10 760H730V1100H-10Z', '#5f8c8a', 4)
    for i in range(11):
        y = 792+i*27; sc += ribbon([(-20, y), (130, y-12), (280, y+9), (430, y-10), (580, y+8), (740, y-6)], 3+i*.7, 3+i*.7, ('#8fb5a9', '#d8dfc4')[i % 2], 0)
    pad = lambda x, y, k: T(P('M0 0L62 -13C40 -34 -50 -36 -72 -6C-84 26 60 34 74 8Z', '#7f9a62', 3.4)+''.join(P(f'M0 0L{a} {b}', w=1.6) for a, b in ((-60, -10), (-40, 17), (10, 21), (-20, -26), (48, 17))), x, y, 0, k)
    v = pad(96, 985, 1.25)+pad(218, 1030, 1.05)+T(lily(), 120, 1006, -6, 1.12)+T(lily('#f3d3c5', '#e29c8c'), 236, 1040, 8, .74)
    v += ribbon([(34, 960), (22, 820), (66, 700), (32, 600), (50, 520), (92, 520), (92, 560), (66, 556)], 14, 4, '#8fa56f')+T(leaf(120, 30, '#8fa56f'), 34, 850, 34)+T(leaf(104, 26, '#7f9a62'), 52, 690, 40)
    return card('VI', 'The Lovers', (sc, ring), (animal('lovers', 360, 1000, 590, '#fff2dc', .42), both(v)), T(lily(), 0, 24, 0, .66), rng, '#2f5654', '#5c8379')
def cup():
    rng = np.random.default_rng(6); sc = '<rect width="720" height="1100" fill="#e7c9a4"/>'
    ring = halo(360, 392, 292, ('#2f5f6b', '#5c8f93'), ('#fff3d0', '#f0bd86'), T(shell(), 0, 23, 0, .48), 14, rng)
    wave = lambda y, c, k, o: ''.join(P(f'M{x-20} 1110V{y+40}C{x+10} {y-30} {x+80} {y-60} {x+126} {y-14}C{x+140} {y+16} {x+104} {y+36} {x+88} {y+12}C{x+80} {y+44} {x+130} {y+60} {x+170} {y+36}V1110Z', c)+P(f'M{x-20} {y+40}C{x+10} {y-30} {x+80} {y-60} {x+126} {y-14}C{x+140} {y+16} {x+104} {y+36} {x+88} {y+12}C{x+80} {y+44} {x+130} {y+60} {x+170} {y+36}', w=4)+P(f'M{x+8} {y+34}C{x+30} {y-14} {x+82} {y-38} {x+112} {y-8}', w=7, s='#f4ead0') for x in range(-150+o, 760, 150))
    sc += wave(770, '#8fb3a7', 1, 40)+wave(850, '#5c8f93', 1, -30)+wave(935, '#2f6b78', 1, 20)
    g = ''
    # 水從杯裡滿出來，像頭髮一樣流下去
    for i, (a, b, w) in enumerate(((250, 130, 30), (212, 80, 24), (180, 150, 18), (150, 60, 14))):
        g += ribbon([(360-60, 452), (360-a*.74, 470), (360-a, 610), (360-a+40, 760), (360-b-50, 900), (360-b-110, 1010)], w, 8, ('#5c8f93', '#a9cbbb', '#2f6b78', '#e9ecd2')[i])
    g = both(g)
    c = P('M214 440C214 640 290 700 334 726C340 790 336 850 330 884C300 912 256 922 244 950H476C464 922 420 912 390 884C384 850 380 790 386 726C430 700 506 640 506 440Z', GOLD, 8)
    c += P('M236 470C240 630 304 690 346 716C350 800 346 850 342 890C320 916 290 926 276 940H330C350 800 352 740 356 716C300 670 270 600 268 470Z', GOLD2)
    c += f'<ellipse cx="360" cy="440" rx="146" ry="34" fill="#8a5b28" stroke="{INK}" stroke-width="7"/><ellipse cx="360" cy="444" rx="126" ry="23" fill="#a9cbbb" stroke="{INK}" stroke-width="3"/>'
    c += T(shell('#f4dcb4', '#c9785c'), 360, 640, 0, 1.2)+f'<ellipse cx="360" cy="792" rx="40" ry="17" fill="#c9785c" stroke="{INK}" stroke-width="5"/>'
    v = T(shell(), 96, 1040, -16, .95)+T(shell('#f1dcc0', '#b9685a'), 186, 1054, 12, .66)
    v += ribbon([(36, 1000), (20, 860), (58, 740), (30, 640), (44, 556), (90, 550), (96, 592), (66, 592)], 15, 4, '#c9785c')+T(leaf(112, 26, '#c98a6a'), 26, 880, 36)+T(leaf(96, 23, '#d9a07c'), 48, 740, 40)
    return card('I', 'Ace of Cups', (sc, ring), (g+c, both(v)), T(shell(), 0, 30, 0, .66), rng, '#214b57', '#4d7f86')
def back():
    rng = np.random.default_rng(8); N, N2 = '#101c4a', '#24397c'
    H = '<svg xmlns="http://www.w3.org/2000/svg" width="720" height="1200" viewBox="0 0 720 1200"><defs><clipPath id="r"><rect width="720" height="1200" rx="30"/></clipPath><clipPath id="o"><rect x="44" y="44" width="632" height="1112" rx="14"/></clipPath></defs><g clip-path="url(#r)">'
    turn = lambda q: q+f'<g transform="rotate(180 360 600)">{q}</g>'
    base = f'<rect width="720" height="1200" fill="{GOLD}"/><g clip-path="url(#o)"><rect width="720" height="1200" fill="{GOLD}"/>'+tiles(360, 600, 60, 700, 32, 27, lambda t, u: mix(N2, N, min(1, t*1.5)), rng, gap=1.5)+'</g>'
    ring = halo(360, 600, 236, (N, '#2c4a8c'), ('#f3dfae', '#3f63a8'), star(20), 16, rng)
    # 菊石：地科的螺旋，剛好也是慕夏的線
    t = np.linspace(0, 1, 150); R = 118*np.exp(-2.5*t); a = -pi/2+t*2*pi*2.6
    c = np.stack([R*np.cos(a), R*np.sin(a)], 1); w = R*.4; nn = np.stack([np.cos(a), np.sin(a)], 1)
    am = P(poly(np.concatenate([c+nn*w[:, None], (c-nn*w[:, None])[::-1]])), GOLD, 4)+''.join(P(f'M{f(*(c[i]-nn[i]*w[i]*.9))}Q{f(*(c[i]+nn[min(i+3,149)]*0))} {f(*(c[min(i+2,149)]+nn[min(i+2,149)]*w[i]*.9))}', w=2.4) for i in range(2, 128, 4))
    v = ribbon([(360, 1130), (300, 1080), (200, 1096), (110, 1040), (84, 920), (120, 830), (176, 836), (182, 886), (148, 896)], 17, 5, GOLD, 3)+ribbon([(110, 1040), (66, 960), (72, 800), (60, 690), (84, 640), (108, 660), (96, 682)], 11, 4, GOLD, 3)+ribbon([(300, 1080), (240, 1020), (250, 940), (300, 910), (324, 940), (300, 960)], 12, 4, GOLD, 3)
    v += T(leaf(78, 20, GOLD), 88, 900, 38)+T(leaf(66, 17, GOLD), 70, 780, 34)+T(leaf(74, 19, GOLD), 222, 1090, 24)
    moon = P('M0 -52A52 52 0 1 0 0 52A40 40 0 1 1 0 -52Z', GOLD2, 3.4)
    top = f'<rect x="44" y="44" width="632" height="1112" rx="14" fill="none" stroke="{INK}" stroke-width="5"/><rect x="62" y="62" width="596" height="1076" rx="8" fill="none" stroke="{GOLD2}" stroke-width="4"/>'
    mid = turn(T(star(19), 360, 1078)+T(star(12), 420, 1050)+T(star(12), 300, 1050))
    return [H+x+'</g></svg>' for x in (base, ring, turn(T(am, 360, 519, 0, .49)), top, turn(both(v))+mid)]
if __name__ == '__main__':
    for k, fn in dict(back=back, magician=fox, lovers=swans, cups_1=cup).items():
        for i, x in enumerate(fn()): open(f'{k}-{i}.svg', 'w').write(x)
