"""整副 78 張：python3 deck.py <輸出資料夾> [牌…]。每張五層 svg，再由 shots.mjs 拍成圖、relief.py 打光疊起來"""
import re, sys, zlib
from card import *
from card import A
ST = '#7f8a55'
# ── 花草和小圖案（原點在花托，往上長）
def daisy(n, l, w, c, c2, mid='#7a4a26', r=20):
    return ''.join(T(petal(l, w, mix(c, '#7a3d20', .22), c2, 2.6), 0, 0, 360*(i+.5)/n) for i in range(n))+''.join(T(petal(l*.88, w, c, c2, 2.6), 0, 0, 360*i/n) for i in range(n))+f'<circle r="{r}" fill="{mid}" stroke="{INK}" stroke-width="3"/>'+''.join(f'<circle cx="{r*.62*(k/12)**.5*cos(k*2.4):.1f}" cy="{r*.62*(k/12)**.5*sin(k*2.4)*1.2:.1f}" r="2" fill="{GOLD2}"/>' for k in range(12))
def bell(c, c2):  # 鈴蘭、風鈴一類垂下來的花
    return ribbon([(0, 0), (8, -60), (46, -96), (92, -86)], 6, 3, ST, 2)+''.join(T(P('M0 0C-22 6 -24 34 -30 48Q-14 40 0 52Q14 40 30 48C24 34 22 6 0 0Z', c, 2.8)+P('M-6 8C-12 20 -12 32 -14 40', w=5, s=c2), x, y, a, k) for x, y, a, k in ((14, -62, 14, .72), (48, -92, 6, .86), (90, -84, -4, 1)))
def wheat(c='#d6a64a', c2='#f0d592'):
    return ribbon([(0, 0), (3, -60), (0, -150)], 5, 3, c, 2)+''.join(T(petal(34, 11, c, c2, 2), 0, -34-j*17, s*34) for j in range(7) for s in (-1, 1))+T(petal(38, 11, c, c2, 2), 0, -150)
def fan(c='#e0aa3e', c2='#f3d58a'):  # 銀杏
    return ribbon([(0, 0), (4, -30), (0, -52)], 5, 4, c, 2)+P('M0 -48C-40 -64 -72 -100 -70 -126C-44 -140 -16 -134 -4 -118L0 -92L4 -118C16 -134 44 -140 70 -126C72 -100 40 -64 0 -48Z', c, 3)+''.join(P(f'M0 -52L{x} {-122+abs(x)*.06:.0f}', w=1.8, s=c2) for x in (-56, -40, -24, 24, 40, 56))
def coral(c='#c9604e', c2='#e79a80'):
    return ''.join(ribbon(q, w, 7, c, 3) for q, w in (([(0, 10), (-6, -50), (8, -104), (-4, -160)], 17), ([(-2, -40), (-34, -74), (-40, -124)], 11), ([(2, -66), (36, -96), (40, -142)], 11), ([(-37, -92), (-62, -112), (-66, -140)], 8), ([(38, -110), (62, -122), (68, -150)], 8)))+P('M-2 0C-8 -50 4 -100 -4 -150', w=3, s=c2)
def kelp(c='#7d8a3c', c2='#a7b05e'):
    return ribbon([(0, 0), (14, -50), (-10, -110), (8, -176)], 8, 4, c, 2.6)+''.join(T(leaf(58, 12, (c, c2)[j % 2], 2.4), (9, -2, -8, 2, 6)[j], -26-j*32, (-1)**j*52) for j in range(5))
def crystal(c='#9fb6cf', c2='#e4edf2', d='#64809f'):
    return ''.join(T(P(f'M{-w} 0V{-h}L0 {-h-w*1.5}L{w} {-h}V0Z', c, 3)+P(f'M{-w} 0V{-h}L{-w*.2} {-h+w*.5}V0Z', c2)+P(f'M{w} 0V{-h}L{w*.35} {-h+w*.5}V0Z', d)+P(f'M{-w} {-h}L{-w*.2} {-h+w*.5}L{w*.35} {-h+w*.5}L{w} {-h}', w=1.8), x, 0, a) for x, a, w, h in ((-26, -30, 13, 62), (28, 28, 14, 70), (-10, -10, 16, 104), (12, 9, 13, 84)))
def snow(c='#f2f4ee'):
    return ''.join(T(ribbon([(0, 0), (0, -24), (0, -50)], 6, 5, c, 1.8)+ribbon([(0, -26), (-10, -36), (-16, -44)], 5, 4, c, 1.8)+ribbon([(0, -26), (10, -36), (16, -44)], 5, 4, c, 1.8), 0, 0, a*60) for a in range(6))
def feather(c='#dfe5ee', c2='#8ea3bf'):
    return P('M0 0C-34 -40 -30 -120 6 -160C34 -120 30 -40 0 0Z', c, 3)+''.join(P(f'M0 {-16-i*17}L{s*(18-abs(i-3)*1.8):.0f} {-32-i*17}', w=2, s=c2) for i in range(7) for s in (-1, 1))+P('M0 14C-3 -50 0 -110 6 -156', w=3)
def flame(c='#d9552e', c2='#f0a03c', c3='#ffe6a0'):
    d = 'M0 0C-40 -8 -46 -52 -22 -84C-20 -64 -10 -60 -8 -72C-10 -104 6 -128 22 -148C18 -116 48 -92 42 -50C40 -22 24 -4 0 0Z'
    return P(d, c, 3)+T(P(d, c2), 0, -3, 0, .7)+T(P(d, c3), 0, -5, 0, .4)
def cloud(c='#e8e6ea', c2='#b9bed2'):
    return P('M-70 0C-96 -4 -92 -40 -60 -38C-58 -74 -10 -80 4 -52C26 -74 66 -58 58 -30C88 -34 94 0 66 2Z', c, 3)+P('M-58 -10C-40 -34 -8 -34 -2 -12M10 -20C24 -40 48 -36 50 -14', w=3.4, s=c2)
