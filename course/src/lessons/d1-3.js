/* Task 1.3 데이터 파이프라인 오케스트레이션 (도메인 1 · Skill 1.3.1~1.3.4)
 * 근거: 학습서(book.html) 1장 Task 1.3, 3장 실전 디테일(자동화 · 모니터링), 시험 직전 총정리 도메인 1 표, 1장 · 모의고사 문제 풀이 해설.
 * 수치: Standard 최대 1년 · Express 최대 5분, Step Functions 상태 입출력 최대 256KiB (2026-12 기준).
 * 그림 좌표: x 0~15.4(오른쪽 아래), y 0~10.6(왼쪽 아래).
 * 달리는 꾸러미의 이름표는 꾸러미 오른쪽에 붙어 길을 따라 쓸고 지나가므로, 다른 이름표는 길에서 멀리(맨 뒤 · 맨 앞) 둔다. */
(() => {
  const T = "Task 1.3 · 파이프라인 오케스트레이션";
  const { svc, link, tag, flat, person } = W;
  const ground = W.ground();

  // ── 서비스 고르기: 질문 두 개를 지나 Step Functions로 ─────────────────────
  const pick = () => [
    ...ground,
    ...svc("eb", 0.2, 5.4, 1.3, 1.6, 0.8, "EventBridge · 시작 신호", { info: "EventBridge: 스케줄과 이벤트 라우팅으로 워크플로를 시작. 복잡한 분기 · 재시도는 Step Functions에 맡김" }),
    flat("main", 1.6, 5.6, 11.0, 1.2, "road", "새 파이프라인이 질문 두 개를 차례로 지나감"),
    flat("turn", 11.4, 2.6, 1.2, 3.0, "road", "아니오 · 아니오 → Step Functions"),
    flat("to-mw", 3.2, 2.2, 1.2, 3.4, "road", "질문 ①에 예 → MWAA"),
    flat("to-gw", 7.2, 2.2, 1.2, 3.4, "road", "질문 ②에 예 → Glue Workflows"),
    { t: "gate", id: "q1", from: [3.8, 5.6], to: [3.8, 6.8], info: "질문 ①: 기존 Airflow DAG가 이미 있나? 예 → MWAA" },
    { t: "gate", id: "q2", from: [7.8, 5.6], to: [7.8, 6.8], info: "질문 ②: Glue Job끼리만 순서를 잇나? 예 → Glue Workflows" },
    ...svc("mwaa", 3.0, 0.4, 1.6, 1.6, 1.4, "MWAA · 기존 Airflow DAG", { info: "MWAA: 관리형 Airflow. 기존 DAG를 코드 변경 최소로 옮김. DAG · 플러그인 · requirements.txt를 S3에 올리고 VPC 안에서 실행" }),
    ...svc("gwf", 6.9, 0.4, 1.8, 1.6, 1.0, "Glue Workflows · Glue끼리만", { kind: "flow", info: "Glue Workflows: Crawler와 Glue Job을 트리거로 이어 붙임. Glue 안에서 간단히" }),
    ...svc("sfn", 11.2, 0.3, 1.8, 1.8, 1.8, "Step Functions · 여러 서비스", { mat: "m-subject", tone: "accent", info: "Step Functions: AWS 서비스를 서버리스로 연결. Retry · Catch, .sync 통합, Map" }),
    { t: "runner", kind: "packet", route: [[1.6, 6.2], [12.0, 6.2], [12.0, 2.8]], base: "새 파이프라인", stop: "end",
      gates: [{ at: [3.8, 6.2], label: "기존 DAG 없음 → 지나감" }, { at: [7.8, 6.2], label: "여러 서비스 → 지나감" }] },
  ];

  // ── 실행 유형: Standard 하나는 길게, Express 여럿은 짧게 ──────────────────
  const types = () => [
    ...ground,
    flat("std", 0.8, 1.6, 13.0, 1.2, "road", "Standard 실행 하나: 최대 1년. 상태를 지날 때마다(상태 전환) 과금"),
    ...[4.4, 7.6, 10.8].map((x, i) => ({ t: "gate", id: "st" + i, from: [x, 1.6], to: [x, 2.8], info: "상태 전환: Standard는 상태 전환 횟수로 과금" })),
    tag("std", [1.2, 1.0, 0.1], ["Standard · 최대 1년"], { tone: "accent", info: "Standard: 최대 1년, 정확히 한 번(exactly-once), 실행 이력 보관. 오래 걸리는 ETL" }),
    flat("exp", 0.8, 6.8, 13.0, 1.2, "stream", "Express 실행 여럿: 각각 최대 5분. 실행 횟수와 시간으로 과금"),
    ...Array.from({ length: 14 }, (_, i) => ({ t: "box", id: "ex" + i, x: 1.2 + i * 0.88, y: 7.15, w: 0.5, d: 0.5, h: 0.35, mat: "m-lb", info: "Express 실행 하나: 몇 초 만에 끝나는 짧은 실행" })),
    tag("exp", [1.4, 7.4, 0.5], ["Express · 최대 5분"], { tone: "good", info: "Express: 최대 5분, 최소 한 번(at-least-once), 대량 · 단시간 실행에 쌈" }),
    tag("exp-mid", [7.4, 7.4, 0.5], ["초당 수천 건 · 몇 초씩"]),
    tag("exp-end", [12.8, 7.4, 0.5], ["실행 횟수 · 시간으로 과금"]),
    { t: "runner", kind: "packet", route: [[1.0, 2.2], [11.4, 2.2]], base: "야간 ETL 실행 하나", stop: "end",
      gates: [{ at: [4.4, 2.2], label: "상태 전환 1 · 과금" }, { at: [7.6, 2.2], label: "상태 전환 2 · 과금" }, { at: [10.8, 2.2], label: "상태 전환 3 · 과금" }] },
  ];

  // ── 통합 패턴 셋: 호출만 · 끝날 때까지 · 응답 올 때까지 ─────────────────────
  const patterns = () => [
    ...ground,
    flat("pl", 0.4, 4.8, 12.8, 1.2, "road", "Step Functions 워크플로의 상태가 차례로 실행되는 길"),
    { t: "gate", id: "p1", from: [3.6, 4.8], to: [3.6, 6.0], info: "① Request Response: 호출만 하고 바로 다음 단계로" },
    { t: "gate", id: "p2", from: [8.0, 4.8], to: [8.0, 6.0], info: "② Run a Job(.sync): Glue · EMR · ECS 작업이 끝날 때까지 기다림" },
    { t: "gate", id: "p3", from: [11.6, 4.8], to: [11.6, 6.0], info: "③ Wait for Callback(.waitForTaskToken): 토큰을 넘기고 SendTaskSuccess 응답이 올 때까지 멈춤" },
    ...svc("p-lam", 3.0, 0.3, 1.4, 1.4, 0.9, "Request Response · 호출만", { kind: "compute", info: "Lambda 호출(Request Response): 결과를 기다리지 않고 바로 다음 상태로" }),
    ...svc("p-glue", 7.0, 0.3, 2.0, 1.6, 1.0, ".sync · 끝날 때까지 기다림", { kind: "compute", mat: "m-subject", tone: "accent", info: "Glue Job(.sync): 작업이 끝날 때까지 기다린 뒤 다음 상태로" }),
    link("p1-l", [3.7, 1.0, 0.9], [3.6, 5.2, 1.0], { kind: "ask", lift: 0.4 }),
    link("p2-l", [8.0, 1.1, 1.0], [8.0, 5.2, 1.0], { kind: "ask", lift: 0.4 }),
    { t: "doc", id: "token", x: 12.2, y: 9.0, w: 1.2, d: 1.0, h: 0.4, info: "작업 토큰(.waitForTaskToken): 워크플로가 외부에 넘기는 표. 이 토큰으로 SendTaskSuccess를 보내야 다시 진행" },
    tag("token", [12.8, 9.5, 0.45], [".waitForTaskToken"], { info: "작업 토큰(.waitForTaskToken): 워크플로가 외부에 넘기는 표. 이 토큰으로 SendTaskSuccess를 보내야 다시 진행" }),
    person("appr", 9.0, 10.2, ["승인 담당자"], { mat: "p-a", info: "승인 담당자: 토큰을 받아 검토한 뒤 SendTaskSuccess로 응답. 몇 시간이 걸려도 그동안 워크플로는 비용 없이 멈춤" }),
    link("p3-t", [11.6, 5.6, 1.0], [12.8, 9.5, 0.4], { kind: "ask", lift: 0.5, info: "토큰을 외부(승인 담당자)에 넘기고 멈춤" }),
    link("p3-p", [12.6, 9.6, 0.4], [9.1, 10.1, 1.2], { kind: "ask", lift: 0.4 }),
    link("p3-ok", [9.0, 10.0, 1.4], [11.6, 5.4, 1.0], { kind: "ask", lift: 1.0, info: "SendTaskSuccess: 토큰과 함께 응답하면 워크플로가 다시 진행" }),
    { t: "runner", kind: "packet", route: [[0.4, 5.4], [13.2, 5.4]], base: "워크플로 실행", stop: "end",
      gates: [{ at: [3.6, 5.4], label: "① 호출만 하고 바로 다음" }, { at: [8.0, 5.4], label: "② Glue 끝날 때까지 기다림" }, { at: [11.6, 5.4], label: "③ 승인 응답 받고 진행" }] },
  ];

  // ── 오류 처리: Retry 두 번 → Catch → SNS ─────────────────────────────────
  const retry = () => [
    ...ground,
    flat("rl", 0.4, 4.8, 9.8, 1.2, "road", "Task 상태: Glue 작업을 호출"),
    flat("rc", 9.0, 6.0, 1.2, 3.0, "road", "Catch 경로: 재시도가 모두 실패하면 대체 상태로"),
    flat("rn", 10.2, 4.8, 2.4, 1.2, "road", "성공하면 다음 상태로"),
    { t: "gate", id: "r1", from: [3.6, 4.8], to: [3.6, 6.0], warn: true, info: "Retry 1: ErrorEquals에 맞는 오류면 IntervalSeconds 뒤 다시 시도" },
    { t: "gate", id: "r2", from: [6.8, 4.8], to: [6.8, 6.0], warn: true, info: "Retry 2: BackoffRate만큼 간격을 늘려 다시 시도(지수 백오프). MaxAttempts까지" },
    { t: "gate", id: "rcatch", from: [9.0, 7.2], to: [10.2, 7.2], warn: true, info: "Catch: 재시도 후에도 실패하면 대체 상태(알림, 정리)로 보냄" },
    ...svc("r-glue", 4.4, 0.4, 2.2, 1.8, 1.0, "Glue Job · Task 상태", { kind: "compute", info: "Task 상태: Glue 작업을 실행. 이 상태에 Retry와 Catch를 선언함 (코드 없이)" }),
    link("r-g1", [5.5, 1.3, 1.0], [3.6, 5.2, 1.0], { kind: "ask", lift: 0.4 }),
    link("r-g2", [5.5, 1.3, 1.0], [6.8, 5.2, 1.0], { kind: "ask", lift: 0.4 }),
    ...svc("r-next", 12.0, 0.6, 1.8, 1.6, 1.4, ["다음 상태", "Redshift 적재"], { info: "성공하면 다음 상태(Redshift 적재)로 진행" }),
    link("r-ok", [11.4, 5.4, 0.2], [12.9, 1.4, 1.4], { kind: "ask", lift: 0.6 }),
    ...svc("r-sns", 7.4, 9.0, 1.6, 1.2, 0.8, "SNS · 실패 알림", { mat: "m-subject", tone: "warn", info: "SNS 알림 상태: Catch가 보낸 실패 정보를 담당자에게 푸시" }),
    person("r-own", 3.6, 10.2, ["담당자 · 이메일"], { info: "담당자: SNS 구독(이메일)으로 실패를 바로 받음" }),
    link("r-mail", [8.2, 9.6, 0.8], [3.7, 10.2, 1.3], { flow: true, lift: 0.4 }),
    { t: "runner", kind: "packet", route: [[0.4, 5.4], [9.6, 5.4], [9.6, 8.8]], base: "Glue 작업 호출", tone: "warn", stop: "end",
      gates: [{ at: [3.6, 5.4], label: "실패 → 재시도 1" }, { at: [6.8, 5.4], label: "실패 → 재시도 2 · 간격 늘림" }, { at: [9.6, 7.2], label: "끝내 실패 → Catch" }] },
  ];

  // ── MWAA: S3에 올린 파일로 움직이는 관리형 Airflow ───────────────────────
  const WRK = [[8.4, 1.0], [8.4, 2.8], [8.4, 4.6]];
  const mwaa = () => [
    ...ground,
    { t: "slab", id: "m-s3", x: 0.4, y: 3.0, w: 2.8, d: 4.4, h: 0.14, mat: "m-lot", info: "S3 버킷: MWAA가 DAG · 플러그인 · requirements.txt를 읽어 가는 곳" },
    { t: "doc", id: "dags", x: 0.7, y: 3.3, w: 2.2, d: 0.9, h: 0.35, z: 0.14, info: "dags/: DAG 파일(Python)을 올리는 폴더" },
    { t: "doc", id: "plug", x: 0.7, y: 4.6, w: 2.2, d: 0.9, h: 0.35, z: 0.14, info: "plugins.zip: 사용자 플러그인" },
    { t: "box", id: "req", x: 0.7, y: 5.9, w: 2.2, d: 0.9, h: 0.35, z: 0.14, mat: "m-subject", info: "requirements.txt: 필요한 Python 패키지 목록. 고쳐서 올린 뒤 환경을 업데이트해야 설치됨. 설치 오류는 CloudWatch의 requirements 설치 로그에서 확인" },
    tag("dags", [1.8, 3.75, 0.55], ["S3 · dags/"]),
    tag("req", [1.8, 6.35, 0.55], ["requirements.txt"], { tone: "accent" }),
    flat("m-vpc", 4.6, 0.6, 6.4, 5.8, "fence", "MWAA 환경: VPC 안에서 실행. 노드에 직접 접속할 수 없음"),
    ...svc("m-sch", 5.4, 1.2, 1.8, 1.6, 1.4, "MWAA 스케줄러 · VPC 안", { kind: "flow", mat: "m-subject", tone: "accent", info: "스케줄러: S3의 DAG를 읽어 태스크를 워커에 나눔. 환경 클래스로 스케줄러 크기를 정함" }),
    ...WRK.flatMap(([x, y], i) => svc("m-w" + i, x, y, 1.4, 1.4, 0.9, "워커 · 직접 접속 불가", { kind: "compute", tag: i === 0, info: "워커: 태스크를 실행. 최소 · 최대 워커 수로 자동 확장. SSH 같은 직접 접속은 안 됨" })),
    ...WRK.map(([x, y], i) => link("m-sw" + i, [6.3, 2.0, 1.4], [x + 0.7, y + 0.7, 0.9], { kind: "ask", lift: 0.4 })),
    link("m-read", [1.8, 4.4, 0.5], [6.3, 2.0, 1.4], { flow: true, lift: 0.8 }),
    ...svc("m-cw", 12.4, 0.6, 1.8, 1.4, 0.9, "CloudWatch Logs", { info: "로그: DAG 처리 · 스케줄러 · 워커 · 태스크 로그와 requirements 설치 로그가 CloudWatch에 남음" }),
    link("m-log", [9.1, 1.7, 0.9], [13.3, 1.3, 1.0], { flow: true, lift: 0.6 }),
    ...svc("m-sec", 12.4, 3.6, 1.6, 1.4, 0.9, "Secrets Manager · 연결 정보", { info: "Secrets Manager 백엔드: Airflow 연결 · 변수를 저장" }),
    link("m-secl", [9.1, 3.5, 0.9], [13.2, 4.3, 0.9], { kind: "ask", lift: 0.5 }),
    ...svc("m-glue", 6.0, 8.2, 1.8, 1.6, 0.9, "Glue Job", { info: "DAG의 태스크가 실행하는 Glue 작업" }),
    ...svc("m-rs", 9.8, 8.4, 1.6, 1.6, 1.4, "Redshift", { info: "DAG의 태스크가 적재하는 Redshift" }),
    link("m-t1", [9.1, 5.3, 0.9], [6.9, 9.0, 0.9], { kind: "ask", lift: 0.5 }),
    link("m-t2", [9.1, 5.3, 0.9], [10.6, 9.2, 1.4], { kind: "ask", lift: 0.5 }),
    person("m-eng", 4.0, 9.6, ["엔지니어"], { info: "엔지니어: 패키지가 필요하면 requirements.txt를 고쳐 S3에 올리고 환경을 업데이트함" }),
    link("m-up", [4.0, 9.6, 1.4], [1.8, 6.35, 0.5], { kind: "ask", lift: 0.5 }),
    link("m-no", [4.1, 9.5, 1.4], [9.1, 5.3, 0.9], { kind: "claim", lift: 0.6, info: "노드에 SSH로 접속해 pip로 설치하는 방법은 쓸 수 없음" }),
  ];

  // ── Glue 워크플로: 이벤트 트리거 → Crawler → 조건부 → Job A → 조건부 → Job B ─────
  const gwf = () => [
    ...ground,
    { t: "slab", id: "w-s3", x: 0.3, y: 2.6, w: 2.4, d: 2.4, h: 0.14, mat: "m-lot", info: "S3: 파트너가 파일을 올리는 곳. 짧은 시간에 여러 개가 몰려 들어옴" },
    ...Array.from({ length: 4 }, (_, i) => ({ t: "doc", id: "wf" + i, x: 0.6 + (i % 2) * 1.0, y: 2.9 + Math.floor(i / 2) * 1.0, w: 0.7, d: 0.7, h: 0.25, z: 0.14, bg: true })),
    tag("w-s3", [1.4, 3.8, 0.3], ["S3 · 파트너 파일"]),
    ...svc("w-eb", 0.4, 7.4, 1.8, 1.2, 0.8, "EventBridge · 파일 이벤트", { info: "EventBridge: S3 객체 생성 이벤트를 받아 Glue 워크플로의 이벤트 트리거로 보냄" }),
    link("w-ev", [1.4, 3.8, 0.3], [1.3, 8.0, 0.8], { flow: true, lift: 0.6 }),
    link("w-go", [1.3, 8.0, 0.8], [3.2, 5.6, 0.2], { kind: "ask", lift: 0.5 }),
    flat("w-road", 3.0, 5.0, 11.6, 1.2, "road", "Glue 워크플로: 트리거가 다음 단계를 시작함"),
    { t: "gate", id: "w-t1", from: [4.4, 5.0], to: [4.4, 6.2], info: "EventBridge 이벤트 트리거: 이벤트 개수나 대기 시간 기준으로 묶어(batching) 한 번만 실행" },
    { t: "gate", id: "w-t2", from: [8.0, 5.0], to: [8.0, 6.2], info: "조건부 트리거: Crawler가 성공하면 Job A 시작" },
    { t: "gate", id: "w-t3", from: [11.6, 5.0], to: [11.6, 6.2], info: "조건부 트리거: Job A가 성공하면 Job B 시작" },
    ...svc("w-cr", 4.8, 0.4, 2.0, 1.8, 0.9, "Crawler · 스키마 갱신", { kind: "compute", info: "Crawler: 새 파일의 스키마를 읽어 Data Catalog 테이블을 갱신" }),
    ...svc("w-a", 8.4, 0.4, 2.0, 1.8, 0.9, "Glue Job A · 변환", { info: "Glue Job A: 정제 · 변환" }),
    ...svc("w-b", 12.0, 0.4, 2.0, 1.8, 0.9, "Glue Job B · 집계", { info: "Glue Job B: 집계" }),
    ...[[5.8, 4.4], [9.4, 8.0], [13.0, 11.6]].map(([bx, gx], i) => link("w-l" + i, [bx, 1.3, 0.9], [gx, 5.4, 1.0], { kind: "ask", lift: 0.4 })),
    { t: "doc", id: "w-rp", x: 7.0, y: 8.6, w: 1.6, d: 1.2, h: 0.5, info: "실행 속성(run properties): 워크플로 실행 하나 안에서 단계끼리 값을 주고받음" },
    tag("w-rp", [7.8, 9.2, 0.55], ["실행 속성 · 값 공유"], { info: "실행 속성(run properties): 워크플로 실행 하나 안에서 단계끼리 값을 주고받음" }),
    link("w-rp1", [7.8, 9.2, 0.5], [8.0, 5.8, 1.0], { kind: "ask", lift: 0.4 }),
    link("w-rp2", [7.8, 9.2, 0.5], [11.6, 5.8, 1.0], { kind: "ask", lift: 0.6 }),
    { t: "runner", kind: "packet", route: [[3.0, 5.6], [14.4, 5.6]], base: "파일 묶음", stop: "end",
      gates: [{ at: [4.4, 5.6], label: "묶어서 한 번 실행" }, { at: [8.0, 5.6], label: "Crawler 성공 → Job A" }, { at: [11.6, 5.6], label: "Job A 성공 → Job B" }] },
  ];

  // ── 탄탄한 파이프라인: 원본 보관 · 재시도 · 멱등 · DLQ ───────────────────────
  const robust = () => [
    ...ground,
    { t: "slab", id: "o-raw", x: 0.4, y: 3.6, w: 2.4, d: 4.0, h: 0.14, mat: "m-lot", info: "S3 원본: 수집한 그대로 보관. 로직을 고치면 여기서 다시 처리" },
    ...Array.from({ length: 4 }, (_, i) => ({ t: "doc", id: "od" + i, x: 0.8, y: 3.9 + i * 0.9, w: 1.6, d: 0.6, h: 0.25, z: 0.14, bg: true })),
    tag("o-raw", [1.6, 5.6, 0.3], ["S3 원본 · 그대로 보관"]),
    flat("o-road", 3.0, 5.0, 6.4, 1.2, "road", "원본 → 변환 → 결과"),
    { t: "gate", id: "o-retry", from: [4.6, 5.0], to: [4.6, 6.2], warn: true, info: "재시도와 지수 백오프: 일시 오류면 간격을 늘려 가며 다시 시도" },
    tag("o-retry", [4.6, 5.6, 0.55], ["재시도 · 지수 백오프"], { tone: "warn" }),
    ...svc("o-glue", 6.6, 0.8, 2.0, 1.8, 1.0, "Glue Job · 멱등하게", { kind: "compute", mat: "m-subject", tone: "accent", info: "멱등한 단계: 같은 입력으로 다시 돌려도 결과가 같음. 덮어쓰기, MERGE, 중복 키 제거" }),
    link("o-in", [2.6, 5.6, 0.2], [7.6, 1.7, 1.0], { flow: true, lift: 1.0 }),
    link("o-out", [7.6, 1.7, 1.0], [11.6, 6.4, 0.3], { flow: true, lift: 1.0 }),
    link("o-re", [1.6, 5.0, 0.3], [7.0, 1.4, 1.0], { kind: "ask", lift: 2.2, label: "로직 고친 뒤 다시 처리", info: "원본이 S3에 그대로 있으므로 변환 로직을 고친 뒤 다시 처리할 수 있음" }),
    ...[3.2, 4.6, 6.0, 7.4].map((y, i) => ({ t: "slab", id: "op" + i, x: 10.0, y, w: 4.6, d: 1.1, h: 0.14, mat: i === 3 ? "m-subject" : "m-lot", info: i === 3 ? "다시 처리한 결과: 덮어쓰기 · MERGE · 중복 키 제거로 처음과 같은 결과" : "이전 결과" })),
    tag("op3", [12.3, 7.95, 0.3], ["다시 돌려도 결과 같음"], { tone: "good" }),
    ...svc("o-dlq", 4.0, 8.6, 2.0, 1.0, 0.6, "DLQ · 끝내 실패한 메시지", { kind: "queue", mat: "m-lc", tone: "warn", info: "DLQ(배달 못 한 메시지 대기열): 재시도해도 실패한 메시지를 따로 모아 원인을 고친 뒤 다시 처리" }),
    link("o-fail", [4.6, 5.8, 1.0], [5.0, 9.1, 0.6], { kind: "claim", lift: 0.4 }),
    flat("o-sl", 6.2, 0.3, 3.0, 2.8, "region", "서버리스 · 관리형 서비스: 확장과 가용성을 AWS가 맡음"),
  ];

  // ── 알림: 실패 이벤트 → EventBridge 규칙 → SNS → 이메일 · SQS ────────────────
  const notify = () => [
    ...ground,
    ...svc("n-glue", 0.6, 0.6, 2.0, 1.8, 1.0, "Glue Job · FAILED", { kind: "compute", mat: "m-lc", tone: "warn", info: "Glue 작업이 실패하면 상태 변경 이벤트(FAILED)가 EventBridge로 감" }),
    ...svc("n-eb", 4.4, 2.4, 2.2, 1.2, 0.8, "EventBridge 규칙 · 상태 변경", { info: "EventBridge 규칙: Glue Job 상태 변경 이벤트 중 FAILED를 골라 SNS로 보냄" }),
    link("n-ev", [1.6, 1.5, 1.0], [5.5, 3.0, 0.8], { kind: "claim", lift: 0.6 }),
    ...svc("n-sns", 8.0, 3.6, 2.4, 1.2, 0.8, "SNS 토픽 · 즉시 푸시", { mat: "m-subject", tone: "accent", info: "SNS: 발행-구독(pub/sub). 이메일, SMS, Lambda, SQS, HTTP로 즉시 푸시" }),
    link("n-pub", [5.5, 3.0, 0.8], [9.2, 4.2, 0.8], { flow: true, lift: 0.6 }),
    person("n-own", 8.8, 9.0, ["담당자 · 이메일"], { mat: "p-a", info: "담당자: SNS 이메일 구독으로 실패 알림을 바로 받음" }),
    link("n-mail", [9.2, 4.2, 0.8], [8.8, 9.0, 1.3], { flow: true, lift: 0.8 }),
    ...svc("n-sqs", 12.2, 2.2, 2.4, 1.0, 0.6, "SQS · 쌓아 두는 대기열", { info: "SQS: 메시지를 쌓아 두고 소비자가 가져가는 대기열. 생산자와 소비자의 속도 차이를 흡수" }),
    link("n-q", [9.2, 4.2, 0.8], [13.4, 2.7, 0.6], { flow: true, lift: 0.6 }),
    ...svc("n-lam", 12.6, 6.4, 1.4, 1.4, 0.9, "Lambda · 자기 속도로 가져감", { info: "소비자(Lambda): SQS에서 메시지를 가져가 처리. 처리 중인 메시지는 가시성 타임아웃 동안 숨겨짐" }),
    link("n-poll", [13.3, 7.1, 0.9], [13.4, 2.7, 0.6], { kind: "ask", lift: 0.6 }),
  ];

  // ── 디테일 ①: Distributed Map과 256KiB 한도 ─────────────────────────────
  const KID = [0.4, 1.4, 2.4, 3.4];
  const dmap = () => [
    ...ground,
    { t: "slab", id: "d-s3", x: 0.4, y: 0.4, w: 2.6, d: 3.6, h: 0.14, mat: "m-lot", info: "S3: 처리할 객체가 아주 많음" },
    ...Array.from({ length: 9 }, (_, i) => ({ t: "doc", id: "dd" + i, x: 0.7 + (i % 3) * 0.8, y: 0.7 + Math.floor(i / 3) * 1.1, w: 0.55, d: 0.55, h: 0.22, z: 0.14, bg: true })),
    tag("d-s3", [1.7, 2.2, 0.4], ["S3 · 객체 목록"]),
    ...svc("d-map", 5.4, 1.0, 2.0, 2.0, 1.2, "Distributed Map · 병렬", { kind: "flow", mat: "m-subject", tone: "accent", info: "Map · Distributed Map: 항목 · S3 객체를 병렬로 처리. Distributed Map은 하위 실행을 많이 띄움" }),
    link("d-in", [1.7, 2.2, 0.2], [6.4, 2.0, 1.2], { flow: true, lift: 0.6 }),
    ...KID.map((y, i) => ({ t: "box", id: "dc" + i, x: 8.6, y, w: 0.9, d: 0.9, h: 0.5, mat: "m-lb", kind: "compute", info: "하위 실행: 객체 묶음 하나를 처리" })),
    ...KID.map((y, i) => link("dl" + i, [6.4, 2.0, 1.2], [9.05, y + 0.45, 0.5], { kind: "ask", lift: 0.3 })),
    tag("dc0", [9.05, 0.85, 0.55], ["하위 실행 · 병렬"]),
    { t: "slab", id: "d-out", x: 11.6, y: 0.2, w: 3.4, d: 3.4, h: 0.14, mat: "m-subject", info: "ResultWriter: Distributed Map의 결과를 S3에 씀" },
    tag("d-out", [13.3, 1.9, 0.2], ["ResultWriter · 결과는 S3에"]),
    ...KID.map((y, i) => link("dw" + i, [9.05, y + 0.45, 0.5], [13.3, 1.9, 0.2], { flow: true, lift: 0.4 })),
    ...svc("d-next", 8.0, 7.6, 1.8, 1.6, 1.0, "다음 상태 · S3 경로만", { kind: "flow", info: "다음 상태: 결과 자체가 아니라 S3 경로만 받음(claim check)" }),
    link("d-pass", [13.3, 1.9, 0.2], [8.9, 8.4, 1.0], { flow: true, lift: 1.0, info: "claim check: 큰 결과는 S3에 쓰고 상태 사이에는 경로만 넘김" }),
    link("d-big", [6.4, 2.0, 1.2], [8.6, 8.0, 1.0], { kind: "claim", lift: 0.5, info: "상태 입출력은 최대 256KiB. 결과를 그대로 넘기면 States.DataLimitExceeded" }),
    tag("d-warn", [5.0, 7.0, 0.1], ["그대로 넘기면 DataLimitExceeded"], { tone: "warn", info: "상태 입출력은 최대 256KiB. 넘으면 States.DataLimitExceeded" }),
  ];

  // ── 디테일 ②: SNS 메시지 필터링 · FIFO 팬아웃 ────────────────────────────
  const filter = () => [
    ...ground,
    ...svc("f-pub", 0.6, 0.6, 1.6, 1.6, 1.0, "파이프라인 이벤트", { kind: "compute", info: "발행자: 파이프라인이 성공 · 실패 · 정산 같은 이벤트를 SNS 토픽에 발행" }),
    ...svc("f-sns", 4.0, 1.0, 2.4, 1.4, 0.8, "SNS 토픽 · 필터링 정책", { kind: "queue", mat: "m-subject", tone: "accent", info: "SNS 메시지 필터링 정책: 구독자마다 원하는 메시지만 받음" }),
    link("f-p", [1.4, 1.4, 1.0], [5.2, 1.7, 0.8], { flow: true, lift: 0.5 }),
    ...svc("f-q1", 10.0, 0.4, 2.4, 1.0, 0.6, "SQS 정산 · 정산 이벤트만", { info: "정산 대기열: 필터링 정책으로 정산 이벤트만 받음" }),
    ...svc("f-q2", 10.4, 3.6, 2.4, 1.0, 0.6, "SQS 로그 · 필터 없음", { info: "로그 대기열: 필터가 없어 모든 메시지를 받음" }),
    person("f-own", 9.0, 6.0, ["담당자 · 실패만"], { mat: "p-a", info: "담당자: 필터링 정책으로 실패 메시지만 이메일로 받음" }),
    link("f-1", [5.2, 1.7, 0.8], [11.2, 0.9, 0.6], { flow: true, lift: 0.6 }),
    link("f-2", [5.2, 1.7, 0.8], [11.6, 4.1, 0.6], { flow: true, lift: 0.6 }),
    link("f-3", [5.2, 1.7, 0.8], [9.0, 6.0, 1.3], { flow: true, lift: 0.6 }),
    flat("f-fifo", 0.4, 7.0, 6.6, 3.2, "region", "순서가 필요한 팬아웃: SNS FIFO 토픽 + SQS FIFO 대기열"),
    ...svc("f-sf", 0.9, 7.8, 1.8, 1.2, 0.7, "SNS FIFO 토픽", { info: "SNS FIFO 토픽: 순서를 지켜 여러 대기열로 보냄" }),
    ...svc("f-qf", 3.8, 8.2, 2.0, 1.0, 0.6, "SQS FIFO · 순서 유지", { info: "SQS FIFO 대기열: 순서 보장, 중복 제거" }),
    link("f-ff", [1.8, 8.4, 0.7], [4.8, 8.7, 0.6], { flow: true, lift: 0.5 }),
  ];

  // ── 정리 그림: 일정 → Crawler → Glue Job → 승인 → 적재, 실패는 SNS로 ───────────
  const STEP = [
    { x: 3.7, id: "s-cr", name: "Crawler · .sync", kind: "compute", info: "① Crawler 실행(.sync): 끝날 때까지 기다림" },
    { x: 6.9, id: "s-job", name: "Glue Job · .sync · Retry", kind: "compute", info: "② Glue Job(.sync): 실패하면 Retry(지수 백오프), 끝내 실패하면 Catch → SNS" },
    { x: 13.3, id: "s-rs", name: "Redshift 적재", kind: "warehouse", info: "④ Redshift 적재: 승인 뒤 실행" },
  ];
  const overview = () => [
    ...ground,
    ...svc("s-sch", 0.2, 5.3, 1.4, 1.4, 0.8, "EventBridge Scheduler", { info: "EventBridge Scheduler: 매일 정해진 시각에 워크플로 시작" }),
    flat("s-road", 1.8, 5.4, 13.2, 1.2, "road", "Step Functions Standard 워크플로: 상태를 차례로 실행"),
    ...[3.7, 6.9, 10.1, 13.3].map((x, i) => ({ t: "gate", id: "sg" + i, from: [x, 5.4], to: [x, 6.6], info: ["① Crawler", "② Glue Job", "③ 승인 대기(콜백)", "④ Redshift 적재"][i] })),
    ...STEP.flatMap((s) => svc(s.id, s.x - 0.9, 0.3, 1.8, 1.6, s.kind === "warehouse" ? 1.4 : 0.9, s.name, { kind: s.kind, info: s.info })),
    ...STEP.map((s) => link(s.id + "-l", [s.x, 1.1, 1.0], [s.x, 5.8, 1.0], { kind: "ask", lift: 0.4 })),
    person("s-appr", 10.4, 10.4, ["승인 담당자"], { mat: "p-a", info: "③ 승인(.waitForTaskToken): 담당자가 SendTaskSuccess로 응답할 때까지 비용 없이 멈춤" }),
    link("s-appr-l", [10.4, 10.2, 1.4], [10.1, 6.4, 1.0], { kind: "ask", lift: 0.6, info: "콜백 토큰을 받은 담당자가 SendTaskSuccess로 응답" }),
    ...svc("s-sns", 5.0, 9.4, 1.6, 1.2, 0.8, "Catch → SNS 알림", { mat: "m-subject", tone: "warn", info: "Catch: Glue Job이 재시도 후에도 실패하면 SNS 알림 상태로" }),
    link("s-catch", [6.9, 6.4, 1.0], [5.8, 10.0, 0.8], { kind: "claim", lift: 0.4 }),
    { t: "runner", kind: "packet", route: [[1.8, 6.0], [15.0, 6.0]], base: "매일 실행", stop: "end",
      gates: [{ at: [3.7, 6.0], label: "① 스키마 갱신 끝" }, { at: [6.9, 6.0], label: "② 변환 끝" }, { at: [10.1, 6.0], label: "③ 승인됨" }, { at: [13.3, 6.0], label: "④ 적재 완료" }] },
  ];

  // ── 패널 ──────────────────────────────────────────────────────────
  const table = (head, rows) => `<div class="scroll"><table><thead><tr>${head.map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
  const kv = (rows) => `<div class="scroll"><table><tbody>${rows.map(([k, v]) => `<tr><th scope="row">${k}</th><td>${v}</td></tr>`).join("")}</tbody></table></div>`;
  const list = (items) => `<ul>${items.map((x) => `<li>${x}</li>`).join("")}</ul>`;

  const P_PICK = table(["조건", "고르는 것", "특징"], [
    ["기존 Airflow DAG가 이미 있음", "MWAA", "관리형 Airflow · 코드 변경 최소"],
    ["Glue Job끼리만 순서를 이음", "Glue Workflows", "Crawler와 Glue Job을 트리거로 이어 붙임"],
    ["여러 AWS 서비스를 서버리스로 연결", "Step Functions", "Retry · Catch, .sync 통합, Map · Distributed Map"],
    ["일정 · 이벤트로 시작만 하면 됨", "EventBridge", "스케줄과 이벤트 라우팅. 복잡한 분기 · 재시도는 Step Functions에 맡김"],
  ]);
  const P_TYPE = table(["구분", "Standard", "Express"], [
    ["최대 실행 시간", "1년", "5분"],
    ["실행 보장", "정확히 한 번(exactly-once)", "최소 한 번(at-least-once)"],
    ["실행 이력", "보관. 콘솔에서 단계별 입력 · 출력", "콘솔에 남지 않음. CloudWatch Logs를 켜야 디버깅"],
    ["과금", "상태 전환 횟수", "실행 횟수와 시간"],
    ["맞는 일", "오래 걸리는 ETL, 사람 승인 대기", "대량 · 단시간 실행"],
  ]);
  const P_PATTERN = table(["패턴", "동작", "이럴 때"], [
    ["Request Response", "호출만 하고 바로 다음 단계로", "결과를 기다릴 필요 없는 호출"],
    ["Run a Job (.sync)", "Glue · EMR · ECS 작업이 끝날 때까지 기다림", "작업이 끝나야 다음 단계를 할 수 있음"],
    ["Wait for Callback (.waitForTaskToken)", "토큰을 외부에 넘기고, 외부 시스템이나 사람이 SendTaskSuccess로 응답할 때까지 멈춤", "수동 승인 뒤 진행, 외부 시스템 응답"],
  ]) + "<p>콜백은 응답이 올 때까지 비용 없이 멈춤. Wait 상태로 시간을 어림하거나 Lambda로 반복 폴링하는 방법은 오답 쪽</p>";
  const P_ERR = kv([
    ["Retry", "ErrorEquals, IntervalSeconds, MaxAttempts, BackoffRate, JitterStrategy"],
    ["Catch", "재시도 후에도 실패하면 대체 상태(알림, 정리)로"],
    ["오류 이름", "States.ALL(모두), States.Timeout, States.TaskFailed"],
    ["TimeoutSeconds", "작업 전체 제한"],
    ["HeartbeatSeconds", "긴 작업의 생존 신호"],
  ]) + "<p>Retry · Catch는 코드 없이 상태 정의에 선언함. Lambda 안에 재시도 루프를 직접 짤 필요 없음</p>";
  const P_MWAA = kv([
    ["올리는 곳", "S3: DAG · 플러그인(plugins.zip) · requirements.txt"],
    ["패키지 추가", "requirements.txt를 고쳐 올리고 환경 업데이트. 노드에 직접 접속할 수 없음"],
    ["설치 오류", "CloudWatch의 requirements 설치 로그"],
    ["실행 위치", "VPC 안"],
    ["크기", "환경 클래스로 스케줄러 크기, 최소 · 최대 워커로 자동 확장"],
    ["연결 · 변수", "Secrets Manager 백엔드에 저장"],
    ["시작 스크립트", "환경 변수 · 패키지 설정"],
  ]);
  const P_GWF = table(["트리거", "언제 시작"], [
    ["온디맨드", "손으로 실행"],
    ["예약", "정해진 시각"],
    ["조건부", "앞 작업이 성공하거나 실패하면"],
    ["EventBridge 이벤트", "이벤트가 오면. 이벤트 개수 · 대기 시간 기준으로 묶어 한 번만 실행할 수 있음"],
  ]) + "<p>실행 속성(run properties)으로 단계 간 값을 공유. Lambda로 S3를 주기적으로 나열하는 폴링은 지연 · 비용 · 코드 관리가 생김</p>";
  const P_ROBUST = list([
    "재시도와 지수 백오프, 끝내 실패한 메시지는 DLQ로",
    "단계를 멱등하게 만들어 다시 돌려도 안전하게 (덮어쓰기, MERGE, 중복 키 제거)",
    "원본을 S3에 보관해 로직을 고친 뒤 재처리 가능하게",
    "서버리스 · 관리형 서비스로 확장과 가용성 확보",
  ]);
  const P_NOTIFY = table(["", "SNS", "SQS"], [
    ["방식", "발행-구독(pub/sub). 즉시 푸시", "메시지를 쌓아 두고 소비자가 가져감"],
    ["받는 쪽", "이메일, SMS, Lambda, SQS, HTTP", "소비자(Lambda · 애플리케이션)"],
    ["쓰임", "실패 알림, 여러 곳에 동시에 보내기(팬아웃)", "생산자와 소비자의 속도 차이 흡수"],
    ["세부", "메시지 필터링 정책, FIFO 토픽", "표준(처리량 거의 무제한, 순서 · 중복 보장 없음) · FIFO(순서 보장, 중복 제거), DLQ, 가시성 타임아웃"],
  ]) + "<p>‘파이프라인 실패 시 담당자에게 이메일’ = EventBridge 규칙(Glue Job 상태 변경 이벤트) → SNS</p>";
  const P_D1 = `<h4>숫자</h4>${kv([["Step Functions 상태 입출력", "최대 256KiB"], ["Athena GetQueryResults", "호출당 최대 1,000행"], ["Redshift Data API 결과", "24시간 보관"]])}<h4>워크플로 장애의 단골 원인</h4>${list([
    "States.DataLimitExceeded: 상태 사이에 넘기는 데이터가 256KiB를 넘음 → 결과는 S3에 쓰고 경로만 넘김(claim check)",
    "Distributed Map은 ResultWriter로 결과를 S3에 씀",
    "Express는 실행 이력이 콘솔에 남지 않아 CloudWatch Logs를 켜야 디버깅. Standard는 콘솔에서 단계별 입력 · 출력을 봄. X-Ray 추적도 가능",
  ])}<h4>과금</h4>${list(["Standard: 상태 전환 횟수", "Express: 실행 횟수와 시간"])}`;
  const P_D2 = `<h4>MWAA</h4>${list([
    "DAG가 안 보이면: DAG 처리 로그에서 import 오류, requirements 설치 로그에서 패키지 충돌 확인",
    "태스크가 queued에 머물면: 워커 수 · 풀 슬롯을 늘림",
    "비공개 웹 서버는 VPC 안에서만 접속됨",
    "환경이 S3, CloudWatch, SQS 등에 닿아야 하므로 NAT나 VPC 엔드포인트가 필요함",
  ])}<h4>Glue Workflows</h4>${list(["트리거: 온디맨드, 예약, 조건부(앞 작업 성공 · 실패), EventBridge 이벤트", "실행 속성(run properties)으로 단계 간 값 공유"])}<h4>SNS</h4>${list([
    "메시지 필터링 정책: 구독자마다 원하는 메시지만 받음",
    "순서가 필요한 팬아웃: SNS FIFO 토픽 + SQS FIFO 대기열",
  ])}`;
  const P_RECAP = table(["문제에 이런 말이 나오면", "정답", "헷갈리는 오답"], [
    ["기존 Airflow DAG", "MWAA", "Step Functions: DAG를 다시 작성"],
    ["AWS 서비스 몇 개를 서버리스로 연결, 재시도 · 분기", "Step Functions (Retry · Catch)", "MWAA: 환경 상시 비용"],
    ["초당 수천 건, 5분 이내 짧은 실행", "Step Functions Express", "Standard: 상태 전환마다 과금"],
    ["작업이 끝난 뒤에 다음 단계 실행", ".sync (Run a Job) 통합", "Request Response: 호출만 하고 넘어감"],
    ["사람 승인이나 외부 응답을 기다림", ".waitForTaskToken 콜백", "Wait 상태로 폴링"],
    ["잠깐 실패하면 재시도, 끝내 실패하면 알림", "Retry(지수 백오프) + Catch → SNS", "Lambda 안 무한 재시도 루프"],
    ["파일 도착이나 일정으로 작업 시작", "EventBridge 규칙 · Scheduler, Glue 이벤트 트리거", "Lambda 주기 폴링"],
    ["파일이 몰려 들어오면 묶어서 한 번만", "Glue 워크플로 EventBridge 이벤트 트리거(배치 조건)", "Crawler 주기 실행"],
    ["MWAA에 Python 패키지 추가", "requirements.txt를 S3에 올리고 환경 업데이트", "워커에 SSH 접속해 pip 설치"],
    ["파이프라인 실패 시 담당자 이메일", "EventBridge 규칙(FAILED) → SNS", "Lambda가 주기적으로 상태 조회"],
    ["States.DataLimitExceeded", "결과를 S3에 쓰고 경로만 넘김", "TimeoutSeconds 늘리기"],
  ]);

  // ── 시험 문제(보기마다 그림이 바뀜) ────────────────────────────────────
  const EXAM = [
    { k: "wait", v: "① Glue 작업을 시작한 상태 다음에 Wait 상태를 50분 넣는다", ok: false, go: 3, why: "작업 시간이 길어지면 다시 같은 문제가 생기고, 일찍 끝나도 50분을 기다림. 작업이 끝날 때까지 기다리는 일은 .sync 통합이 맡음", say: ["50분 어림 · 길어지면 또 실패"] },
    { k: "sync", v: "② Glue 작업 호출을 Run a Job(.sync) 통합 패턴으로 바꾼다", ok: true, why: "정답. .sync 통합은 Glue · EMR · ECS 작업이 끝날 때까지 기다린 뒤 다음 상태로 넘어감" },
    { k: "express", v: "③ 워크플로를 Express로 바꿔 더 빨리 실행되게 한다", ok: false, go: 2, why: "Express는 최대 5분이라 40분짜리 작업을 기다리는 흐름에 맞지 않음. 호출만 하고 넘어가는 문제도 그대로임", say: ["Express 최대 5분 · 해결 안 됨"] },
    { k: "token", v: "④ .waitForTaskToken으로 바꾸고, 담당자가 Glue 완료를 확인한 뒤 SendTaskSuccess를 보낸다", ok: false, go: 3, why: "콜백은 사람 승인이나 외부 시스템 응답을 기다릴 때 씀. AWS 작업이 끝나기를 기다리는 일에 사람을 끼우면 매번 손이 가고 늦어짐. Glue 작업 완료는 .sync가 기다림", say: ["매번 사람이 확인 · 느림"] },
  ];
  const XL = 5.6; // 시험 그림의 길 가운데 y
  const examScene = (opt) => {
    const k = opt ? opt.k : null, good = opt && opt.ok;
    const g1 = { at: [4.4, XL] }, g2 = { at: [10.6, XL] };
    const run = {
      wait: { gates: [{ ...g1, label: "Glue 시작 · 호출만" }, { at: [7.4, XL], label: "Wait 50분 · 어림짐작" }, { ...g2, label: "길어지면 또 변환 전 적재" }], tone: "warn" },
      sync: { gates: [{ ...g1, label: "Glue 끝날 때까지 기다림" }, { ...g2, label: "변환된 데이터 적재" }], tone: "good" },
      express: { gates: [{ ...g1, label: "여전히 호출만 하고 넘어감" }, { ...g2, label: "그대로 변환 전 적재" }], tone: "warn" },
      token: { gates: [{ ...g1, label: "토큰 받고 멈춤" }, { ...g2, label: "담당자 확인 뒤에야 적재" }], tone: "warn" },
    }[k] || { gates: [{ ...g1, label: "Glue 호출만 하고 넘어감" }, { ...g2, label: "변환 전 데이터 적재" }], tone: "warn" };
    return [
      ...ground,
      flat("x-road", 1.0, XL - 0.6, 12.6, 1.2, "road", "Step Functions 워크플로: Glue 작업 시작 → Redshift 적재"),
      { t: "gate", id: "x-g1", from: [4.4, XL - 0.6], to: [4.4, XL + 0.6], info: "Glue 작업을 시작하는 상태" },
      ...(k === "wait" ? [{ t: "gate", id: "x-w", from: [7.4, XL - 0.6], to: [7.4, XL + 0.6], warn: true, info: "Wait 상태 50분: 시간을 어림해 기다림" }] : []),
      { t: "gate", id: "x-g2", from: [10.6, XL - 0.6], to: [10.6, XL + 0.6], warn: !good, info: "Redshift 적재 상태" },
      ...svc("x-glue", 3.6, 0.3, 2.0, 1.8, 1.0, "Glue 변환 · 약 40분", { kind: "compute", mat: good ? "m-subject" : undefined, info: "Glue 변환 작업: 약 40분 걸림" }),
      link("x-gl", [4.6, 1.2, 1.0], [4.4, XL - 0.2, 1.0], { kind: "ask", lift: 0.4 }),
      ...svc("x-rs", 9.8, 0.3, 1.8, 1.8, 1.6, "Redshift 적재", { info: "Redshift: 변환이 끝난 데이터를 적재해야 함" }),
      link("x-rl", [10.6, XL - 0.2, 1.0], [10.7, 1.2, 1.6], { flow: true, lift: 0.4 }),
      ...(k === "token" ? [person("x-own", 7.6, 10.2, ["담당자 확인"], { mat: "p-a", info: "담당자: Glue 작업이 끝났는지 매번 확인하고 SendTaskSuccess를 보냄" }),
        link("x-tk", [4.4, XL + 0.4, 1.0], [7.6, 10.2, 1.3], { kind: "ask", lift: 0.6 })] : []),
      { t: "runner", kind: "packet", route: [[1.0, XL], [13.4, XL]], base: "워크플로 실행", gates: run.gates, tone: run.tone, stop: "end" },
      opt ? tag("ans", [13.0, 1.6, 2.8], good ? [".sync · 끝날 때까지 기다림"] : opt.say, { tone: good ? "good" : "warn" })
          : tag("ans", [13.0, 1.6, 2.8], ["Glue가 끝나기 전에 적재?"], { tone: "accent" }),
    ];
  };

  Course.lesson({
    id: "d1-3", unit: "d1", order: 3, minutes: 24,
    title: "1.3 파이프라인 오케스트레이션",
    summary: "기존 DAG · Glue끼리 · 여러 서비스로 MWAA · Glue Workflows · Step Functions를 가르고, 통합 패턴 · Retry · Catch · SNS 알림으로 실패해도 멈추지 않는 파이프라인을 짬",
    legend: ["남색 점 = 데이터 흐름", "회색 점선 = 실행 지시", "빨간 선 = 실패·위험", "길 위 관문 = 상태 · 트리거", "서비스·관문을 누르면 설명이 나옴"],
    foot: "근거: AWS DEA-C01 시험 가이드 Task 1.3, 학습서 1장 · 3장. 수치는 2026-12 기준",
    steps: [
      { short: "문제", chapter: "problem", title: "단계 다섯, 지키는 사람은 없음",
        body: ["쇼핑몰의 야간 배치는 cron 스크립트 하나가 차례로 부름",
               ["① 파일 도착 확인 → ② Crawler → ③ Glue Job → ④ Redshift 적재 → ⑤ 담당자 승인 뒤 대시보드 공개"],
               "자주 터지는 일",
               ["③이 실패해도 ④가 그대로 돌아 변환 전 데이터를 적재함", "잠깐의 오류에도 재시도 없이 멈추고, 아무도 모름", "승인은 메신저로 묻고, 사람이 손으로 다음 단계를 실행"],
               "순서 · 재시도 · 실패 경로 · 알림 · 사람 대기를 맡을 오케스트레이터가 필요함"],
        callout: { kind: "insight", text: "오케스트레이션 문제는 두 질문으로 갈림. 이미 있는 것이 무엇인가(기존 Airflow DAG?), 무엇을 잇는가(Glue끼리만? 여러 서비스?)" },
        changes: ["+ 데이터 지도: 오케스트레이션 칸", "+ 오케스트레이션 → 수집 · 변환 실행 지시"],
        scene: [...W.map({ focus: ["orch"], flows: ["db-ingest", "app-ingest", "ingest-lake", "lake-etl", "lake-dw", "orch-ingest", "orch-etl"] }),
          tag("q", [7.2, 8.15, 2.6], ["순서 · 재시도 · 알림은 누가?"], { tone: "accent" })] },

      { short: "서비스 고르기", chapter: "concept", title: "질문 두 개로 오케스트레이터를 고름",
        body: ["기존 Airflow DAG가 이미 있나?",
               ["예 → MWAA: 관리형 Airflow, 코드 변경 최소"],
               "아니오 → Glue Job끼리만 순서를 잇나?",
               ["예 → Glue Workflows: Crawler와 Glue Job을 트리거로 이어 붙임", "아니오 → Step Functions: AWS 서비스를 서버리스로 연결"],
               "시작 신호는 EventBridge: 스케줄과 이벤트 라우팅. 복잡한 분기 · 재시도는 Step Functions에 맡김"],
        callout: { kind: "warn", text: "‘기존 DAG 수십 개’가 나오면 MWAA. Step Functions로 바꾸는 보기는 DAG를 다시 작성해야 해서 ‘코드 변경 최소’에 어긋남" },
        changes: ["+ 길 위 관문 둘: 기존 DAG? · Glue끼리만?", "+ MWAA · Glue Workflows · Step Functions", "+ EventBridge: 시작 신호"],
        panel: { title: "오케스트레이터 고르기", html: P_PICK },
        scene: pick() },

      { short: "실행 유형", chapter: "concept", title: "Standard는 길게, Express는 짧고 많게",
        body: ["Step Functions 워크플로는 실행 유형이 둘",
               ["Standard: 최대 1년, 정확히 한 번(exactly-once), 실행 이력 보관 → 오래 걸리는 ETL", "Express: 최대 5분, 최소 한 번(at-least-once) → 대량 · 단시간 실행에 쌈"],
               "과금 방식이 다름",
               ["Standard: 상태 전환 횟수", "Express: 실행 횟수와 시간"],
               "초당 수천 건, 몇 초면 끝나는 실행을 Standard로 돌리면 상태 전환 과금이 쌓임"],
        callout: { kind: "tip", text: "‘몇 시간 걸리는 승인 대기’나 ‘40분짜리 Glue 작업을 기다림’이면 Standard. Express는 5분을 넘길 수 없음" },
        changes: ["+ Standard: 실행 하나가 상태 전환 셋을 지남", "+ Express: 짧은 실행 여럿"],
        panel: { title: "Standard · Express", html: P_TYPE },
        ox: { q: "초당 수천 건, 몇 초짜리 짧은 워크플로는 Express가 Standard보다 싸다", a: true, why: "Express는 실행 횟수와 시간으로 과금되어 대량 · 단시간 실행에 쌈. Standard는 상태 전환마다 과금" },
        scene: types() },

      { short: "통합 패턴", chapter: "technique", title: "호출만 · 끝날 때까지 · 응답 올 때까지",
        body: ["Step Functions가 다른 서비스를 부르는 방식은 셋",
               ["Request Response: 호출만 하고 바로 다음 단계로", "Run a Job(.sync): Glue · EMR · ECS 작업이 끝날 때까지 기다림", "Wait for Callback(.waitForTaskToken): 토큰을 외부에 넘기고, 외부 시스템이나 사람이 SendTaskSuccess로 응답할 때까지 멈춤"],
               "‘수동 승인 후 진행’이면 .waitForTaskToken. 몇 시간이 걸려도 기다리는 동안 비용 없이 멈춤",
               "Wait 상태로 시간을 어림하거나 Lambda로 반복 폴링하는 보기는 오답 쪽"],
        callout: { kind: "warn", text: "승인을 Wait 상태로 어림해 기다리면 너무 짧거나 길어짐. 사람 응답은 콜백, AWS 작업 완료는 .sync" },
        changes: ["+ 관문 셋: Request Response · .sync · 콜백", "+ 승인 담당자 · 작업 토큰"],
        panel: { title: "통합 패턴 셋", html: P_PATTERN },
        ox: { q: "담당자 승인이 몇 시간 걸리면 Wait 상태를 길게 두는 것이 콜백 패턴보다 낫다", a: false, why: "승인 시점을 알 수 없으므로 .waitForTaskToken으로 토큰을 넘기고 SendTaskSuccess 응답을 기다림" },
        scene: patterns() },

      { short: "재시도·실패", chapter: "technique", title: "Retry로 다시, Catch로 실패 경로",
        body: ["Task 상태에 오류 처리를 코드 없이 선언함",
               ["Retry: ErrorEquals(어떤 오류에), IntervalSeconds(처음 간격), MaxAttempts(최대 횟수), BackoffRate(간격 배율), JitterStrategy", "Catch: 재시도 후에도 실패하면 대체 상태(알림, 정리)로"],
               "오류 이름: States.ALL(모두), States.Timeout, States.TaskFailed",
               "시간 제한: TimeoutSeconds(작업 전체 제한), HeartbeatSeconds(긴 작업의 생존 신호)",
               "‘잠깐 뒤 다시 하면 성공, 끝내 실패하면 담당자에게 알림’ = Retry(지수 백오프) + Catch → SNS"],
        callout: { kind: "tip", text: "Lambda 안에 재시도 루프를 직접 짜는 보기는 오답 쪽. 재시도 · 실패 경로는 상태 정의에 선언함" },
        changes: ["! Glue 작업 실패 → 재시도 1 · 2", "+ Catch 경로 → SNS 알림 → 담당자"],
        panel: { title: "오류 처리 필드", html: P_ERR },
        scene: retry() },

      { short: "MWAA", chapter: "concept", title: "MWAA: S3에 올린 파일로 움직이는 Airflow",
        body: ["MWAA는 관리형 Airflow. 스케줄러와 워커를 AWS가 운영함",
               ["DAG · 플러그인 · requirements.txt를 S3에 올림", "로그는 CloudWatch, 환경은 VPC 안에서 실행"],
               "새 Python 패키지가 필요하면",
               ["requirements.txt를 고쳐 S3에 올리고 환경을 업데이트함", "노드에 직접 접속할 수 없어 SSH · pip 설치는 불가", "설치 오류는 CloudWatch의 requirements 설치 로그에서 확인"],
               "환경 클래스로 스케줄러 크기, 최소 · 최대 워커로 자동 확장. Airflow 연결 · 변수는 Secrets Manager 백엔드"],
        callout: { kind: "warn", text: "DAG 파일 안에서 pip install을 실행하거나 Lambda 레이어로 올리는 보기는 오답. MWAA 패키지는 requirements.txt" },
        changes: ["+ S3: dags/ · plugins.zip · requirements.txt", "+ MWAA 환경(VPC): 스케줄러 · 워커", "! 노드 직접 접속 불가"],
        panel: { title: "MWAA 운영", html: P_MWAA },
        ox: { q: "MWAA 워커에 SSH로 접속해 pip로 패키지를 설치할 수 있다", a: false, why: "MWAA는 관리형이라 노드에 직접 접속할 수 없음. requirements.txt를 S3에 올리고 환경을 업데이트함" },
        scene: mwaa() },

      { short: "Glue 워크플로", chapter: "technique", title: "Glue 워크플로: 트리거로 잇는 Glue 작업",
        body: ["Glue Workflows는 Crawler와 Glue Job을 트리거로 이어 붙임",
               "트리거 넷",
               ["온디맨드: 손으로 실행", "예약: 정해진 시각", "조건부: 앞 작업이 성공하거나 실패하면", "EventBridge 이벤트: 이벤트가 오면"],
               "파일이 짧은 시간에 몰려 들어오면 EventBridge 이벤트 트리거에 배치 조건(이벤트 개수 · 대기 시간)을 걸어 묶어서 한 번만 실행",
               "실행 속성(run properties)으로 단계 간 값을 공유"],
        callout: { kind: "tip", text: "‘S3에 파일이 오면 바로 시작, 운영 부담 최소’면 S3 이벤트 → EventBridge → 이벤트 트리거. Lambda로 S3를 주기적으로 훑는 폴링은 오답 쪽" },
        changes: ["+ S3 파일 → EventBridge", "+ 트리거 관문 셋 · Crawler · Job A · Job B", "+ 실행 속성"],
        panel: { title: "Glue 워크플로 트리거", html: P_GWF },
        scene: gwf() },

      { short: "탄탄하게", chapter: "concept", title: "다시 돌려도 안전한 파이프라인",
        body: ["실패는 생긴다는 전제로 설계함 (Skill 1.3.2)",
               ["재시도와 지수 백오프: 일시 오류는 간격을 늘려 가며 다시 시도", "실패 시 DLQ: 끝내 실패한 메시지를 모아 두고 원인을 고친 뒤 다시 처리", "멱등한 단계: 덮어쓰기, MERGE, 중복 키 제거로 다시 돌려도 결과가 같음", "원본을 S3에 보관: 로직을 고친 뒤 재처리 가능", "서버리스 · 관리형 서비스: 확장과 가용성 확보"],
               "재시도는 멱등해야 안전함. 멱등하지 않은 단계를 다시 돌리면 중복이 쌓임"],
        callout: { kind: "insight", text: "재시도 · DLQ · 멱등 · 원본 보관이 함께 있어야 실패 뒤 다시 돌리기가 안전함" },
        changes: ["+ S3 원본 · 재시도 관문 · 멱등한 변환", "+ 결과: 오늘 파티션 덮어쓰기", "! 끝내 실패 → DLQ"],
        panel: { title: "탄탄한 파이프라인", html: P_ROBUST },
        scene: robust() },

      { short: "알림", chapter: "concept", title: "SNS는 밀어 주고, SQS는 쌓아 둠",
        body: ["SNS: 발행-구독(pub/sub). 이메일, SMS, Lambda, SQS, HTTP로 즉시 푸시",
               "SQS: 메시지를 쌓아 두고 소비자가 가져가는 대기열. 생산자와 소비자의 속도 차이를 흡수",
               ["표준: 처리량 거의 무제한, 순서 · 중복 보장 없음", "FIFO: 순서 보장, 중복 제거", "실패 메시지는 DLQ, 처리 중 메시지는 가시성 타임아웃 동안 숨겨짐"],
               "‘파이프라인 실패 시 담당자에게 이메일’ = EventBridge 규칙 → SNS",
               ["Glue Job 상태 변경 이벤트 중 FAILED를 규칙이 골라 SNS 토픽으로 보냄"]],
        callout: { kind: "tip", text: "‘사람에게 바로 알림’은 SNS, ‘나중에 처리하도록 쌓아 둠’은 SQS. 둘을 이어 SNS → SQS 팬아웃도 가능" },
        changes: ["! Glue Job FAILED", "+ EventBridge 규칙 → SNS 토픽", "+ 담당자 이메일 · SQS → Lambda"],
        panel: { title: "SNS · SQS", html: P_NOTIFY },
        ox: { q: "Glue 작업이 실패하면 담당자에게 이메일을 보내려면 EventBridge 규칙에서 SNS 토픽으로 보내면 된다", a: true, why: "Glue Job 상태 변경 이벤트를 EventBridge 규칙이 잡아 SNS로 보내고, SNS가 이메일로 푸시함" },
        scene: notify() },

      { short: "디테일 ①", chapter: "detail", title: "실전 디테일 ① 상태 데이터 한도와 Map",
        body: ["Step Functions 상태 입출력은 최대 256KiB",
               ["넘으면 States.DataLimitExceeded", "큰 결과는 S3에 쓰고 상태 사이에는 경로만 넘김(claim check)"],
               "Map · Distributed Map: 항목 · S3 객체를 병렬 처리. Distributed Map은 ResultWriter로 결과를 S3에 씀",
               "디버깅",
               ["Standard: 콘솔에서 단계별 입력 · 출력을 봄. X-Ray 추적도 가능", "Express: 실행 이력이 콘솔에 남지 않아 CloudWatch Logs를 켜야 함"],
               "다른 한도: Athena GetQueryResults는 호출당 최대 1,000행, Redshift Data API 결과는 24시간 보관"],
        callout: { kind: "warn", text: "DataLimitExceeded는 시간 문제가 아님. TimeoutSeconds를 늘리는 보기는 오답. 데이터는 S3로, 상태에는 경로만" },
        changes: ["+ S3 객체 → Distributed Map → 하위 실행", "+ ResultWriter: 결과는 S3", "! 그대로 넘기면 256KiB 초과"],
        panel: { title: "한도 · 디버깅", html: P_D1 },
        ox: { q: "States.DataLimitExceeded 오류가 나면 TimeoutSeconds를 늘려서 해결한다", a: false, why: "상태 사이에 넘기는 데이터가 256KiB를 넘은 것. 결과를 S3에 쓰고 경로만 넘김" },
        scene: dmap() },

      { short: "디테일 ②", chapter: "detail", title: "실전 디테일 ② MWAA · SNS 운영",
        body: ["MWAA에서 막힐 때",
               ["DAG가 안 보이면: DAG 처리 로그에서 import 오류, requirements 설치 로그에서 패키지 충돌 확인", "태스크가 queued에 머물면: 워커 수 · 풀 슬롯을 늘림", "비공개 웹 서버는 VPC 안에서만 접속됨. 환경이 S3, CloudWatch, SQS 등에 닿아야 해서 NAT나 VPC 엔드포인트가 필요함"],
               "SNS",
               ["메시지 필터링 정책: 구독자마다 원하는 메시지만 받음", "순서가 필요한 팬아웃: SNS FIFO 토픽 + SQS FIFO 대기열"]],
        callout: { kind: "tip", text: "‘담당자는 실패만, 정산 팀은 정산 이벤트만’이면 구독마다 메시지 필터링 정책을 둠" },
        changes: ["+ SNS 토픽 · 필터링 정책", "+ 구독 셋: 실패만 · 정산만 · 전부", "+ SNS FIFO → SQS FIFO"],
        panel: { title: "MWAA · Glue Workflows · SNS 세부", html: P_D2 },
        scene: filter() },

      { short: "정리", chapter: "recap", title: "정리: 순서 · 기다림 · 실패 경로를 맡김",
        body: ["고르기: 기존 DAG면 MWAA, Glue끼리면 Glue Workflows, 여러 서비스면 Step Functions, 시작 신호는 EventBridge",
               "실행 유형: 오래 걸리면 Standard(최대 1년), 대량 · 단시간이면 Express(최대 5분)",
               "기다리기: AWS 작업은 .sync, 사람 · 외부 응답은 .waitForTaskToken",
               "실패: Retry(지수 백오프) → Catch → SNS. 멱등한 단계와 S3 원본 보관이 재처리를 받쳐 줌",
               "알림: 즉시 푸시는 SNS, 쌓아 두고 가져가기는 SQS"],
        callout: { kind: "tip", text: "아래 ‘이 내용을 묻는 문제’에서 Task 1.3 문제로 바로 갈 수 있음" },
        topics: [T],
        panel: { title: "시험 직전 표 · 오케스트레이션", html: P_RECAP },
        scene: overview() },

      { short: "시험 문제", chapter: "exam", title: "적재가 너무 일찍 시작된다",
        body: ["Step Functions 워크플로가 Glue 변환 작업을 시작한 다음 Redshift 적재 상태를 실행한다. Glue 작업은 약 40분 걸리는데, 적재 상태가 Glue 작업이 끝나기도 전에 실행되어 변환 전 데이터가 적재된다. 가장 알맞은 해결책은?"],
        quiz: { options: EXAM, explain: "<p>지금은 Glue 작업을 호출만 하고 바로 다음 상태로 넘어가는 Request Response 방식임. Run a Job(.sync) 통합은 Glue · EMR · ECS 작업이 끝날 때까지 기다린 뒤 다음 상태로 감. 시간을 어림하는 Wait 상태나 사람이 확인하는 콜백이 필요 없음</p>" },
        scene: ({ opt }) => examScene(opt) },
    ],
  });
})();
