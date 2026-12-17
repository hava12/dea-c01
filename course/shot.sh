#!/bin/sh
# 화면 확인용: 지금 띄운 로컬 서버(기본 8791)의 코스를 헤드리스 Chrome 으로 찍는다
# 쓰는 법: course/shot.sh 출력폴더 '수업id/단계' ['수업id/단계' ...]   (폭은 W=1440 H=900, 페이지는 PAGE=p-d2/index.html 처럼 바꿀 수 있음)
out=$1; shift
mkdir -p "$out"
CH="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
for h in "$@"; do
  f="$out/$(echo "$h" | tr '/' '-').png"
  "$CH" --headless=new --disable-gpu --hide-scrollbars --window-size=${W:-1440},${H:-900} --virtual-time-budget=2500 \
    --screenshot="$f" "http://127.0.0.1:${PORT:-8791}/${PAGE:-index.html}#$h" >/dev/null 2>&1 && echo "$f"
done
