"""把畫好的景切成玻璃馬賽克，再放進原本的動物玻璃片，整張用同一種光澤和接縫。
用法：python3 mosaic.py <牌> <景 back.png> <front.png 或 -> <輸出.png>"""
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as nd
from scipy.spatial import Delaunay

W, H = 600, 936  # 景的座標
SS = 3  # 在幾倍大的圖上算，最後縮小


# 動物放哪裡：中心 x、腳底 y、高度、（左右翻面）、（轉幾度）
PLACE = dict(
    fool=(300, 720, 350), magician=(306, 748, 400), priestess=(300, 560, 236, 0, -8), empress=(300, 846, 270), emperor=(304, 850, 450), hierophant=(300, 575, 400),
    lovers=(300, 812, 350), chariot=(330, 740, 440), strength=(299, 698, 487), hermit=(262, 750, 420), wheel=(330, 760, 400), justice=(300, 846, 440),
    hanged=(300, 536, 360), death=(300, 822, 430), temperance=(290, 790, 440), devil=(300, 780, 480), tower=(456, 560, 320), star=(300, 862, 410), moon=(163, 697, 408),
    sun=(300, 876, 470), judgement=(300, 640, 460), world=(300, 520, 190), wands_page=(262, 862, 430), wands_knight=(330, 862, 430), wands_queen=(290, 878, 460),
    wands_king=(310, 868, 390), cups_page=(290, 800, 500), cups_knight=(290, 740, 460), cups_queen=(290, 800, 480), cups_king=(300, 560, 210), swords_page=(330, 560, 390),
    swords_knight=(300, 520, 400), swords_queen=(270, 600, 400), swords_king=(280, 846, 480), pentacles_page=(290, 876, 440), pentacles_knight=(290, 870, 470),
    pentacles_queen=(300, 874, 430), pentacles_king=(300, 884, 470),
)

# 太暗的景會把動物吃掉，這幾張少染一點
TINT = dict(priestess=0.12, devil=0.26, hanged=0.2, wheel=0.3, wands_king=0.36, hermit=0.42, hierophant=0.12, swords_knight=0.3, death=0.3, cups_king=0.25, tower=0.4)


def animal(key):
    import json
    from pathlib import Path

    A = json.loads((Path(__file__).parent / "animals.json").read_text())[key]
    cx, foot, height, flip, rot = (*PLACE[key], 0, 0)[:5]
    P = [np.array(p).reshape(-1, 2) for p, _ in A]
    allp = np.concatenate(P)
    lo, hi = allp.min(0), allp.max(0)
    k = height / (hi[1] - lo[1])
    mid = (lo + hi) / 2
    t = np.radians(rot)
    M = np.array([[np.cos(t), np.sin(t)], [-np.sin(t), np.cos(t)]]) * k
    if flip:
        M = np.diag([-1, 1]) @ M
    return [((p - mid) @ M + [cx, foot - height / 2], c) for p, (_, c) in zip(P, A)]


