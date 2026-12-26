B=/Applications/Blender.app/Contents/MacOS/Blender; mkdir -p r
for j in "m near 810 16" "m mid 810 16" "d near 1600 16" "d mid 1600 16" "d full 1600 40" "m full 810 40" "d bg 1600 40" "m bg 810 40" "d dawn 1600 40" "m dawn 810 40"; do set -- $j; [ -s r/$1-$2.png ] || $B -b -P temple.py -- $1 $2 $3 $4 $PWD/r/$1-$2.png > r/$1-$2.log 2>&1; ls r/$1-$2.png; done