def sprig(c='#6f8a52', c2='#94a86c'):
    return ribbon([(0, 0), (8, -60), (-4, -130)], 6, 3, c, 2)+''.join(T(leaf(48, 14, (c, c2)[j % 2], 2.4), 3, -18-j*24, (-1)**j*(56-j*4)) for j in range(5))+T(leaf(50, 14, c2, 2.4), -4, -126)
def pine(): return ribbon([(0, 0), (4, -60), (0, -140)], 7, 3, '#6b4a30', 2)+''.join(T(ribbon([(0, 0), (0, -22), (3, -42)], 5, 1.6, '#4f7058', 1.4), 2, -12-j*13, s*48) for j in range(10) for s in (-1, 1))
sword_i = lambda: T(sword(150), 0, 10)
def sword(l):
    b = l*.72; w = l*.035
    return P(f'M{-w} {-l*.24}L{-w*.8} {-l*.92}L0 {-l}L{w*.8} {-l*.92}L{w} {-l*.24}Z', '#c4d0de', 3)+P(f'M0 {-l*.24}V{-l}L{w*.8} {-l*.92}L{w} {-l*.24}Z', '#7d91ad')+P(f'M{-l*.13} {-l*.29}Q{-l*.06} {-l*.21} 0 {-l*.22}Q{l*.06} {-l*.21} {l*.13} {-l*.29}Q{l*.1} {-l*.18} 0 {-l*.185}Q{-l*.1} {-l*.18} {-l*.13} {-l*.29}Z', GOLD, 3)+P(f'M{-w*.55} {-l*.19}H{w*.55}V{-l*.05}H{-w*.55}Z', '#7a3440', 3)+f'<circle cy="{-l*.03:.1f}" r="{l*.028:.1f}" fill="{GOLD2}" stroke="{INK}" stroke-width="3"/>'
def torch(l):
    return ribbon([(0, 0), (l*.012, -l*.35), (0, -l*.76)], l*.03, l*.05, '#7d4a30', 3)+''.join(P(f'M{-l*.028} {-l*y}H{l*.028}V{-l*(y+.025)}H{-l*.028}Z', GOLD, 2.4) for y in (.12, .44))+P(f'M{-l*.05} {-l*.82}H{l*.05}L{l*.028} {-l*.73}H{-l*.028}Z', GOLD, 3)+T(flame(), 0, -l*.8, 0, l/690)
def coin(r):
    return f'<circle r="{r}" fill="{GOLD}" stroke="{INK}" stroke-width="{max(2.6, r*.05):.1f}"/><circle r="{r*.8:.1f}" fill="#8a3b2c" stroke="{INK}" stroke-width="2.4"/>'+''.join(f'<circle cx="{r*.9*sin(i*pi/8):.1f}" cy="{r*.9*cos(i*pi/8):.1f}" r="{r*.045:.1f}" fill="{INK}"/>' for i in range(16))+P(poly([(sin(i*pi/5)*r*(.72 if i % 2 == 0 else .3), -cos(i*pi/5)*r*(.72 if i % 2 == 0 else .3)) for i in range(10)]), GOLD2, 2.6)
def goblet():  # 高 510，杯腳在原點
    return T(P('M214 440C214 640 290 700 334 726C340 790 336 850 330 884C300 912 256 922 244 950H476C464 922 420 912 390 884C384 850 380 790 386 726C430 700 506 640 506 440Z', GOLD, 8)+P('M236 470C240 630 304 690 346 716C350 800 346 850 342 890C320 916 290 926 276 940H330C350 800 352 740 356 716C300 670 270 600 268 470Z', GOLD2)+f'<ellipse cx="360" cy="440" rx="146" ry="34" fill="#8a5b28" stroke="{INK}" stroke-width="7"/><ellipse cx="360" cy="444" rx="126" ry="23" fill="#a9cbbb" stroke="{INK}" stroke-width="3"/>'+T(shell('#f4dcb4', '#c9785c'), 360, 640, 0, 1.2)+f'<ellipse cx="360" cy="792" rx="40" ry="17" fill="#c9785c" stroke="{INK}" stroke-width="5"/>', -360, -950)
# ── 景
def band(y, c, amp=46, ph=0, w=4): return P(poly([*bez([(-20, y+amp*.3), (150, y-amp*cos(ph)), (340, y+amp*.4), (530, y-amp*.8*cos(ph+1)), (740, y)]), (740, 1100), (-20, 1100)]), c, w)
def hills(sky, cs): return f'<rect width="720" height="1100" fill="{sky}"/>'+''.join(band(590+i*105, c, 52-i*8, i*1.3) for i, c in enumerate(cs))
def peaks(sky, cs, cap='#f0ede2'):
    s = f'<rect width="720" height="1100" fill="{sky}"/>'
    for x, y, w in ((130, 600, 260), (600, 570, 280), (360, 680, 300)): s += P(f'M{x-w} 1100L{x} {y}L{x+w} 1100Z', cs[0], 4)+P(f'M{x-w*.2} {y+w*.385:.0f}L{x} {y}L{x+w*.2} {y+w*.385:.0f}L{x+w*.08} {y+w*.3:.0f}L{x} {y+w*.42:.0f}L{x-w*.08} {y+w*.3:.0f}Z', cap, 3)
    return s+''.join(band(860+i*90, c, 26, i) for i, c in enumerate(cs[1:]))
