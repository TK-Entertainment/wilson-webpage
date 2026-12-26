"""把打好光的神殿改畫成插畫：大塊色面＋顆粒過渡＋描線（和火車、牌同一種畫法）。python3 paint.py <render 資料夾> <輸出資料夾>"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as nd
def paint(src, W, H):
    im = Image.open(src).convert('RGB').resize((W, H), Image.LANCZOS)
    for _ in range(2): im = im.filter(ImageFilter.MedianFilter(5))
    s = np.asarray(im).astype(float)/255; rng = np.random.default_rng(3)
    L = s@[.3, .59, .11]; g = rng.normal(0, 1, L.shape)*.6+nd.gaussian_filter(rng.normal(0, 1, L.shape), .8)*1.3
    lv = np.array([.03, .1, .2, .33, .5, .7, .9]); e = (lv[1:]+lv[:-1])/2
    q = lv[np.digitize(L+g*.022*(.4+L*2.2), e)]*.72+L*.28  # 色階之間用顆粒過渡
    pal = np.array([[.035, .045, .15], [.1, .1, .27], [.24, .17, .36], [.5, .29, .36], [.84, .5, .34], [.98, .77, .47], [1, .95, .78]])
    c1 = np.stack([np.interp(q, lv, pal[:, k]) for k in range(3)], -1)
    # 天空越往上越是夜晚：中間調從紫橘換成深藍，只有地平線留晨光
    night = np.array([[.025, .04, .14], [.06, .09, .26], [.1, .15, .4], [.17, .23, .52], [.36, .34, .6], [.8, .55, .5], [1, .9, .7]])
    cn = np.stack([np.interp(q, lv, night[:, k]) for k in range(3)], -1); yy = np.linspace(0, 1, H)[:, None]
    cool = np.clip((s[..., 2]-s[..., 0]*.86)*9+.35, 0, 1)*np.clip(1.25-yy*1.9, 0, 1); cool = np.maximum(nd.gaussian_filter(cool, 3), .35*(L < .16)); c1 = c1*(1-cool[..., None])+cn*cool[..., None]
    hue = s/(L[..., None]+.03)*(q[..., None]+.01); gd = np.clip((s[..., 0]-s[..., 2]*2.1-.1)*5, 0, 1)*np.clip(1-L*1.2, 0, 1); out = c1*.66+np.clip(hue, 0, 1)*.34; out = out*(1-gd[..., None]*.55)+np.clip(s*1.75, 0, 1)*gd[..., None]*.55
    b = nd.gaussian_filter(s, (1.6, 1.6, 0)); gr = np.sqrt(sum(nd.sobel(b[..., k], a)**2 for k in range(3) for a in (0, 1)))/(L+.16)
    ln = np.clip((gr-.55)*1.5, 0, 1); ln = nd.gaussian_filter(ln*(nd.maximum_filter(gr, 3) == gr)*1., .8)*2.6; ln = np.clip(ln, 0, .8)
    ln[: , :] *= 1; out = out*(1-ln[..., None])+np.array([.1, .06, .13])*ln[..., None]
    out += (g*.012)[..., None]; bg = Image.fromarray((np.clip(out, 0, 1)*255).astype('uint8'))
    return bg
def train(src, out):
    """火車照同一道光：正面壓成夜色，車頂和車頭留晨光，窗戶照樣亮"""
    t = Image.open(src).convert('RGBA'); a = np.asarray(t).astype(float)/255; c, m = a[..., :3], a[..., 3]; q = t.width/1180
    win = np.clip((c[..., 0]-c[..., 2]-.28)*5, 0, 1)*(c[..., 0] > .8); yy = np.linspace(0, 1, c.shape[0])[:, None]; up = np.clip(m-nd.shift(nd.gaussian_filter(m, q), (7*q, -3*q), order=1), 0, 1)
    b = c*np.array([.5, .47, .72])*(1.12-.5*yy)[..., None]; c = b*(1-win[..., None])+c*np.array([1.08, 1, .85])*win[..., None]+up[..., None]*np.array([1, .66, .34])*.85
    Image.fromarray((np.clip(np.dstack([c, m]), 0, 1)*255).astype('uint8')).save(out, quality=84, method=6)
if __name__ == '__main__':
    r, o = map(Path, sys.argv[1:3]); o.mkdir(parents=True, exist_ok=True)
    for v, W, H in (('d', 1920, 1080), ('m', 1000, 1778)):
        full = paint(r/f'{v}-full.png', W, H)
        for p in ('bg', 'dawn'): paint(r/f'{v}-{p}.png', W, H).save(o/f'{v}-{p}.webp', quality=72, method=6)
        for p in ('mid', 'near'):
            m = Image.open(r/f'{v}-{p}.png').convert('RGBA').split()[3].resize((W, H), Image.LANCZOS); q = full.copy(); q.putalpha(m); q.save(o/f'{v}-{p}.webp', quality=74, method=6)
    if len(sys.argv) > 3: train(sys.argv[3], o/'train.webp')
