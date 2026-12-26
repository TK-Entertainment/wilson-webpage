"""把五層疊成浮雕：每層有厚度、有影子，墨線是刻下去的，金色會反光"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage as nd
S = 2
Hs = [0, 9, 26, 20, 34]  # 每層離底多高
G = lambda a, s: nd.gaussian_filter(a, s*S)
def relief(key, outdir):
    L = np.array([-.5, -.68, .62]); L /= np.linalg.norm(L); grp = []; foil = []
    for i in range(5):
        a = np.asarray(Image.open(f'{key}-{i}.png').convert('RGBA')).astype(float)/255; c, m = a[..., :3], a[..., 3]
        if i: c = np.where(m[..., None] > .02, c, 0)
        lum = c@[.3, .59, .11]
        h = 5.5*S*G(np.clip(lum*1.6, 0, .62)*m, .9)+(8*S*np.minimum(1, nd.distance_transform_edt(m > .5)/(8*S))**.6 if i else 0)  # 線條凹、色塊凸，邊緣收圓
        h += 7*S*G(np.clip(lum*1.6, 0, .62)*m, 5)
        gy, gx = np.gradient(G(h, .5)); n = np.stack([-gx, -gy, np.ones_like(gx)*1.5], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True)
        dif = np.clip(n@L, 0, 1)/L[2]; hv = L+[0, 0, 1]; hv /= np.linalg.norm(hv); sp = np.clip(n@hv, 0, 1)
        gold = np.zeros_like(m)
        for q in ((194, 154, 74), (230, 201, 131)): gold = np.maximum(gold, np.clip(1.5-np.abs(c*255-q).max(-1)/6, 0, 1))
        gold *= m > .5; foil.append(gold)
        r = np.random.default_rng(i).normal(0, 1, m.shape); r = G(r, .5)*.05
        lit = c**1.12*(.34+.66*dif+r)[..., None]+(sp**26*.13)[..., None]*[1, .93, .8]
        # 燙金：金箔像鏡子，亮暗跟著表面的方向跳；細細的皺摺讓反光碎開
        w = np.random.default_rng(9); H0, W0 = m.shape; yy, xx = np.mgrid[0:H0, 0:W0]/(S*1.)
        cr = sum(k*G(w.normal(0, 1, m.shape), q)*q*S*3.5 for q, k in ((1.1, .16), (4, .22), (14, .3)))
        t = .5+.5*np.sin(xx*.0105-yy*.0085+n[..., 0]*2.6+n[..., 1]*3.4+cr*1.5)
        ramp = np.array([[.4, .23, .07], [.62, .4, .13], [.83, .6, .24], [1, .86, .5], [1, .98, .86]])
        fc = np.stack([np.interp(t, (0, .28, .58, .84, 1), ramp[:, k]) for k in range(3)], -1)*(.72+.3*dif)[..., None]
        lit = lit*(1-gold[..., None])+fc*gold[..., None]
        if i == 2:  # 主角：光環從背後照過來，身體前面沉在暗處，邊緣一圈金光
            dt = nd.distance_transform_edt(m > .5)/S; dome = G(np.sqrt(np.clip(dt, 0, 110)), 20); by, bx = np.gradient(dome); k = 34/S; pale = np.clip((np.median(lum[m > .5])-.62)*4, 0, 1)
            yy2 = np.linspace(0, 1, m.shape[0])[:, None]; side = np.clip(.5-bx*k*.55-by*k*.8, 0, 1)
            body = np.clip(.5+.75*side-.26*np.clip((yy2-.5)*2, 0, 1), .52, 1.18); rim = np.exp(-dt/11)*np.clip(1.25-yy2*1.05, 0, 1)*(1-gold)
            dark = np.clip((.42-np.median(lum[m > .5]))*5, 0, 1); body = 1.03+(body-1.03)*(1-.62*np.maximum(pale, dark))+.12*dark; shade = np.stack([body**1.0, body**1.1, body**(.92-.2*pale)], -1)*(1+.07*pale)
            lit = lit*(shade*(1-gold[..., None])+gold[..., None])+rim[..., None]*np.array([.62, .4, .14])*.75
        g = (0, 0, 1, 2, 2)[i]  # 三組：底景、主角、金框，網頁上前後分開
        for q in range(len(grp)):
            c0, m0, h0, f0 = grp[q]
            for k, bl, o in ((.75, 5, .62), (.2, 14, .4)):
                d = max(0, Hs[i]-Hs[(1, 2, 4)[q]]) if q < g else np.maximum(0, Hs[i]-h0)
                sh = nd.shift(G(m, bl), (Hs[i]*k*S*.85, Hs[i]*k*S*.6), order=1); c0 *= (1-o*np.clip(sh, 0, 1)*(d > 2))[..., None]
        lit = np.clip(lit, 0, 1)
        if g == len(grp): grp.append([lit*(m > 0)[..., None], m.copy(), np.where(m > .5, Hs[i], 0.), foil[i].copy()])
        else:
            c0, m0, h0, f0 = grp[g]; a1 = m+m0*(1-m); grp[g] = [(lit*m[..., None]+c0*(m0*(1-m))[..., None])/np.maximum(a1, 1e-4)[..., None], a1, np.where(m > .5, Hs[i], h0), f0*(1-m)+foil[i]]
    out = grp[0][0].copy(); A = grp[0][1].copy(); gm = grp[0][3].copy(); name = Path(key).name
    for c0, m0, _, f0 in grp[1:]: out = c0*m0[..., None]+out*(1-m0[..., None]); A = np.maximum(A, m0); gm = gm*(1-m0)+f0
    def save(c, m, size, p, q): p.parent.mkdir(parents=True, exist_ok=True); Image.fromarray((np.dstack([np.clip(c, 0, 1), np.clip(m, 0, 1)])*255).astype('uint8')).resize(size, Image.LANCZOS).save(p, quality=q, method=5)
    O = Path(outdir); save(out, A, (720, 1200), O/f'{name}.webp', 82); save(out, A, (330, 550), O/'s'/f'{name}.webp', 80)
    save(np.ones_like(out), gm, (360, 600), O/'foil'/f'{name}.webp', 50)
    if name != 'back':
        for q, (c0, m0, _, _) in enumerate(grp): save(c0, m0, (600, 1000), O/'3d'/f'{name}-{q}.webp', 76)
if __name__ == '__main__':
    from concurrent.futures import ProcessPoolExecutor as E
    from functools import partial
    d, o = sys.argv[1:3]; ks = sys.argv[3:] or sorted({f.name[:-6] for f in Path(d).glob('*-0.png')})
    with E(5) as e: list(e.map(partial(relief, outdir=o), [f'{d}/{k}' for k in ks]))
    print(len(ks), '張')
