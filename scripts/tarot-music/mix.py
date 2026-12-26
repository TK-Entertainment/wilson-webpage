"""抽牌頁的配樂：全部用真錄音（來源見 public/sounds/tarot/CREDITS.txt），這裡只負責剪、移調、排時間和加殘響。
python3 mix.py <錄音資料夾> <輸出資料夾>   錄音資料夾要有 lament / cello / viola / duduk / drum .mp3
輸出 voice.wav（吟唱）和 band.wav（樂器），兩個一樣長、頭尾接得起來"""
import subprocess, sys
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, fftconvolve, resample_poly, sosfiltfilt

R = 44100
SRC, OUT = sys.argv[1:3]
L = 56.0  # 一圈幾秒
n = int(L * R)


def load(f):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", f"{SRC}/{f}.mp3", "-ac", "1", "-ar", str(R), "-f", "f32le", "-"], capture_output=True).stdout
    return np.frombuffer(raw, np.float32).astype(float)


def cut(x, a, d):
    return x[int(a * R) : int((a + d) * R)].copy()


def shift(x, semi):  # 移調（長度會跟著變，長音沒關係）
    k = 2 ** (semi / 12)
    t = np.arange(0, len(x) - 1, k)
    if k > 1:
        x = band(x, 20, min(20000, 21000 / k))
    return np.interp(t, np.arange(len(x)), x)


def band(x, lo, hi):
    return sosfiltfilt(butter(2, [lo, hi], "band", fs=R, output="sos"), x)


def fade(x, a, b):
    x = x.copy()
    i, j = int(a * R), int(b * R)
    x[:i] *= np.sin(np.linspace(0, np.pi / 2, i)) ** 2
    x[len(x) - j :] *= np.cos(np.linspace(0, np.pi / 2, j)) ** 2
    return x


def level(x, db):  # 有聲音的部分平均到這個音量
    w = np.abs(x) > np.abs(x).max() * 0.08
    return x * 10 ** (db / 20) / np.sqrt((x[w] ** 2).mean())


def put(bus, x, at, pan=0.0):  # 超出尾巴的繞回開頭，循環才接得起來
    i = (int(at * R) + np.arange(len(x))) % n
    th = (pan + 1) * np.pi / 4
    np.add.at(bus[0], i, x * np.cos(th) * 1.414)
    np.add.at(bus[1], i, x * np.sin(th) * 1.414)


def hall(bus, sec, wet, lo=190, hi=5200, pre=0.045):  # 大教堂一樣的殘響
    r = np.random.default_rng(7)
    m = int(sec * R * 1.3)
    t = np.arange(m) / R
    out = np.zeros_like(bus)
    for c in range(2):
        ir = band(r.standard_normal(m), lo, hi) * np.exp(-6.9 * t / sec) * np.minimum(1, t / 0.03)
        # 高音先散掉
        ir = ir * 0.55 + band(r.standard_normal(m), lo, 1800) * np.exp(-6.9 * t / (sec * 1.25)) * 0.7
        ir /= np.sqrt((ir**2).sum())
        x = fftconvolve(np.tile(bus[c], 2), np.concatenate([np.zeros(int(pre * R)), ir]))
        out[c] = bus[c] + wet * x[n : 2 * n]
    return out


viola, cello, duduk, voice, drum = (load(f) for f in ("viola", "cello", "duduk", "lament", "drum"))
v, b = np.zeros((2, n)), np.zeros((2, n))

# ---- 吟唱：主唱一條，左右各疊一條很輕、差一點點的，像一群人在遠處一起唱
voice = band(voice, 140, 15000)
V = level(voice, -19)
at = 2.0
put(v, V, at)
for d, c, p in ((0.05, 0.09, -0.8), (0.075, -0.08, 0.8)):
    put(v, shift(V, c) * 0.32, at + d, p)
# 後半遠遠的回聲：最後一句再唱一次
tail = fade(cut(V, 18.2, 9), 0.2, 1.5)
put(v, tail * 0.42, 43.5, 0.35)
put(v, shift(tail, 0.1) * 0.24, 43.62, -0.6)
v = hall(v, 5.2, 0.55)

# ---- 底音：中提琴的 C 拉長，換成 C／G、F／C 的空心五度
def drone(semi, start, dur, src, db, pan):
    k = 2 ** ((semi + 0.16) / 12)
    x = shift(cut(viola, src, (dur + 5) * k), semi + 0.16)[: int((dur + 5) * R)]
    put(b, fade(level(band(x, 60, 6500), db), 2.6, 4.6), start - 1.5, pan)