def lines(y0, n, c, c2): return ''.join(ribbon([(-20, y0+i*27), (130, y0+i*27-12), (280, y0+i*27+9), (430, y0+i*27-10), (580, y0+i*27+8), (740, y0+i*27-6)], 3+i*.7, 3+i*.7, (c, c2)[i % 2], 0) for i in range(n))
def lake(sky, far, w, c, c2, y=760): return hills(sky, far)+P(f'M-10 {y}H730V1100H-10Z', w, 4)+lines(y+32, 11, c, c2)
def waves(sky, cs): return f'<rect width="720" height="1100" fill="{sky}"/>'+''.join(''.join(P(f'M{x-20} 1110V{y+40}C{x+10} {y-30} {x+80} {y-60} {x+126} {y-14}C{x+140} {y+16} {x+104} {y+36} {x+88} {y+12}C{x+80} {y+44} {x+130} {y+60} {x+170} {y+36}V1110Z', c)+P(f'M{x-20} {y+40}C{x+10} {y-30} {x+80} {y-60} {x+126} {y-14}C{x+140} {y+16} {x+104} {y+36} {x+88} {y+12}C{x+80} {y+44} {x+130} {y+60} {x+170} {y+36}', w=4)+P(f'M{x+8} {y+34}C{x+30} {y-14} {x+82} {y-38} {x+112} {y-8}', w=6, s='#f4ead0') for x in range(-150+o, 760, 150)) for y, c, o in zip((770, 850, 935), cs, (40, -30, 20)))
def deep(cs, floor):  # 海裡：一道道光、海床
    s = f'<rect width="720" height="1100" fill="{cs[0]}"/>'+''.join(P(f'M{x} 0L{x+60} 0L{x*1.25-60} 1100L{x*1.25-190} 1100Z', cs[1]) for x in range(20, 760, 130))
    return s+band(880, cs[2], 34, 1)+band(970, floor, 24, 2)+''.join(f'<circle cx="{x}" cy="{y}" r="{r}" fill="none" stroke="{cs[3]}" stroke-width="4"/>' for x, y, r in ((92, 720, 13), (120, 670, 8), (620, 760, 15), (600, 700, 9), (648, 664, 7)))
def rock(cs): return ''.join(P(poly([(x, t), (x+80, t), (x+80, 1100), (x, 1100)]), cs[i % 2], 4)+P(poly([(x, t), (x+18, t-15), (x+62, t-15), (x+80, t), (x+62, t+13), (x+18, t+13)]), cs[2], 4) for i, x in enumerate(range(40, 690, 80)) for t in [930+[34, 10, 26, 0, 0, 6, 22, 8, 30][i % 9]])
def vine(fl, k=1, stem=ST, tall=True, low=None):
    v = ''
    if tall:
        v = ribbon([(86, 1060), (60, 900), (98, 760), (92, 640)], 13, 8, stem)+ribbon([(120, 1060), (150, 940), (128, 850), (156, 772)], 12, 7, stem)+ribbon([(60, 1050), (26, 900), (30, 780), (66, 700), (100, 730), (84, 764), (64, 748)], 15, 4, mix(stem, '#ffffff', .15))
        v += T(leaf(96, 24, stem), 74, 880, -34)+T(leaf(84, 21, mix(stem, '#ffffff', .15)), 138, 930, 38)+T(fl, 92, 642, -6, k)+T(fl, 158, 774, 10, k*.78)
    else:
        v = ribbon([(34, 960), (22, 820), (66, 700), (32, 600), (50, 520), (92, 520), (92, 560), (66, 556)], 14, 4, stem)+T(leaf(120, 30, stem), 34, 850, 34)+T(leaf(104, 26, mix(stem, '#ffffff', .15)), 52, 690, 40)+T(fl, 112, 1046, -10, k*1.25)+T(fl, 218, 1056, 9, k*.85)
    return v+(low or '')
def fit(key, mode, warm, k, h=620, w=560, cx=360):
    al = np.concatenate([np.array(p).reshape(-1, 2) for p, _ in A[key]]); lo, hi = al.min(0), al.max(0); W, H = hi-lo; h = min(h, w*H/W); return animal(key, cx, 1012 if mode == 'land' else mode+h/2, h, warm, k)
CREAM = '#fff0cc'
def make(key, num, name, sc, band_, inner, plate, tone, motif, mk, n, fl, anim, cols, corner=None, ck=.5, extra='', **v):
    rng = np.random.default_rng(zlib.crc32(key.encode())); ring = halo(360, 396, 292, band_, inner, T(motif, 0, v.pop('dy', 18), 0, mk), n, rng)+extra+both(flow(cols))
    return card(num, name, (sc, ring), (anim, both(vine(fl, **v))), T(corner or fl, 0, 26, 0, ck), rng, plate, tone)
B = {  # 光環、名牌、角落的配色：深、中、名牌、角
    'brick': (('#7d3a35', '#a9553f'), '#6b2f2c', '#8d4238'), 'teal': (('#2f5f6b', '#5c8f93'), '#214b57', '#4d7f86'), 'green': (('#3f5f42', '#6f8f5c'), '#2f4a35', '#5f7d52'), 'navy': (('#243463', '#4a62a0'), '#1c2850', '#3b4f86'),
    'plum': (('#4b2f55', '#7c5584'), '#3b2446', '#6a4672'), 'ochre': (('#8a5a22', '#c08a3c'), '#6b4319', '#a3742f'), 'steel': (('#4a5c78', '#8195b0'), '#37465f', '#66799a'), 'rose': (('#8a4752', '#c07f7c'), '#6b3340', '#a5616a'), 'ink': (('#26243c', '#4e4668'), '#1d1b30', '#3f3856')}