def points(img, rng, cell=9, step=40):
    """邊緣取點密、平坦處取點疏；景越細碎的地方玻璃片越小"""
    g = nd.gaussian_filter(np.asarray(img.resize((W, H), Image.LANCZOS)).astype(float), (2, 2, 0))
    mag = np.sqrt(sum(nd.sobel(g[..., c], 0) ** 2 + nd.sobel(g[..., c], 1) ** 2 for c in range(3)))
    pts = []
    order = np.argwhere(mag > 58)
    order = order[np.argsort(-mag[order[:, 0], order[:, 1]] + rng.random(len(order)) * 40)]
    seen = np.zeros((H // cell + 3, W // cell + 3), bool)
    for y, x in order:
        k = (y // cell, x // cell)
        if not seen[k]:
            seen[k] = True
            pts.append((x, y))
    near = nd.distance_transform_edt(~(mag > 58))
    for row, y in enumerate(np.arange(0, H + step, step * 0.87)):
        for x in np.arange(-step, W + step, step):
            px = x + (row % 2) * step / 2 + rng.uniform(-0.34, 0.34) * step
            py = y + rng.uniform(-0.34, 0.34) * step
            if near[int(np.clip(py, 0, H - 1)), int(np.clip(px, 0, W - 1))] > step * 0.33:
                pts.append((px, py))
    e = 60
    pts += [(x, y) for x in np.arange(-e, W + e + 1, 60) for y in (-e, H + e)] + [(x, y) for y in np.arange(0, H + 1, 60) for x in (-e, W + e)]
    return np.array(pts, float)


def main(key, back, front, out):
    rng = np.random.default_rng(3)
    img = Image.open(back).convert("RGB")
    w, h = W * SS, H * SS
    big = np.asarray(img.resize((w, h), Image.LANCZOS)).astype(float)
    tri = Delaunay(points(img, rng))
    lab = Image.new("I", (w, h), 0)
    d = ImageDraw.Draw(lab)
    for i, t in enumerate(tri.simplices):
        d.polygon([tuple(p) for p in tri.points[t] * SS], fill=i)
    lab = np.array(lab)
    n = len(tri.simplices)
    cnt = np.maximum(np.bincount(lab.ravel(), minlength=n), 1)
    col = np.stack([np.bincount(lab.ravel(), big[..., c].ravel(), n) / cnt for c in range(3)], 1)
    col *= 1 + rng.normal(0, 0.035, (n, 1))
    if key in PLACE:
        P = animal(key)
        al = Image.new("I", (w, h), 0)
        d = ImageDraw.Draw(al)
        ac = []
        for i, (p, c) in enumerate(P):
            d.polygon([tuple(q) for q in p * SS], fill=n + i)
            ac.append([int(c[j : j + 2], 16) for j in (1, 3, 5)])
        al = np.array(al)
        ac = np.array(ac, float)
        inside = al > 0
        if front != "-":
            f = np.asarray(Image.open(front).convert("RGBA").resize((w, h), Image.LANCZOS))[..., 3] > 128
            # 前景用整片玻璃來擋，邊緣才會沿著接縫
            share = np.bincount(lab.ravel(), f.ravel(), n) / cnt
            inside &= ~(share > 0.5)[lab]
        # 動物的亮面吃到景的光色、暗面吃到景的影子色
        px = col[lab[::9, ::9]].reshape(-1, 3)
        lum = px @ [0.3, 0.59, 0.11]
        hi, lo = px[lum > np.percentile(lum, 88)].mean(0), px[lum < np.percentile(lum, 14)].mean(0)
        t = (ac @ [0.3, 0.59, 0.11] / 255)[:, None]
        t = np.clip((t - t.min()) / (np.ptp(t) + 1e-6), 0, 1)
        # 景越暗，染得越多（夜裡的動物不會是白天的顏色）
        night = np.clip(1.15 - lum.mean() / 150, 0.12, 0.62)
        night = TINT.get(key, night)
        mid = np.median(px, 0)
        amb = np.where(t < 0.62, lo + (mid - lo) * t / 0.62, mid + (hi - mid) * (t - 0.62) / 0.38)
        ac = ac * (1 - night) + amb * night
        ac = (ac - ac.mean(0)) * 1.12 + ac.mean(0)
        lab = np.where(inside, al, lab)
        col = np.concatenate([col, ac])
    N = len(col)
    # 每片玻璃自己的斜面光澤
    cnt = np.maximum(np.bincount(lab.ravel(), minlength=N), 1)
    yy, xx = np.mgrid[0:h, 0:w]
    cx = np.bincount(lab.ravel(), xx.ravel(), N) / cnt
    cy = np.bincount(lab.ravel(), yy.ravel(), N) / cnt
    ang = rng.uniform(0, 6.283, N)
    size = np.sqrt(cnt)
    g = ((xx - cx[lab]) * np.cos(ang)[lab] + (yy - cy[lab]) * np.sin(ang)[lab]) / size[lab]
    res = col[lab] * (1 + 0.075 * np.clip(g, -1.3, 1.3))[..., None]
    # 接縫：左上亮、右下暗，像切開的玻璃
    def edge(dx, dy):
        return lab != np.roll(lab, (dy, dx), (0, 1))
    res += (edge(1, 0) | edge(0, 1))[..., None] * 15
    res -= (edge(-1, 0) | edge(0, -1))[..., None] * 20
    im = Image.fromarray(np.clip(res, 0, 255).astype(np.uint8)).resize((622, 976), Image.LANCZOS)
    im.save(out)
    print(out, n, "片")


main(*sys.argv[1:])
