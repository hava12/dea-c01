# AWS DEA-C01 학습 자료

AWS Certified Data Engineer – Associate(DEA-C01) 공부용 HTML 두 개. 둘 다 파일 하나로 끝나고, Oracle 오브젝트 스토리지 공개 버킷에 올려 주소로 연다.

| 파일 | 무엇 | 원본 |
| --- | --- | --- |
| `site/index.html` | 입체 그림으로 쌓아 가는 수업(감정평가사 코스와 같은 엔진). 개요 + Task 17개 + 문제 130개 + 용어 사전 | `course/src/` 를 `course/build.mjs` 로 조립 |
| `site/book.html` | 학습서: 장별 설명, 시험 직전 총정리, 시간 재는 50문항 모의고사, 20일 계획 | `book/book.html` 그대로 (claude.ai 아티팩트 "AWS DEA-C01 학습서"의 사본) |

공개 주소는 버킷을 만든 뒤 `course/deploy.sh` 가 출력하는 `확인됨:` 줄의 주소다. 저장소 맨 위 `index.html` 은 GitHub Pages 에서 `site/` 로 넘겨 주는 한 줄짜리 페이지다(`.nojekyll` 로 Jekyll 변환을 끔).

진행 상황(2026-12-18): 개요·Task 1.1 수업, 문제 130개, 용어 사전 완성. Task 1.2~4.5 수업은 작성 중이라 목차에 '준비 중'으로 보인다.

## 고치고 올리기

```sh
node course/build.mjs     # 검사 후 site/index.html 조립, book/book.html 을 site/ 로 복사
course/deploy.sh          # site/index.html · site/book.html 을 버킷에 덮어쓰고 content-md5 로 확인
course/deploy.sh book.html  # 하나만
```

- 쓰기 열쇠(버킷형 PAR URL)는 `~/.config/dea-c01.par` 에 한 줄로 둔다(chmod 600). 그 주소 자체가 쓰기 권한이므로 git·채팅에 넣지 않는다.
- 오브젝트 스토리지에는 부분 수정이 없다. 같은 이름으로 전체를 덮어쓰고, 객체가 `no-cache` 라 새로 고침하면 바로 보인다.
- 진도·답은 브라우저 localStorage 에 `dea:` 접두사로 남는다(감정평가 코스 `ac:` 와 같은 출처를 써도 섞이지 않게).

## 코스 소스 (`course/src/`)

| 파일 | 내용 |
| --- | --- |
| `00-engine.html` | 화면·스타일·엔진. 장면 종류(바닥·상자·공장·문·사람·화살표·달리는 것·이름표)는 엔진 머리 주석에 정리돼 있다 |
| `world.js` | 목차(`Course.root`)와 그림 도우미 `W` (데이터 지도 `W.map`, 서비스 상자 `W.svc` 등) |
| `terms.js` | 용어 사전. 수업 글 속 같은 낱말이 점선 밑줄로 이어진다 |
| `lessons/*.js` | 수업 하나 = 파일 하나 = `Course.lesson({...})`. `intro.js` 개요, `dN-M.js` 는 Task N.M |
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
