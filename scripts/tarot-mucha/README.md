# 慕夏風塔羅牌
1. `python3 deck.py 圖層資料夾`：畫 78 張＋牌背，每張五層 svg（動物是原本的玻璃片 animals.json，不要自己加眼睛五官）
2. `node shots.mjs 圖層資料夾 0/3`（1/3、2/3 可以同時跑）：拍成透明底 png（牌名用 macOS 內建的 Herculanum）
3. `python3 relief.py 圖層資料夾 輸出資料夾 [牌…]`：浮雕、燙金、陰影，輸出 大圖、s/、3d/（三層）、foil/（燙金遮罩）→ 放進 public/img/tarot

神殿在 ../tarot-temple：`bash all.sh`（Blender 打光）→ `python3 paint.py r 輸出資料夾 火車.webp`（改畫成插畫）→ public/img/temple
