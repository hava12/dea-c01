# AWS DEA-C01 학습 자료

AWS Certified Data Engineer – Associate(DEA-C01) 공부용 HTML 세 개. 모두 파일 하나로 끝나고, GitHub Pages 로 공개한다.

| 파일 | 무엇 | 원본 |
| --- | --- | --- |
| `site/index.html` | 입체 그림으로 쌓아 가는 수업(감정평가사 코스와 같은 엔진). 개요 + Task 17개 + 문제 130개 + 용어 사전 | `course/src/` 를 `course/build.mjs` 로 조립 |
| `site/ebook.html` | 전자책: 수업과 같은 원고(풀이 글·그림·요약·확인 문제)를 책처럼 넘겨 읽는다. 목차·글자 크기·바탕색·이어 읽기 | 같은 `course/build.mjs` 가 `course/src/ebook.html`·`ebook.js` 로 조립 |
| `site/book.html` | 학습서: 장별 설명, 시험 직전 총정리, 시간 재는 50문항 모의고사, 20일 계획 | `book/book.html` 그대로 (claude.ai 아티팩트 "AWS DEA-C01 학습서"의 사본) |

공개 주소: 코스 https://hava12.github.io/dea-c01/ · 전자책 https://hava12.github.io/dea-c01/site/ebook.html · 학습서 https://hava12.github.io/dea-c01/site/book.html

Pages 는 main 브랜치 루트를 그대로 내보낸다. 저장소 맨 위 `index.html` 은 `site/` 로 넘겨 주는 한 줄짜리 페이지이고, `.nojekyll` 로 Jekyll 변환을 끈다. push 하면 1~2분 뒤 같은 주소에 반영된다.

진행 상황(2026-12-27): 수업 18개 전체에 풀이 글을 넣고 전자책을 추가. 그 전까지: 개요와 Task 1.1~4.5 수업 18개(241단계), 문제 130개(연습·심화 8묶음 + 모의고사), 용어 162개 완성.

## 고치고 올리기

```sh
node course/build.mjs     # 검사 후 site/index.html·ebook.html 조립, book/book.html 을 site/ 로 복사
git add -A && git commit -m "…" && git push   # main 에 올리면 Pages 가 다시 만든다
```

- `course/deploy.sh` 는 OCI 오브젝트 스토리지 버킷에 올리는 스크립트다. 2026-12-18 에 Pages 만 쓰기로 해서 지금은 쓰지 않는다. 다시 쓰려면 버킷형 쓰기 PAR URL 을 `~/.config/dea-c01.par` 에 한 줄로 두고(chmod 600. 주소 자체가 쓰기 권한이라 git·채팅에 넣지 않는다) 실행한다. 올린 뒤 content-md5 로 확인까지 한다.
- 진도·답은 브라우저 localStorage 에 `dea:` 접두사로 남는다(감정평가 코스 `ac:` 와 같은 출처를 써도 섞이지 않게).

## 코스 소스 (`course/src/`)

| 파일 | 내용 |
| --- | --- |
| `00-engine.html` | 화면·스타일·엔진. 장면 종류(바닥·서비스 상자 모양 14종·관문·사람·화살표·달리는 것·이름표)는 엔진 머리 주석에 정리돼 있다 |
| `world.js` | 목차(`Course.root`)와 그림 도우미 `W` (데이터 지도 `W.map`, 서비스 상자 `W.svc` 등) |
| `terms.js` | 용어 사전. 수업 글 속 같은 낱말이 점선 밑줄로 이어진다 |
| `lessons/*.js` | 수업 하나 = 파일 하나 = `Course.lesson({...})`. `intro.js` 개요, `dN-M.js` 는 Task N.M |
| `story/*.js` | 수업별 풀이 글. `Course.story("d1-1", { 1: [문단…] })` 꼴로 단계마다 붙고, 짧은 요약 위에 나온다. 처음 배우는 사람 기준으로 상황 → 이유 → 해결 → 시험에서 고르는 법 순서로 쓴다 |
| `ebook.html` · `ebook.js` | 전자책 껍데기와 쪽 넘김. 글은 여기 적지 않고 `lessons/`·`story/` 를 고치면 함께 바뀐다 |
| `drills.js` | 문제 130개. `course/tools/make-drills.mjs` 가 `book/book.html` 의 문제 은행에서 만든다(직접 고치지 않음) |

- 주소는 `#수업id/단계번호` 꼴이다 (예: `#d1-1/3`, 문제는 `#q1-a/2`, 모의고사 `#qm-a`).
- 수업 '정리' 단계의 `topics` 와 문제의 `topic`(예: `Task 1.1 · 데이터 수집`)이 같으면 서로 링크된다.
- `node course/build.mjs --check` 는 모든 장면(문제는 보기마다)을 실제 엔진으로 그려 보고, 단계 모양·정답 수·좌표·이름표 수를 검사한다. 오류가 있으면 조립하지 않는다.

## 화면 확인

```sh
python3 -m http.server 8791 --bind 127.0.0.1 --directory site &
course/shot.sh /tmp/shots d1-1/1 d1-1/2          # 헤드리스 Chrome 1440x900
python3 course/sheet.py /tmp/sheet.png /tmp/shots/d1-1-1.png /tmp/shots/d1-1-2.png   # 그림 칸만 모아 한 장으로
node course/build.mjs --only d2- --out p-d2      # 일부 수업만 넣어 site/p-d2/ 로 미리 보기
```

## 근거

- 시험 사실: AWS DEA-C01 시험 가이드·시험 페이지 (2026-12-18 기준, 응시 전 다시 확인)
- 수업 내용과 문제: 학습서(`book/book.html`)의 같은 Task 절. 최근 바뀐 수치는 학습서 끝 "최근 변경 사항" 링크
