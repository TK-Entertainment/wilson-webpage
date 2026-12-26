"""56 張小牌拼成一張，給抽牌頁的穹頂用：python3 minor.py <牌的資料夾>"""
import sys
from pathlib import Path
from PIL import Image
d = Path(sys.argv[1]); o = Image.new('RGB', (1540, 732))
R = [*map(str, range(1, 11)), 'page', 'knight', 'queen', 'king']
for i, (s, r) in enumerate((s, r) for s in ('wands', 'cups', 'swords', 'pentacles') for r in R): o.paste(Image.open(d/f'{s}_{r}.webp').convert('RGB').resize((110, 183), Image.LANCZOS), (i % 14*110, i//14*183))
o.save(d/'minor.webp', quality=82, method=6)