def col(b): return dict(zip(('band_', 'plate', 'tone'), B[b]))
def majors():
    sun = daisy(14, 74, 13, '#e6a52f', '#f7d77f', '#5d3519', 27); edel = daisy(9, 62, 13, '#f1eee0', '#ffffff', '#d3a63c', 13); pop = daisy(6, 66, 30, '#c94f36', '#ea8a62', '#2c2024', 15); blue = daisy(8, 62, 17, '#5f7fb8', '#b9cbe6', '#e2b84d', 12); vio = daisy(6, 62, 21, '#8a62a0', '#cbaed6', '#e2b84d', 11)
    M = {}
    M['fool'] = make('fool', '0', 'The Fool', waves('#f0cda2', ('#8fb3a7', '#5c8f93', '#2f6b78')), inner=(CREAM, '#f0b27c'), motif=shell(), mk=.46, n=14, fl=kelp(), anim=fit('fool', 'land', '#b5764a', .15, 600, 470), cols=(GOLD, '#7d8a3c', GOLD2, '#5c8f93'), k=1, corner=kelp(), ck=.42, **col('teal'), tall=True)
    M['priestess'] = make('priestess', 'II', 'The High Priestess', deep(('#27386f', '#33488a', '#1f2c5a', '#a9b9e0'), '#172247'), inner=('#f4efdc', '#9fb1dd'), motif=T(P('M0 -52A52 52 0 1 0 0 52A40 40 0 1 1 0 -52Z', GOLD2, 4), 0, 0, 0, 1), dy=0, mk=.44, n=12, fl=coral('#8d6fa6', '#cbb3dc'), anim=fit('priestess', 610, '#cfc6ea', .3, 520, 590), cols=(GOLD, '#8fa0d4', GOLD2, '#6c78b4'), k=.86, stem='#6f86a8', **col('navy'))
    M['empress'] = make('empress', 'III', 'The Empress', hills('#e9d9a6', ('#a9b27a', '#839661', '#5f7a4c')), inner=(CREAM, '#eec06a'), motif=star(24), dy=0, mk=1, n=12, fl=wheat(), anim=fit('empress', 'land', '#a8623a', .2, 560, 590), cols=(GOLD, '#8fa05e', GOLD2, '#c98b4a'), k=1, stem='#b08a3e', **col('green'))
    M['emperor'] = make('emperor', 'IV', 'The Emperor', peaks('#e3a878', ('#8a4a42', '#6f3838', '#54292f')), inner=(CREAM, '#ee9d58'), motif=flame(), dy=26, mk=.36, n=16, fl=pop, anim=fit('emperor', 'land', '#c4662f', .15, 650), cols=(GOLD, '#a9452f', GOLD2, '#e09a58'), k=.8, **col('brick'))
    M['hierophant'] = make('hierophant', 'V', 'The Hierophant', deep(('#4f938f', '#66a9a0', '#3b7b7b', '#d8ecdc'), '#c9ab7a'), inner=(CREAM, '#a9d3bd'), motif=shell(), dy=23, mk=.46, n=14, fl=coral(), anim=fit('hierophant', 590, '#7f8f56', .18, 600, 520), cols=(GOLD, '#4f938f', GOLD2, '#c9ddb8'), k=.86, stem='#6f8f6a', **col('teal'))
    M['chariot'] = make('chariot', 'VII', 'The Chariot', hills('#f0c48a', ('#cf7c4c', '#b45f3c', '#8d432e')), inner=(CREAM, '#f0a552'), motif=star(24), dy=0, mk=1, n=16, fl=daisy(12, 60, 9, '#e2b13c', '#f6de92', '#6b4a22', 17), anim=fit('chariot', 'land', '#b9683a', .16, 680, 500), cols=(GOLD, '#b45f3c', GOLD2, '#8d9a5a'), k=.85, **col('ochre'))
    M['strength'] = make('strength', 'VIII', 'Strength', waves('#f3c9a8', ('#6d9db0', '#3f7391', '#234e70')), inner=(CREAM, '#f3ae7e'), motif=shell('#f4e4cc'), dy=23, mk=.46, n=14, fl=lily('#f3e3d0', '#e8a58c'), anim=fit('strength', 590, '#ffffff', .05, 700, 560), cols=(GOLD, '#3f7391', GOLD2, '#a9cbd6'), k=.85, stem='#5f8a7a', tall=False, corner=lily('#f3e3d0', '#e8a58c'), ck=.66, **col('navy'))
    M['hermit'] = make('hermit', 'IX', 'The Hermit', peaks('#33406f', ('#4d5f91', '#3a4a78', '#2a3760')), inner=('#fbeec8', '#8f9fce'), motif=star(24), dy=0, mk=1, n=14, fl=pine(), anim=fit('hermit', 'land', '#a87a4c', .16, 640), cols=(GOLD, '#55699f', GOLD2, '#8795bf'), k=1, stem='#5a7060', ck=.55, **col('navy'))
    M['wheel'] = make('wheel', 'X', 'Wheel of Fortune', waves('#2c3a6c', ('#4d6fa3', '#335485', '#1f3a66')), inner=('#f6eed2', '#6f86c4'), motif=star(24), dy=0, mk=1, n=20, extra=''.join(P(f'M{360+r*cos(a):.0f} {396+r*sin(a):.0f}A{r} {r} 0 0 1 {360+r*cos(a+b):.0f} {396+r*sin(a+b):.0f}', w=5, s=GOLD2) for r, a, b in ((60, .2, 1.6), (60, 3.2, 1.5), (92, 1.1, 1.5), (92, 4.1, 1.7), (124, .1, 1.1), (124, 2.4, 1.5), (124, 4.7, 1.0), (156, .9, 1.3), (156, 3.4, 1.2), (156, 5.2, .9), (188, 0, 1), (188, 2, 1.1), (188, 4.2, 1.2))), fl=shell('#cdd8ea', '#6f86b4'), anim=fit('wheel', 640, '#b9c8e2', .15, 600, 590), cols=(GOLD, '#4d6fa3', GOLD2, '#9fb5dc'), k=.9, tall=False, stem='#7f9ab0', corner=star(40), ck=.9, **col('navy'))
    M['justice'] = make('justice', 'XI', 'Justice', lake('#dbe0d6', ('#a7b8bb', '#859da6'), '#8fabb0', '#c9d9d4', '#eef0e2'), inner=('#fffaf0', '#c9d6d8'), motif=star(24), dy=0, mk=1, n=12, fl=daisy(5, 62, 25, '#c24b3e', '#ec9a86', '#e2b84d', 12), anim=fit('justice', 'land', '#fff6ea', .1, 740), cols=(GOLD, '#859da6', GOLD2, '#c9d6d8'), k=.82, **col('steel'))
    M['hanged'] = make('hanged', 'XII', 'The Hanged Man', f'<rect width="720" height="1100" fill="#6d5a94"/>'+''.join(T(crystal('#8d76b4', '#cdbde2', '#584682'), x, y, a, k) for x, y, a, k in ((90, 1060, 0, 1.6), (240, 1075, 4, 1.2), (400, 1080, -4, 1.3), (610, 1060, 0, 1.7))), inner=(CREAM, '#c3a6d8'), motif=crystal('#a98fcc', '#eadcf2', '#6a528f'), dy=22, mk=.42, n=14, fl=vio, anim=fit('hanged', 560, '#a487bd', .22, 560, 540), cols=(GOLD, '#7c62a6', GOLD2, '#b79fd2'), k=.85, stem='#7a7f62', **col('plum'))
    M['death'] = make('death', 'XIII', 'Death', hills('#b5586a', ('#7f3d5e', '#5d2d50', '#3e2042')), inner=('#ffe3a6', '#ee8648'), motif=edel, dy=0, mk=.4, n=14, fl=edel, anim=fit('death', 'land', '#7d78b0', .12, 620), cols=(GOLD, '#7f3d5e', GOLD2, '#c9707a'), k=.95, stem='#6f7a58', **col('ink'))
    rb = ('#b8503f', '#d98a4a', '#e6c25c', '#7fa268', '#4d86a0')
    M['temperance'] = make('temperance', 'XIV', 'Temperance', waves('#cfe2d2', ('#7fb9ae', '#4f9896', '#2f7480')), inner=(CREAM, '#a9d6c9'), motif=star(20), dy=0, mk=1, n=14, extra=''.join(f'<circle cx="360" cy="396" r="{224-i*11}" fill="none" stroke="{c}" stroke-width="10"/><circle cx="360" cy="396" r="{218.5-i*11}" fill="none" stroke="{GOLD}" stroke-width="2.4"/>' for i, c in enumerate(rb)), fl=lily('#e9f0e2', '#a7cfc0'), anim=fit('temperance', 610, '#a9cfd0', .14, 680, 560), cols=(GOLD, '#4f9896', GOLD2, '#a9d6c9'), k=.85, tall=False, stem='#6f9a7a', ck=.66, **col('teal'))
    chain = lambda: ''.join(T(f'<ellipse rx="{(13, 6)[i%2]}" ry="21" fill="none" stroke="{INK}" stroke-width="12"/><ellipse rx="{(13, 6)[i%2]}" ry="21" fill="none" stroke="{GOLD}" stroke-width="6.5"/>', 96+i*i*1.1, 560+i*34, -6-i*2) for i in range(11))
    M['devil'] = make('devil', 'XV', 'The Devil', deep(('#3a2844', '#4a3052', '#2c1d38', '#b98aa0'), '#1f1429'), inner=('#ffd9a0', '#c25a48'), motif=flame(), dy=26, mk=.36, n=16, fl=coral('#8d2f3a', '#d0716a'), anim=fit('devil', 'land', '#c2503f', .2, 660, 580)+both(chain()), cols=(GOLD, '#7d2f3c', GOLD2, '#b9554e'), k=.86, stem='#6b4a52', **col('ink'))
    bolt = P('M150 40L236 210L190 226L292 408L222 392L268 560L120 330L190 338L96 176L150 178Z', GOLD2, 6)
    M['tower'] = make('tower', 'XVI', 'The Tower', hills('#4a4266', ('#5d4a70', '#46385c', '#322848'))+rock(('#6a5a72', '#574a64', '#a08fa2')), inner=('#ffe6ae', '#a87a9c'), motif=star(24), dy=0, mk=1, n=12, extra=T(bolt, 60, 60, 0, .92)+T(bolt, 600, 130, 0, .8, -1), fl=flame(), anim=fit('tower', 'land', '#e0c79a', .16, 600, 540), cols=(GOLD, '#6a5480', GOLD2, '#b98a9a'), k=.7, stem='#7a5a4a', **col('plum'))
    aur = ''.join(ribbon([(-10, 560-i*26), (160, 470-i*30), (360, 540-i*22), (560, 440-i*30), (740, 520-i*26)], 26, 20, ('#5fae9a', '#8fd0b0', '#5a8fb0', '#7a7fc0')[i], 0) for i in range(4))
    M['star'] = make('star', 'XVII', 'The Star', peaks('#26356a', ('#5a78a8', '#c3d3e0', '#e9eef0'))+aur, inner=('#fdf6da', '#8fc7bd'), motif=star(25), dy=0, mk=1, n=16, extra=T(star(150), 360, 300)+T(star(66, GOLD), 360, 300, 45), fl=snow(), anim=fit('star', 'land', '#e6e9ee', .08, 640), cols=(GOLD, '#5fae9a', GOLD2, '#7a8fc4'), k=1, stem='#8fb0c0', corner=snow(), ck=.8, **col('navy'))
    M['moon'] = make('moon', 'XVIII', 'The Moon', lake('#2a3260', ('#3f4b80', '#323c6c'), '#26305c', '#5a69a0', '#aeb8dc'), inner=('#fffbe8', '#e6dfc0'), motif=T(P('M0 -52A52 52 0 1 0 0 52A40 40 0 1 1 0 -52Z', GOLD2, 4), 0, 0, 0, 1), dy=0, mk=.44, n=14, extra=''.join(f'<ellipse cx="{x}" cy="{y}" rx="{r}" ry="{r*.8:.0f}" fill="#d6cda8" opacity=".75"/>' for x, y, r in ((290, 290, 34), (430, 260, 24), (450, 400, 42), (330, 440, 20), (250, 390, 18))), fl=bell('#e4e2f0', '#a9a9d0'), anim=fit('moon', 'land', '#9fa8cc', .24, 640, 540), cols=(GOLD, '#4a5790', GOLD2, '#8f9acb'), k=.95, stem='#6f8a78', **col('ink'))
    M['sun'] = make('sun', 'XIX', 'The Sun', ''.join([f'<rect width="720" height="1100" fill="#f3c766"/>', *[P(f'M360 396L{360+1200*cos(a-.07):.0f} {396+1200*sin(a-.07):.0f}L{360+1200*cos(a+.07):.0f} {396+1200*sin(a+.07):.0f}Z', '#e79f3e') for a in np.arange(0, 6.28, 6.2832/20)]])+band(880, '#c2843c', 30)+band(970, '#93602e', 20, 1), inner=('#fffbe0', '#f6c14c'), motif=flame('#d9752e', '#f0b03c'), dy=26, mk=.38, n=18, fl=sun, anim=fit('sun', 'land', '#c88848', .16, 680), cols=(GOLD, '#d98a34', GOLD2, '#a9622c'), k=.88, **col('ochre'))
    M['judgement'] = make('judgement', 'XX', 'Judgement', hills('#a9a0cf', ('#8a94b8', '#6f8f86', '#4f7560')), inner=('#fff6dc', '#f0b8a4'), motif=star(24), dy=0, mk=1, n=14, extra=''.join(P(f'M{x} {y}l46 -92l-20 100Z', GOLD2, 3) for x, y in ((226, 330), (300, 270), (470, 320), (400, 250), (520, 420))), fl=blue, anim=fit('judgement', 590, '#c9bfb4', .1, 640, 600), cols=(GOLD, '#7a80b0', GOLD2, '#d9a9a4'), k=.88, **col('plum'))
    fish = lambda c, c2: P('M-40 0C-20 -24 14 -22 34 -4L56 -20V20L34 4C14 22 -20 24 -40 0Z', c, 3)+P('M-6 -16Q4 0 -6 16M10 -15Q18 0 10 15', w=5, s=c2)
    M['world'] = make('world', 'XXI', 'The World', deep(('#3f9a9e', '#58b0ac', '#2f7f88', '#d8f0e4'), '#d0b482'), inner=('#f2f8e2', '#8fd2cc'), motif=fish('#df7f4c', '#f6dca4'), dy=0, mk=.62, n=14, fl=coral('#d0604e', '#f0a486'), anim=fit('world', 600, '#a9c6dc', .12, 420, 600), cols=(GOLD, '#3f9a9e', GOLD2, '#b9e0cc'), k=.95, stem='#6f9a72', corner=shell(), ck=.66, **col('teal'))
    return M
