#!/bin/sh
# DEA-C01 배포: site/index.html(입체 코스)과 site/book.html(학습서)을 Oracle 오브젝트 스토리지 버킷에 같은 이름으로 덮어쓴다.
# 쓰는 법: course/deploy.sh             (둘 다. 먼저 node course/build.mjs)
#          course/deploy.sh book.html   (하나만)
#
# 쓰기 열쇠(버킷형 PAR URL, .../o/ 로 끝남)는 git 에 넣지 않는다. 다음 중 하나에 둔다.
#   1) ~/.config/dea-c01.par 파일에 URL 한 줄 (chmod 600)
#   2) DEA_PAR 환경변수
# PAR 만들기: OCI 콘솔 → Object Storage → 버킷 → Pre-Authenticated Requests → Create
#   Target: Bucket · Access type: Permit object writes
# 버킷은 공개(Public, 객체 목록 보기 끔)여야 아래의 확인과 링크가 동작한다.
set -eu

here=$(cd "$(dirname "$0")" && pwd)
site="$here/../site"
par_file="$HOME/.config/dea-c01.par"

par=${DEA_PAR:-}
if [ -z "$par" ] && [ -f "$par_file" ]; then
  par=$(tr -d ' \t\r\n' < "$par_file")
fi
if [ -z "$par" ]; then
  echo "쓰기 열쇠가 없음. $par_file 에 PAR URL 한 줄을 넣거나 DEA_PAR 로 넘기세요." >&2
  exit 1
fi
case $par in
  https://*/p/*/n/*/b/*/o/) ;;
  *) echo "PAR 주소 모양이 낯섭니다. 버킷형 PAR(https://…/p/…/n/…/b/…/o/)이어야 합니다." >&2; exit 1 ;;
esac

# PAR 에서 리전·네임스페이스·버킷을 읽어 공개 주소를 만든다 (열쇠 부분은 화면에 내지 않음)
region=$(printf '%s' "$par" | sed -nE 's#^https://([^/]*\.)?objectstorage\.([a-z0-9-]+)\..*#\2#p')
ns=$(printf '%s' "$par" | sed -nE 's#.*/n/([^/]+)/b/.*#\1#p')
bucket=$(printf '%s' "$par" | sed -nE 's#.*/b/([^/]+)/o/$#\1#p')
if [ -z "$region" ] || [ -z "$ns" ] || [ -z "$bucket" ]; then
  echo "PAR 주소에서 리전·네임스페이스·버킷을 읽지 못함" >&2
  exit 1
fi
base="https://objectstorage.$region.oraclecloud.com/n/$ns/b/$bucket/o"

files=${*:-"index.html book.html"}
for f in $files; do
  src="$site/$f"
  [ -f "$src" ] || { echo "올릴 파일이 없음: $src (먼저 node course/build.mjs)" >&2; exit 1; }
  echo "올림: $f · $(wc -c < "$src" | tr -d ' ') 바이트"
  curl -fsS --retry 2 -X PUT -T "$src" \
    -H 'Content-Type: text/html; charset=utf-8' \
    -H 'Cache-Control: no-cache' \
    "$par$f" > /dev/null
  # 올라간 것이 지금 파일과 같은지 공개 주소의 content-md5 로 확인한다
  want=$(md5 -q "$src" | xxd -r -p | base64)
  got=$(curl -fsSI "$base/$f" 2>/dev/null | awk 'tolower($1) == "content-md5:" { gsub(/\r/, "", $2); print $2 }' || true)
  if [ "$want" = "$got" ]; then
    echo "확인됨: $base/$f"
  else
    echo "다름: $f — 올린 파일 $want · 공개 주소 ${got:-(응답 없음)}. 버킷이 공개(Public)인지, 잠시 뒤 다시 확인하세요." >&2
    exit 1
  fi
done
