"""從舊牌的向量檔拆出 36 隻動物的玻璃片，存成 animals.json（只需要跑一次）"""
import json, re, sys
from PIL import Image, ImageDraw, ImageFilter
S = sys.argv[1]
R = dict(fool=(1542, 2120), magician=(1489, 2140), priestess=(1222, 1670), empress=(1701, 2266), emperor=(1478, 2848), hierophant=(1535, 2431),
         lovers=(1621, 2455), chariot=(1524, 2373), strength=(1021, 1459), hermit=(1077, 1982), wheel=(1767, 2279), justice=(1141, 1896), hanged=(1235, 1847),
         death=(1234, 1885), temperance=(1296, 1768), devil=(1160, 2083), tower=(1012, 1869), star=(1430, 2006), moon=(1512, 2405), sun=(1320, 1977),
         judgement=(1164, 1853), world=(1226, 2340))
C = dict(wands_page=(135, 888), wands_knight=(135, 947), wands_queen=(135, 871), wands_king=(135, 795), cups_page=(140, 837), cups_knight=(140, 699), cups_queen=(140, 743),
         cups_king=(140, 545), swords_page=(74, 770), swords_knight=(74, 930), swords_queen=(74, 768), swords_king=(74, 816), pentacles_page=(135, 799),
         pentacles_knight=(135, 772), pentacles_queen=(135, 811), pentacles_king=(135, 795))
out = {}
for k, (a, b) in {**R, **C}.items():
    s = open(f"{S}/{'minor/' if '_' in k else ''}{k}.svg").read()
    L = re.findall(r'<polygon points="([^"]+)" fill="([^"]+)"', s)
    # 動物之後到下一個大色塊之前的小片（眼睛、嘴巴）也要，所以多看後面 40 片
    P = [([[float(v) for v in q.split(",")] for q in p.split()], c) for p, c in L[a : b + 1]]
    def ok(p):
        x = sum(q[0] for q in p) / len(p); y = sum(q[1] for q in p) / len(p)
        if k == "devil": return y > 230
        if k == "tower": return x > 270 and (y > 366 or (x < 425 and y > 345))
        if k == "justice": return not (y > 480 and x < 268) and not (x > 340 and y > 480)
        if k[:5] == "wands": return not (x > 455 and y < 260)
        if k in ("swords_knight", "swords_king"): return not (x > 455 and y < 260) and y < 790
        if k[:6] == "swords": return y < 790
        return True
    P = [(p, c) for p, c in P if ok(p)]
    if k == "world":  # 藍色那段前半是圓形的海，鯨鯊在最後面
        i = max(i for i, (p, c) in enumerate(P) if int(c[1:3], 16) >= 0x80 and abs(sum(q[1] for q in p) / len(p) - 452) > 105)
        P = P[i + 1 :]
    if k == "priestess":
        P = [(p, c) for p, c in P if sum(q[1] for q in p) / len(p) > 330 and max(q[0] for q in p) - min(q[0] for q in p) > 7]
    # 動物後面緊接的小色片（紅頂、黃嘴、眼睛）：落在動物身上的才留
    m = Image.new("1", (600, 1000)); d = ImageDraw.Draw(m)
    for p, _ in P: d.polygon([tuple(q) for q in p], fill=1)
    m = m.convert("L").filter(ImageFilter.MaxFilter(5))
    if k not in ("magician", "empress", "emperor", "fool", "hanged", "devil", "tower", "sun", "hierophant"):
        for p, c in L[b + 1 : b + 46]:
            p = [[float(v) for v in q.split(",")] for q in p.split()]
            x = sum(q[0] for q in p) / len(p); y = sum(q[1] for q in p) / len(p)
            if 0 < x < 600 and m.getpixel((int(x), int(y))) and ok(p) and not (k == "justice" and y > 260): P.append((p, c))
    out[k] = [[[round(v, 1) for q in p for v in q], c] for p, c in P]
    xs = [q[0] for p, _ in P for q in p]; ys = [q[1] for p, _ in P for q in p]
    print(k, len(P), [round(v) for v in (min(xs), min(ys), max(xs), max(ys))])
json.dump(out, open("animals.json", "w"), separators=(",", ":"))
