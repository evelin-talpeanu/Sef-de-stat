#!/bin/sh
# Din build/:  sh t/test.sh rapid | tot      Scrie pe ecran doar rezumatul; detaliile sunt în t/o/.
cd "$(dirname "$0")/.." || exit 1; mkdir -p t/o; rm -f t/o/*.txt
npx tsc --pretty false || exit 1; sh t/eb.sh || exit 1; export NOB=1
{ echo "marac|node t/marac.mjs"; echo "cauz|node t/cauz.mjs ROU,TUR 30"; for k in 0 1 2 3; do echo "toate$k|node t/toate.mjs $k 16 12"; done
if [ "$1" = tot ]; then for k in 0 28 56 84; do echo "gv$k|node t/gv.mjs $k 112"; done; for k in 4 5 6 7 8 9 10 11 12 13 14 15; do echo "toate$k|node t/toate.mjs $k 16 14"; done
for i in 0 14 20 40; do echo "opc$i|node t/opc.mjs $i 98"; done; for i in 0 22; do echo "all$i|node t/all.mjs $i 98"; done
for i in ep eu3 ue veto un1; do echo "$i|node t/$i.mjs"; done; echo "un2|node t/un2.mjs ROU USA"; echo "jrR|node t/jr.mjs ROU 0 1"; echo "jrD|node t/jr.mjs DEU 0 1"
for c in USA,HUN CHN,UKR DEU,SAU IRN,EGY; do echo "cz$c|node t/cauz.mjs $c 48"; done; fi; } |
xargs -d '\n' -P ${P:-8} -I{} sh -c 'l="{}";n=${l%%|*};timeout 280 ${l#*|} >t/o/$n.txt 2>&1; c=$?; b=$(grep -m1 -E "RĂU|TypeError|ReferenceError|[1-9][0-9]* erori|variante \[.+\]" t/o/$n.txt|cut -c1-160); s=ok; [ -s t/o/$n.txt ]||s=GOL; [ $c = 0 ]&&[ -z "$b" ]||s="PICAT $c $b"; echo "$n $s"' | sort > t/o/_rez; grep -v ' ok$' t/o/_rez; echo "trecute $(grep -c ' ok$' t/o/_rez) din $(grep -c . t/o/_rez)"
