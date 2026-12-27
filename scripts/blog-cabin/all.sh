# 全部重算：bash all.sh <render 資料夾> <輸出資料夾>
B=/Applications/Blender.app/Contents/MacOS/Blender; R=$1; mkdir -p $R
for v in d m; do [ $v = d ] && w=2000 || w=1200; for l in lamp window; do
  [ -s $R/$v-$l.png ] || $B -b -P cabin.py -- $v $l $w 72 1 all $R/$v-$l.png > $R/$v-$l.log 2>&1
  for i in 0 1 2 3 4 5 6 7; do [ -s $R/$v-$l-cup$i.png ] || $B -b -P cabin.py -- $v $l $w 64 $(python3 -c "print(1-$i/7)") cup $R/$v-$l-cup$i.png > $R/cup.log 2>&1; done
done; done
python3 paint.py $R $2