def courts():
    M = {}; R = (('page', 'P', 'Page'), ('knight', 'N', 'Knight'), ('queen', 'Q', 'Queen'), ('king', 'K', 'King'))
    S = {
     'wands': (torch(230), 'Wands', 'brick', ('#f2cd96', '#eab06c', '#d9845a', '#8a4258'), (('#cf8a4c', '#b46a3c', '#8d4a30'),)*3+(('#6b2f42', '#542338', '#3e192c'),), ('#f3b25c', '#f0a04a', '#ea7f4c', '#e2653c'), (daisy(12, 60, 9, '#d9552e', '#f0a03c', '#5d3519', 15), wheat('#c98a3c'), daisy(6, 66, 30, '#c94f36', '#ea8a62', '#2c2024', 15), flame()), '#b5653a', ('land', 'land', 'land', 'land')),
     'cups': (T(goblet(), 0, 6, 0, .23), 'Cups', 'teal', ('#5aa39c', '#e6c9a8', '#6fb3a4', '#2f5f8a'), None, ('#9fd4c0', '#f0c49a', '#b4dcc4', '#8fb8dc'), (kelp(), lily('#f6ead6', '#e8a58c'), lily(), coral('#c9604e')), '#b9b4a4', (590, 600, 600, 610)),
     'swords': (sword_i(), 'Swords', 'steel', ('#cfe0dc', '#6c7396', '#dfe6ea', '#c9c3d8'), (('#a9c2bd', '#8aa9a8', '#6b8f92'), ('#565d82', '#444a6c', '#333856'), ('#a9bccb', '#86a0b6', '#66829c'), ('#a39bb8', '#857c9e', '#675f82')), ('#f3d9c0', '#aab4dc', '#cfdcec', '#e3cfd8'), (daisy(5, 62, 25, '#c24b6a', '#f0a4b4', '#e2b84d', 11), feather('#8f9ab8', '#55607f'), feather(), daisy(6, 62, 21, '#8a62a0', '#cbaed6', '#e2b84d', 11)), '#c9d0dc', (570, 590, 590, 'land')),
     'pentacles': (T(coin(56), 0, -30), 'Pentacles', 'green', ('#f0cf94', '#d5dcae', '#e2e6e0', '#f0c98a'), (('#cf9450', '#b0733c', '#87522c'), ('#8fa56a', '#6f8a52', '#50703f'), ('#a9b8b8', '#8a9ea4', '#c9d6d6'), ('#c79a58', '#a87c42', '#805a30')), ('#f3bd62', '#dfe09a', '#e6e2cc', '#f3b862'), (fan(), sprig(), snow(), T(sprig('#7d8a4a', '#b0b06a'), 0, 0)), '#b9763f', ('land',)*4)}
    for su, (em, tt, bc, sky, gr, inn, fls, warm, md) in S.items():
        for i, (r, nn, ti) in enumerate(R):
            key = f'{su}_{r}'
            sc = hills(sky[i], gr[i]) if su != 'cups' else (deep((sky[0], '#74b8ac', '#458a88', '#d8ecdc'), '#cfae7c'), waves(sky[1], ('#8fb3a7', '#5c8f93', '#2f6b78')), deep((sky[2], '#88c6b4', '#569a8e', '#e0f0de'), '#8fa05e'), deep((sky[3], '#3d72a0', '#234c74', '#a9c6e0'), '#1b3a5c'))[i]
            M[key] = make(key, nn, f'{ti} of {tt}', sc, inner=(CREAM, inn[i]), motif=em, dy=26 if su != 'pentacles' else 14, mk={'wands': .27, 'cups': .5, 'swords': .4, 'pentacles': .46}[su], n=(8, 10, 12, 16)[i], fl=fls[i], anim=fit(key, md[i], warm, .12, 640, 570), cols=(GOLD, B[bc][0][1], GOLD2, mix(B[bc][0][1], '#fff0d0', .45)), k=.86 if su != 'wands' or i != 3 else .72, stem=ST if su != 'cups' else '#6f8f6a', corner=em, ck={'wands': .5, 'cups': .95, 'swords': .75, 'pentacles': .78}[su], tall=not (su == 'cups' and i in (1, 2)), **col(bc))
    return M
