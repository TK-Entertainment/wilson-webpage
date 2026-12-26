"""把切好的玻璃畫貼進舊牌的外框，輸出大圖和小圖：python3 finish.py <玻璃畫資料夾> <舊牌資料夾> <輸出資料夾>"""
import sys
from pathlib import Path
from PIL import Image

src, frame, out = map(Path, sys.argv[1:4])
(out / "s").mkdir(parents=True, exist_ok=True)
for f in sorted(frame.glob("*.webp")):
    if f.stem == "back":
        continue
    a = Image.open(f).convert("RGB")
    a.paste(Image.open(src / f"{f.stem}.png").convert("RGB"), (50, 94))
    a.save(out / f.name, quality=80, method=6)
    a.resize((330, 550), Image.LANCZOS).save(out / "s" / f.name, quality=78, method=6)
