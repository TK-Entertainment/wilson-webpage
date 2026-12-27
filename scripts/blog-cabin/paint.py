"""把打好光的車廂轉成插畫：大塊色面、顆粒過渡、細描線（跟首頁的火車同一種畫法）。python3 paint.py <render 資料夾> <輸出資料夾>"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as nd
R, O = map(Path, sys.argv[1:3]); O.mkdir(parents=True, exist_ok=True)
lum = np.array([.3, .59, .11])
def load(p): a = np.asarray(Image.open(p).convert('RGBA')).astype(float)/255; return a[..., :3], a[..., 3]
def paint(c, a, g):
    im = Image.fromarray((np.clip(c, 0, 1)*255).astype('uint8')).filter(ImageFilter.MedianFilter(3)); s = np.asarray(im).astype(float)/255
    L = s@lum; lv = np.array([0, .035, .085, .15, .23, .33, .45, .6, .78, .95]); e = (lv[1:]+lv[:-1])/2
    q = lv[np.digitize(L+g*.012*(.25+L*2.4), e)]*.42+L*.58
    out = s*((q+.004)/(L+.004))[..., None]
    b = nd.gaussian_filter(s, (.8, .8, 0)); gr = np.sqrt(sum(nd.sobel(b[..., k], x)**2 for k in range(3) for x in (0, 1)))/(L+.14)
    ln = np.clip((gr-.95)*1.2, 0, 1)*(nd.maximum_filter(gr, 3) == gr); ln = np.clip(nd.gaussian_filter(ln, .45)*1.5, 0, .4)
    out *= 1-ln[..., None]*.8
    return np.clip(out*(1+g[..., None]*.028), 0, 1)
def grain(sh, seed=3): r = np.random.default_rng(seed); return r.normal(0, 1, sh)*.6+nd.gaussian_filter(r.normal(0, 1, sh), .7)*1.1
for v in 'dm':
    for k in ('lamp', 'window'):
        c, a = load(R/f'{v}-{k}.png'); g = grain(a.shape); o = paint(c, a, g)
        Image.fromarray((np.dstack([o, np.ones_like(a)])*255).astype('uint8')[..., :3]).save(O/f'{v}-{k}.webp', quality=84, method=6)
        # 八種茶量，由滿到空，排成一列
        cups = [load(R/f'{v}-{k}-cup{i}.png') for i in range(8)]; h, w = cups[0][1].shape
        Image.fromarray((np.hstack([paint(c, a, g[:h, :w]) for c, a in cups])*255).astype('uint8')).save(O/f'{v}-{k}-tea.webp', quality=86, method=6)
    a = load(R/f'{v}-window.png')[1]; Image.fromarray((np.dstack([np.zeros((*a.shape, 3)), a])*255).astype('uint8')).save(O/f'{v}-mask.webp', quality=80, method=6)