ROM = ('', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'); ENG = ('', 'Ace', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten')
ROWS = {1: (1,), 2: (2,), 3: (1, 2), 4: (2, 2), 5: (2, 1, 2), 6: (3, 3), 7: (2, 3, 2), 8: (3, 2, 3), 9: (3, 3, 3), 10: (3, 4, 3)}
def ramp(cs, n):  # 一到十，時間往前走
    t = (n-1)/9*(len(cs)-1); i = min(int(t), len(cs)-2); return mix(cs[i], cs[i+1], t-i)
def pips():
    M = {}
    for n in range(1, 11):
        sky = lambda *c: ramp(c, n); dark = n >= 8
        def fan_of(f, l, spread):
            a = [0] if n == 1 else np.linspace(-spread, spread, n); return ''.join(T(f(l*(1 if i % 2 == 0 or n < 7 else .86)), 360, 1000, x) for i, x in sorted(enumerate(a), key=lambda q: -abs(q[1])))
        sp = {1: 0, 2: 14, 3: 22, 4: 27, 5: 31, 6: 34, 7: 37, 8: 39, 9: 41, 10: 43}[n]
        # 權杖：火山從睡著到噴發
        vol = f'<rect width="720" height="1100" fill="{sky("#f3dcae", "#e8a678", "#8a4a68", "#3a2348")}"/>'+P('M-60 1100C120 1000 230 800 290 620L330 640L360 622L392 640L430 620C490 800 600 1000 780 1100Z', sky('#a98a70', '#7d5a58', '#4a3048'), 5)+(''.join(ribbon([(360+x*.3, 634), (360+x, 780), (360+x*1.9, 1060)], 10+n, 26+n*2, '#e2622e', 3) for x in (0, -46, 52, -96, 100)[:max(0, n-3)]))+band(1000, sky('#8d9a5a', '#8a5a3c', '#4a2630'), 20)
        fl = (sprig(), daisy(6, 66, 30, '#c94f36', '#ea8a62', '#2c2024', 15), flame())[0 if n < 4 else 1 if n < 7 else 2]
        M[f'wands_{n}'] = make(f'wands_{n}', ROM[n], f'{ENG[n]} of Wands', vol, inner=(CREAM, sky('#f3c988', '#f0985a', '#c9503c')), motif=flame(), dy=26, mk=.36, n=6+n, fl=fl, anim=fan_of(torch, 760 if n == 1 else 700, sp)+T(spider(), 360, 1010, 0, .8), cols=(GOLD, '#a9553f', GOLD2, '#e09a58'), k=.8 if n >= 4 else .95, stem=ST, tall=n < 4, corner=flame(), ck=.6, **col('brick' if not dark else 'ink'))
        # 寶劍：雲從薄到暴風雨
        cl = f'<rect width="720" height="1100" fill="{sky("#dfe9ea", "#c9c6de", "#7f84ac", "#3a3f5e")}"/>'+''.join(T(cloud(sky('#f6f3ee', '#d9d3e2', '#8d92b4', '#595f82'), sky('#c9d2e0', '#a9a4c8', '#686d94', '#3c4262')), x, y, 0, k) for x, y, k in ((110, 900, 1.5), (600, 880, 1.6), (360, 960, 2), (60, 1050, 1.8), (640, 1060, 1.9), (330, 1090, 2.2)))
        bo = ''.join(P(f'M{x} 500l40 90l-26 6l44 110l-90 -128l30 -4l-34 -70Z', GOLD2, 4) for x in (90, 620, 180)[:max(0, n-7)])
        M[f'swords_{n}'] = make(f'swords_{n}', ROM[n], f'{ENG[n]} of Swords', cl+bo, inner=(CREAM, sky('#f0dcc4', '#d9c3e0', '#9fa8d4', '#7a84b4')), motif=star(22), dy=0, mk=1, n=6+n, fl=(feather() if n < 7 else feather('#8f9ab8', '#55607f')), anim=fan_of(sword, 760 if n == 1 else 700, sp)+T(daisy(8, 62, 17, '#5f7fb8', '#b9cbe6', '#e2b84d', 12), 360, 990, 0, 1.05), cols=(GOLD, '#6f82a6', GOLD2, '#b9c4da'), k=.85 if n < 4 else .62, stem='#7a8a7a', tall=n < 4, corner=feather(), ck=.62, **col('steel' if not dark else 'ink'))
        def grid(f, y0, y1, xs=165):
            r = ROWS[n]; s = ''
            for j, m in enumerate(r):
                y = (y0+y1)/2 if len(r) == 1 else y0+(y1-y0)*j/(len(r)-1)
                for q in range(m): s += f(360+(q-(m-1)/2)*(xs if m < 4 else 136)*(1.5 if m == 2 and n in (2, 4) else 1), y)
            return s
        # 聖杯：海上的一天
        k = {1: 1, 2: .62, 3: .56, 4: .52, 5: .44, 6: .44, 7: .4, 8: .38, 9: .36, 10: .32}[n]; nr = len(ROWS[n])
        cu = lambda x, y: ribbon([(x-60*k*2, y-505*k+510*k*.02), (x-88*k*2, y-440*k), (x-80*k*2, y-250*k), (x-104*k*2, y-20*k)], 26*k, 8*k, '#a9cbbb', 2.4)+ribbon([(x+60*k*2, y-505*k+510*k*.02), (x+88*k*2, y-440*k), (x+80*k*2, y-250*k), (x+104*k*2, y-20*k)], 26*k, 8*k, '#5c8f93', 2.4)+T(goblet(), x, y, 0, k)
        if n > 1: M[f'cups_{n}'] = make(f'cups_{n}', ROM[n], f'{ENG[n]} of Cups', waves(sky('#f0cda2', '#cfe2d2', '#f0b07a', '#5a4a80', '#26305c'), (sky('#8fb3a7', '#7fb9ae', '#7a93a0', '#4a5a90'), sky('#5c8f93', '#4f9896', '#55708f', '#35457a'), sky('#2f6b78', '#2f7480', '#37507a', '#232f5c'))), inner=(CREAM, sky('#f0bd86', '#a9d6c9', '#f3a46c', '#a58cc4', '#8fa0d4')), motif=shell(), dy=23, mk=.46, n=6+n, fl=lily() if n % 2 else shell(), anim=grid(cu, *((770, 770) if nr == 1 else (610, 985) if nr == 2 else (500, 1000)), 196), cols=(GOLD, '#5c8f93', GOLD2, '#a9cbbb'), k=.9, tall=False, stem='#8fa56f', corner=shell(), ck=.66, **col('teal' if not dark else 'navy'))
        # 星幣：一棵樹的一年
        lf = sky('#a9bf6a', '#e6a9b0', '#5f8f4c', '#4f7f42', '#d98a34', '#c2502e', '#e6ecee')
        tree = ribbon([(300, 1090), (340, 960), (344, 820), (360, 660), (352, 480)], 74, 14, '#6b4630', 5)+ribbon([(420, 1090), (380, 980), (372, 860)], 50, 20, '#6b4630', 0)
        br = ''; r = grid(lambda x, y: f'{x:.0f},{y:.0f};', *((560, 560) if nr == 1 else (410, 690) if nr == 2 else (340, 760)), 176)
        pts = [tuple(map(float, q.split(','))) for q in r.split(';') if q]; rg = np.random.default_rng(n)
        for x, y in pts: br += ribbon([(352, min(960, y+230)), (352+(x-360)*.35, y+140), (x+(x-360)*.12, y+80), (x, y)], 20, 6, '#6b4630', 3)
        cr = {1: 128, 2: 100, 3: 92, 4: 84, 5: 74, 6: 74, 7: 66, 8: 64, 9: 62, 10: 56}[n]
        lv = ''.join(T(leaf(cr*(.72+rg.random()*.22), cr*.23, mix(lf, ('#fff4c8', '#3a4a20')[i % 2], .16), 2.6), x+cr*.7*sin(i*.785), y-cr*.7*cos(i*.785), i*45+rg.uniform(-14, 14)) for x, y in pts for i in range(8))
        gr = sky('#a9b27a', '#93a866', '#839661', '#a3884a', '#8a5a38', '#cfd8da')
        M[f'pentacles_{n}'] = make(f'pentacles_{n}', ROM[n], f'{ENG[n]} of Pentacles', hills(sky('#e2ead0', '#f3e2c4', '#ecdca4', '#f0c98a', '#d9b9a4', '#b9c6d2'), (gr, mix(gr, '#3a3a20', .2), mix(gr, '#3a2a18', .42))), inner=(CREAM, sky('#dfe6b0', '#f3cfc0', '#efc76a', '#eeb05a', '#e29a6a', '#cfdbe6')), motif=T(leaf(60, 17, lf, 3), 0, 6), dy=20, mk=.8, n=8+n, fl=(sprig(), daisy(5, 62, 25, '#e29aa6', '#fbdcd8', '#e2b84d', 11), sprig(), fan(), fan('#c2502e', '#eaa26a'), snow())[min(5, (n-1)*6//10)], anim=tree+br+lv+''.join(T(coin(cr), x, y) for x, y in pts), cols=(GOLD, '#6f8f5c', GOLD2, '#c9b46a'), k=.9 if n < 6 else .62, stem='#7a6a40' if n > 6 else ST, tall=n < 6, corner=T(coin(44), 0, -20), ck=.8, **col('green' if n < 8 else 'steel' if n > 9 else 'ochre'))
    return M
if __name__ == '__main__':
    out = sys.argv[1]; want = sys.argv[2:]; D = dict(back=back(), magician=fox(), lovers=swans(), cups_1=cup(), **majors(), **courts(), **pips()); print(len(D), '張')
    for k, L in D.items():
        if want and k not in want: continue
        for i, x in enumerate(L): open(f'{out}/{k}-{i}.svg', 'w').write(x)