for st, du, notes in (
    (0, 18.5, [(-12, 9, -29, -0.2), (-5, 24, -33, 0.45), (0, 31, -36, -0.55)]),
    (18.5, 17.5, [(-19, 9, -28, 0.1), (-12, 14, -31, -0.4), (-7, 34, -35, 0.5)]),
    (36, 9, [(-23, 9, -29, 0.0), (-11, 28, -32, 0.4), (-4, 40, -36, -0.5)]),
    (45, 11, [(-24, 9, -29, 0.0), (-12, 20, -31, -0.35), (-5, 36, -34, 0.5)]),
):
    for semi, src, db, pan in notes:
        drone(semi, st, du, src, db, pan)

# ---- 大提琴：每一段的開頭壓一下低音（原音 G，往下移）
bow = cut(cello, 13.4, 11.5)
for t, semi in ((0.2, 5 - 12), (18.6, -2), (27.9, -2), (36.0, -6), (45.0, 5 - 12)):
    put(b, fade(level(band(shift(bow, semi + 0.27), 45, 5000), -25), 0.5, 4), t, -0.1)

# ---- 杜杜克：歌聲停的時候接話。(原音位置, 長度, 原音高)
D = {"Eb": (3.1, 6.6, 63.21), "D": (49.3, 5.5, 62.02), "C": (89.5, 3.4, 60.47), "C2": (99.6, 3.4, 60.47), "Gb": (77.3, 3.9, 65.6), "Gb2": (146.5, 3.9, 65.6), "Eb2": (173.1, 6.5, 63.46)}
def blow(at, note, dur, src, db=-24, a=0.12, z=0.35):
    s, d, m = D[src]
    x = shift(cut(duduk, s, d), note - m)
    x = x[: int(dur * R)]
    put(b, fade(level(band(x, 150, 9000), db), a, min(z, dur / 2)), at, 0.22)

C4, Db, E4, F4 = 60, 61, 64, 65
blow(7.4, C4, 1.9, "C"); blow(9.1, Db, 1.0, "D", z=0.2); blow(9.95, C4, 2.0, "C2", -26, z=0.9)
blow(16.7, E4, 1.5, "Gb"); blow(18.05, Db, 0.8, "D", z=0.2); blow(18.7, C4, 2.2, "C", -26, z=1.0)
# 吟唱休息的時候，杜杜克自己唱一段
blow(29.6, C4, 1.6, "C", a=0.3); blow(31.05, E4, 1.1, "Gb"); blow(31.95, F4, 3.6, "Gb2", -23, z=0.5)
blow(35.3, E4, 0.9, "Gb"); blow(36.0, Db, 4.8, "D", -23, z=0.6)
blow(40.6, C4, 3.2, "C2", -24, z=1.4)

# ---- 手鼓：很遠、很慢，咚……咚
hit = shift(drum, -5)
for t in (0.2, 9.4, 18.6, 27.9, 36.0, 45.0):
    put(b, level(hit, -17), t, -0.15)
    put(b, level(hit, -24), t + 0.85, 0.2)
b = hall(b, 4.4, 0.42)


def bright(x, hz, db):  # 高音打開一點，聽起來才不悶
    y = np.tile(x, 3)
    hi = y - sosfiltfilt(butter(1, hz, "low", fs=R, output="sos"), y)
    return x + (10 ** (db / 20) - 1) * hi[:, n : 2 * n]


v = bright(v, 1700, 8)
b = bright(b, 900, 7)
# 中低頻收一點，不要嗡嗡的
b -= 0.3 * sosfiltfilt(butter(1, [130, 330], "band", fs=R, output="sos"), np.tile(b, 3))[:, n : 2 * n]

k = 0.7 / np.abs(v + b).max()
for f, x in (("voice", v), ("band", b), ("mix", v + b)):
    wavfile.write(f"{OUT}/{f}.wav", R, (np.clip(x * k, -1, 1).T * 32767).astype(np.int16))
for name, x in (("voice", v), ("band", b)):
    q = [round(20 * np.log10(np.sqrt((x[:, i * 4 * R : (i + 1) * 4 * R] ** 2).mean()) * k + 1e-9)) for i in range(int(L / 4))]
    print(name, q)
F = np.abs(np.fft.rfft((v + b)[0] * k)) ** 2
f = np.fft.rfftfreq(n, 1 / R)
print({f"{a}-{c}": round(100 * F[(f >= a) & (f < c)].sum() / F.sum(), 1) for a, c in ((20, 80), (80, 200), (200, 500), (500, 1500), (1500, 5000), (5000, 20000))})
