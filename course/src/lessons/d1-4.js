/* Task 1.4 프로그래밍 개념 적용 (도메인 1 · Skill 1.4.1~1.4.11)
 * 근거: 학습서(book.html) 1장 Task 1.4와 실전 디테일(코드와 배포), 시험 직전 총정리 도메인 1 표 · 숫자 표, 1장 연습문제 해설,
 *       3장 Task 3.4(브로드캐스트 조인 설명).
 * 수치: Lambda 최대 15분 · 메모리 128MB~10,240MB · /tmp 512MB~10,240MB · 동시 실행 리전당 기본 1,000 (2026-12 기준).
 * 그림 좌표: x 0~15.4(오른쪽 아래), y 0~10.6(왼쪽 아래).
 * 달리는 꾸러미의 이름표는 꾸러미 오른쪽에 붙어 길을 따라 쓸고 지나가므로, 다른 이름표는 길에서 멀리(맨 뒤 · 맨 앞) 둔다. */
(() => {
  const T = "Task 1.4 · 프로그래밍 개념";
  const { svc, link, tag, flat, person } = W;
  const ground = W.ground();

  // 이름표 놓는 규칙 (이 수업 그림 공통)
  // · x 방향으로 늘어선 줄은 맨 앞(왼쪽 위) 것에만 위쪽 이름표, 아니면 맨 끝 것에 오른쪽 이름표(side: right)
  // · 길 앞쪽(y 큼)에 놓는 것은 이름표를 짧게 해서 달리는 꾸러미 이름표와 안 겹치게 함

  // ── 문제: 콘솔에서 손으로 만든 파이프라인 ─────────────────────────────────
  const problem = () => [
    ...W.map({ focus: ["ingest", "etl", "orch"], flows: ["db-ingest", "app-ingest", "ingest-lake", "lake-etl", "lake-dw", "orch-ingest", "orch-etl"] }),
    person("eng", 0.8, 10.2, ["엔지니어", "콘솔에서 손으로"], { mat: "p-a", tone: "accent", info: "엔지니어 한 명이 콘솔에서 손으로 만들고 고친 파이프라인: 기록 · 테스트 · 재현이 안 됨" }),
    link("hand", [0.9, 10.0, 1.4], W.TOP("orch"), { kind: "claim", lift: 0.8, info: "콘솔에서 손으로 바꾼 설정: 개발 · 운영 환경이 조금씩 달라짐" }),
  ];

  // ── Lambda 한도: 메모리만큼 CPU, 15분이면 끝 ──────────────────────────────
  const limits = () => [
    ...ground,
    ...svc("l-small", 0.8, 0.8, 1.4, 1.4, 0.5, "128MB · CPU 적음", { kind: "compute", info: "메모리 최소 128MB: CPU도 메모리에 비례해 적게 받음" }),
    ...svc("l-big", 7.0, 0.3, 1.8, 1.8, 2.2, "10,240MB · CPU 많음", { kind: "compute", mat: "m-subject", tone: "accent", info: "메모리 최대 10,240MB: CPU도 비례해 늘어 처리 시간이 줄 수 있음" }),
    link("l-up", [1.5, 1.5, 0.6], [7.9, 1.2, 2.2], { kind: "ask", lift: 0.8, info: "메모리를 올리면 CPU도 같이 늘어남" }),
    ...svc("l-db", 12.8, 0.2, 1.6, 1.6, 1.2, "DB 연결 · 핸들러 밖에서", { kind: "db", info: "DB 연결 · SDK 클라이언트는 핸들러 밖에서 초기화해 다음 호출에 재사용" }),
    link("l-conn", [7.9, 1.2, 2.2], [13.6, 1.0, 1.2], { flow: true, lift: 0.5 }),
    flat("l-road", 0.6, 6.4, 12.4, 1.2, "road", "Lambda 실행 한 번이 지나는 시간"),
    ...[4.0, 7.2, 10.4].map((x, i) => ({ t: "gate", id: "lt" + i, from: [x, 6.4], to: [x, 7.6], warn: i === 2, info: ["실행 5분", "실행 10분", "실행 최대 15분: 타임아웃 연장 불가"][i] })),
    { t: "runner", kind: "packet", route: [[0.6, 7.0], [12.6, 7.0]], base: "긴 처리 시작", tone: "warn",
      gates: [{ at: [4.0, 7.0], label: "5분 · 계속" }, { at: [7.2, 7.0], label: "10분 · 계속" }, { at: [10.4, 7.0], label: "15분 · 타임아웃" }] },
  ];

  // ── 동시성: 리전 1,000을 나눠 씀 ─────────────────────────────────────────
  const slots = (id, x0, y0, mat, info) => Array.from({ length: 6 }, (_, i) => (
    { t: "box", id: id + i, x: x0 + (i % 3) * 0.9, y: y0 + Math.floor(i / 3) * 1.1, w: 0.6, d: 0.7, h: 0.45, mat, kind: "compute", info }));
  const conc = () => [
    ...ground,
    flat("c-all", 0.3, 0.3, 8.7, 9.9, "fence", "리전 동시 실행: 기본 1,000. 이 계정의 함수들이 나눠 씀"),
    tag("c-all", [0.3, 0.3, 0.1], ["리전 동시 실행 · 기본 1,000"], { info: "동시 실행은 리전당 기본 1,000. 넘으면 스로틀링" }),
    flat("c-za", 0.8, 0.8, 2.8, 2.4, "region", "예약 동시성: 이 함수가 쓸 수 있는 최대치를 확보 · 제한"),
    ...slots("ra", 1.0, 1.0, "m-subject", "예약된 자리: 다른 함수가 가져가지 못하고, 이 함수도 이 이상은 못 씀"),
    tag("c-za", [3.6, 0.8, 0.1], ["예약 동시성 · 확보 · 제한"], { tone: "accent", side: "right", info: "예약 동시성: 다른 함수에 밀리지 않게 하거나 뒷단 DB를 보호할 때" }),
    flat("c-zb", 0.8, 4.2, 2.8, 2.4, "region", "프로비저닝된 동시성: 미리 초기화해 둔 실행 환경"),
    ...slots("pb", 1.0, 4.4, "m-lb", "미리 초기화된 실행 환경: 몰린 첫 요청도 바로 처리"),
    tag("c-zb", [3.6, 4.2, 0.1], ["프로비저닝 · 미리 초기화"], { tone: "good", side: "right", info: "프로비저닝된 동시성: 콜드 스타트 지연을 없앨 때" }),
    ...slots("sh", 1.0, 7.6, undefined, "나머지: 다른 함수들이 필요할 때 나눠 씀"),
    tag("c-zc", [3.6, 7.6, 0.1], ["나머지 · 함수들이 나눠 씀"], { side: "right" }),
    ...svc("c-db", 13.0, 0.2, 1.6, 1.6, 1.4, "RDS · 뒷단 DB 보호", { kind: "db", info: "예약 동시성으로 최대치를 묶으면 DB로 가는 연결도 그 이상 늘지 않음. 연결 폭주(too many connections)는 RDS Proxy" }),
    link("c-to-db", [3.2, 2.0, 0.5], [13.8, 1.0, 1.4], { flow: true, lift: 0.8 }),
    flat("c-in", 9.0, 7.0, 6.0, 1.2, "road", "한꺼번에 몰려 들어오는 요청"),
    ...[11.2, 12.2, 13.2].map((x, i) => ({ t: "doc", id: "c-rq" + i, x, y: 7.25, w: 0.7, d: 0.7, h: 0.25, info: "몰려 들어오는 요청" })),
    { t: "gate", id: "c-th", from: [9.6, 7.0], to: [9.6, 8.2], warn: true, info: "동시성 한도를 넘으면 스로틀링: 비동기 호출은 재시도, 동기 호출은 429 오류" },
    tag("c-th", [9.6, 7.6, 1.4], ["한도 넘으면 스로틀링", "동기 429 · 비동기 재시도"], { tone: "warn", side: "right" }),
  ];

  // ── 레이어 · 저장: 라이브러리는 레이어, 공유는 EFS, 결과는 S3 ─────────────────
  const FN = [3.2, 6.2, 9.2];
  const layers = () => [
    ...ground,
    { t: "slab", id: "ly", x: 0.4, y: 2.6, w: 2.2, d: 1.6, h: 0.4, mat: "m-subject", info: "Lambda 레이어: 공통 라이브러리를 따로 패키징해 여러 함수가 공유(함수당 최대 5개)" },
    tag("ly", [1.5, 3.4, 0.45], ["Lambda 레이어", "pandas · pyarrow"], { tone: "accent", info: "Lambda 레이어: 공통 라이브러리를 따로 패키징해 여러 함수가 공유(함수당 최대 5개)" }),
    ...FN.flatMap((x, i) => svc("fn" + i, x, 3.0, 1.4, 1.4, 0.9, "Lambda 함수", { kind: "compute", tag: false, info: "Lambda 함수: 레이어를 붙여 공통 라이브러리를 함께 씀. /tmp는 실행 환경의 임시 공간(512MB~10,240MB)" })),
    tag("fn", [10.6, 3.0, 0.9], ["Lambda 함수 · 레이어 공유", "/tmp는 임시 · 보장 안 됨"], { side: "right", info: "/tmp: 실행 환경의 임시 공간. 실행이 끝나면 보장되지 않음" }),
    ...FN.map((x, i) => link("ly-" + i, [1.5, 3.4, 0.4], [x + 0.7, 3.7, 0.9], { kind: "ask", lift: 0.6 })),
    { t: "slab", id: "efs", x: 3.0, y: 8.4, w: 8.0, d: 1.4, h: 0.3, mat: "m-lot", info: "EFS 마운트: 여러 함수가 공유하고 계속 남는 파일, 큰 모델 · 라이브러리. VPC 설정 필요" },
    tag("efs", [3.6, 9.1, 0.35], ["EFS · 여러 함수가 공유 · VPC"]),
    ...FN.map((x, i) => link("efs-" + i, [x + 0.7, 3.7, 0.9], [x + 0.7, 9.1, 0.3], { lift: 0.3 })),
    ...svc("s3", 12.4, 7.0, 1.8, 1.8, 1.2, "S3 · 최종 결과", { kind: "bucket", info: "최종 결과는 S3에 저장" }),
    link("to-s3", [9.9, 3.7, 0.9], [13.3, 7.9, 1.2], { flow: true, lift: 0.5 }),
  ];

  // ── IaC: 세 가지로 쓰고, CloudFormation이 스택을 만듦 ────────────────────────
  const SRC = [
    { id: "i-cf", y: 0.4, name: "CloudFormation 템플릿", info: "CloudFormation: YAML · JSON 템플릿으로 리소스를 선언" },
    { id: "i-cdk", y: 3.6, name: "CDK · Python 코드", info: "CDK: Python · TypeScript 코드로 작성하면 CloudFormation 템플릿을 생성(cdk synth)" },
    { id: "i-sam", y: 6.8, name: "SAM · 서버리스 축약", info: "SAM: 서버리스 전용 축약 문법(Lambda, Step Functions, DynamoDB, API Gateway). sam build · sam deploy" },
  ];
  const stackParts = (p, y) => [
    { t: "box", id: p + "-fn", x: 11.9, y, w: 0.9, d: 1.0, h: 0.7, kind: "compute", info: "Lambda 함수" },
    { t: "box", id: p + "-s3", x: 12.9, y, w: 0.9, d: 1.0, h: 0.8, kind: "bucket", info: "S3 버킷" },
    { t: "box", id: p + "-ddb", x: 13.9, y, w: 0.9, d: 1.0, h: 0.8, kind: "db", info: "DynamoDB 테이블" },
  ];
  const iac = () => [
    ...ground,
    ...SRC.flatMap((s) => [{ t: "doc", id: s.id, x: 0.4, y: s.y, w: 2.0, d: 1.2, h: 0.4, info: s.info }, tag(s.id, [2.4, s.y, 0.4], [s.name], { side: "right", info: s.info })]),
    ...svc("i-cfn", 8.0, 1.6, 2.0, 2.0, 1.2, ["CloudFormation", "스택 생성"], { kind: "compute", mat: "m-subject", tone: "accent", at: [10.0, 1.6, 1.2], side: "right", info: "CloudFormation: 템플릿대로 리소스를 스택 단위로 생성 · 변경 · 삭제" }),
    ...SRC.map((s) => link(s.id + "-l", [2.4, s.y + 0.6, 0.4], [9.0, 2.6, 1.2], { flow: true, lift: 0.6 })),
    flat("i-dev", 11.0, 4.2, 4.0, 2.4, "region", "개발 스택: 같은 템플릿으로 만든 개발 환경"),
    ...stackParts("dv", 4.8),
    tag("i-dev", [11.0, 6.6, 0.1], ["개발 스택"]),
    flat("i-prd", 11.0, 7.6, 4.0, 2.4, "region", "운영 스택: 같은 템플릿으로 똑같이 만든 운영 환경"),
    ...stackParts("pd", 8.2),
    tag("i-prd", [11.0, 10.0, 0.1], ["운영 스택"], { tone: "good", info: "운영 스택: 개발과 같은 템플릿으로 똑같이 만듦" }),
    link("i-to-dev", [9.0, 2.6, 1.2], [13.0, 5.4, 0.2], { flow: true, lift: 0.6 }),
    link("i-to-prd", [9.0, 2.6, 1.2], [13.0, 8.8, 0.2], { flow: true, lift: 0.6 }),
  ];

  // ── 스택 지키기: 삭제가 지나가도 버킷과 DB는 남음 ───────────────────────────
  const KEEP = [
    { id: "g-lam", x: 3.4, gone: true, info: "Lambda: 스택을 지우면 함께 지워짐" },
    { id: "g-glue", x: 6.4, gone: true, info: "Glue Job: 스택을 지우면 함께 지워짐" },
    { id: "g-s3", x: 9.0, info: "DeletionPolicy: Retain. 스택을 지워도 버킷과 데이터가 남음" },
    { id: "g-db", x: 13.4, info: "DeletionPolicy: Snapshot. 스택을 지워도 DB 데이터를 스냅샷으로 남김" },
  ];
  const guard = () => [
    ...ground,
    { t: "doc", id: "g-tp", x: 1.0, y: 1.0, w: 1.6, d: 1.0, h: 0.4, info: "종료 보호: 스택 삭제 자체를 막을 뿐. 리소스 보존 정책은 아님" },
    tag("g-tp", [1.8, 1.5, 0.45], ["종료 보호 · 삭제만 막음"], { tone: "warn", info: "종료 보호: 스택 삭제 자체를 막을 뿐. 리소스 보존 정책은 아님" }),
    ...svc("g-s3", 8.2, 0.6, 1.6, 1.4, 1.0, "원본 버킷 · Retain", { kind: "bucket", mat: "m-subject", tone: "good", info: KEEP[2].info }),
    ...svc("g-db", 12.6, 0.4, 1.6, 1.4, 1.2, "RDS · Snapshot", { kind: "db", mat: "m-subject", tone: "good", info: KEEP[3].info }),
    ...svc("g-lam", 2.7, 8.2, 1.4, 1.4, 0.8, "Lambda", { kind: "compute", dim: true, tag: false, info: KEEP[0].info }),
    ...svc("g-glue", 5.7, 8.2, 1.4, 1.4, 0.9, "Glue Job", { kind: "compute", dim: true, tag: false, info: KEEP[1].info }),
    flat("g-road", 0.6, 5.0, 13.8, 1.2, "road", "스택 삭제가 리소스를 차례로 지나감"),
    ...KEEP.map((r, i) => ({ t: "gate", id: "gg" + i, from: [r.x, 5.0], to: [r.x, 6.2], warn: !!r.gone, info: r.info })),
    ...KEEP.map((r) => (r.gone ? link(r.id + "-l", [r.x, 6.0, 1.0], [r.x, 8.9, 0.85], { kind: "claim", lift: 0.4 })
      : link(r.id + "-l", [r.x, 5.2, 1.0], [r.x, r.id === "g-db" ? 1.1 : 1.3, 1.0], { kind: "ask", lift: 0.4 }))),
    { t: "runner", kind: "packet", route: [[0.6, 5.6], [14.4, 5.6]], base: "스택 삭제", stop: "end",
      gates: [{ at: [3.4, 5.6], label: "Lambda 지워짐" }, { at: [6.4, 5.6], label: "Glue Job 지워짐" }, { at: [9.0, 5.6], label: "버킷은 Retain으로 남음" }, { at: [13.4, 5.6], label: "DB는 Snapshot 남김" }] },
  ];

  // ── CI/CD: 커밋 → 테스트 → 개발 배포 → 승인 → 운영 배포 ──────────────────────
  const cicd = () => [
    ...ground,
    ...svc("p-cp", 0.2, 9.0, 1.2, 1.4, 1.0, "CodePipeline", { kind: "flow", info: "CodePipeline: 소스 → 빌드 → 배포 단계를 연결" }),
    { t: "doc", id: "p-git", x: 0.2, y: 5.0, w: 1.4, d: 1.2, h: 0.4, info: "Git 저장소: 코드 + 템플릿. Glue 스크립트, SQL, DAG도 버전 관리" },
    tag("p-git", [0.9, 5.6, 0.45], ["Git 저장소"]),
    link("p-cp-l", [0.8, 9.7, 1.0], [0.9, 5.6, 0.4], { kind: "ask", lift: 0.6, info: "CodePipeline: 소스 → 빌드 → 배포 단계를 연결" }),
    flat("p-road", 1.8, 5.0, 12.8, 1.2, "road", "CodePipeline: 소스 → 빌드 → 배포 단계를 연결"),
    ...[4.0, 7.0, 10.0, 13.0].map((x, i) => ({ t: "gate", id: "pg" + i, from: [x, 5.0], to: [x, 6.2],
      info: ["CodeBuild: 단위 테스트 · 빌드", "개발 계정에 배포(CloudFormation)", "통합 테스트 + 수동 승인", "운영 계정에 배포"][i] })),
    ...svc("p-build", 3.2, 0.6, 1.6, 1.6, 0.9, "CodeBuild · 테스트 · 빌드", { kind: "compute", info: "CodeBuild: 테스트와 빌드 실행. 변환 함수 단위 테스트" }),
    ...svc("p-dev", 6.3, 8.4, 1.4, 1.4, 1.0, "개발 계정", { info: "개발 계정: CloudFormation으로 배포한 뒤 샘플 데이터 통합 테스트 · 데이터 품질 검사" }),
    ...svc("p-prd", 12.2, 0.6, 1.6, 1.6, 1.2, "운영 계정", { mat: "m-subject", tone: "accent", info: "운영 계정: 같은 템플릿으로 배포. Lambda는 CodeDeploy로 점진 배포" }),
    link("p-build-l", [4.0, 5.2, 1.0], [4.0, 1.4, 0.9], { kind: "ask", lift: 0.4 }),
    link("p-dev-l", [7.0, 6.0, 1.0], [7.0, 9.1, 1.0], { kind: "ask", lift: 0.4 }),
    link("p-prd-l", [13.0, 5.2, 1.0], [13.0, 1.4, 1.2], { kind: "ask", lift: 0.4 }),
    person("p-appr", 11.4, 10.0, ["승인 담당자"], { mat: "p-a", info: "수동 승인: 통합 테스트 결과를 보고 운영 배포를 허락" }),
    link("p-ok", [11.4, 9.8, 1.4], [10.0, 5.8, 1.0], { kind: "ask", lift: 0.6 }),
    { t: "runner", kind: "packet", route: [[1.8, 5.6], [14.6, 5.6]], base: "커밋", stop: "end",
      gates: [{ at: [4.0, 5.6], label: "① 단위 테스트 통과" }, { at: [7.0, 5.6], label: "② 개발 계정에 배포" }, { at: [10.0, 5.6], label: "③ 통합 테스트 + 승인" }, { at: [13.0, 5.6], label: "④ 운영 배포" }] },
  ];

  // ── 분산 처리: 맵 → 셔플 → 리듀스 ───────────────────────────────────────
  const PY = [0.9, 2.5, 4.1, 5.7];
  const EY = [0.8, 2.4, 4.0, 5.6];
  const RY = [1.2, 4.8];
  const dist = () => [
    ...ground,
    { t: "slab", id: "d-in", x: 0.4, y: 0.6, w: 2.0, d: 6.4, h: 0.14, mat: "m-lot", info: "큰 데이터: 파티션으로 나눠 여러 노드가 동시에 처리" },
    ...PY.map((y, i) => ({ t: "doc", id: "dp" + i, x: 0.7, y, w: 1.4, d: 1.0, h: 0.3, z: 0.14, bg: true, info: "파티션 하나" })),
    tag("d-in", [1.4, 0.6, 0.2], ["파티션 넷"]),
    ...EY.map((y, i) => ({ t: "box", id: "ex" + i, x: 5.4, y, w: 1.2, d: 1.0, h: 0.8, kind: "compute", info: "실행기(executor): 파티션 하나를 맡아 병렬 처리(맵)" })),
    tag("ex", [6.6, 0.8, 0.8], ["실행기 · 맵(나눠 처리)"], { side: "right" }),
    ...PY.map((y, i) => link("dm" + i, [1.4, y + 0.5, 0.45], [6.0, EY[i] + 0.5, 0.8], { flow: true, lift: 0.3 })),
    flat("d-shz", 7.6, 0.4, 1.4, 8.2, "region", "셔플: 같은 키를 한 곳에 모으려고 노드 사이로 데이터를 옮김"),
    ...RY.map((y, i) => ({ t: "box", id: "rd" + i, x: 10.0, y, w: 1.4, d: 1.4, h: 1.0, kind: "compute", mat: i === 0 ? "m-subject" : undefined, info: "리듀스: 같은 키끼리 모인 데이터를 합침" })),
    tag("rd", [11.4, 1.2, 1.0], ["리듀스 · 합치기"], { side: "right" }),
    ...EY.flatMap((ey, i) => RY.map((ry, j) => link("sh" + i + j, [6.0, ey + 0.5, 0.8], [10.7, ry + 0.7, 1.0], { flow: true, lift: 0.5, info: "셔플: 같은 키를 한 곳에 모으려고 노드 사이로 데이터를 옮김" }))),
    tag("d-shz", [9.0, 8.6, 0.1], ["셔플 · 비쌈", "같은 키를 한 곳에"], { tone: "warn", info: "그룹 · 조인 때 같은 키를 한 곳에 모으는 셔플이 일어나 비용이 큼" }),
    { t: "slab", id: "d-out", x: 12.6, y: 1.6, w: 2.4, d: 5.6, h: 0.14, mat: "m-subject", info: "결과: S3에 저장" },
    tag("d-out", [13.8, 4.4, 0.2], ["S3 · 결과"]),
    ...RY.map((y, i) => link("do" + i, [10.7, y + 0.7, 1.0], [13.8, 4.4, 0.2], { flow: true, lift: 0.4 })),
  ];

  // ── 자료구조: 트리 · 그래프 · 해시 ──────────────────────────────────────
  // 트리는 화면에서 위 → 아래로 갈라지게: 아래 = (x+1, y+1), 오른쪽 = (x+1, y-1)
  const TREE = [[2.2, 0.6], [2.4, 3.2], [4.8, 0.8], [3.2, 5.2], [4.4, 4.0], [5.6, 2.8], [6.8, 1.6]];
  const TINFO = ["s3://logs/: 맨 위 경로", "2026/: 연도 폴더", "연도 폴더", "12/: 월 폴더", "월 폴더", "월 폴더", "월 폴더"];
  const TEDGE = [[0, 1], [0, 2], [1, 3], [1, 4], [2, 5], [2, 6]];
  const NODE = [[10.8, 0.4], [12.6, 0.6], [11.4, 2.0], [13.2, 2.0], [12.0, 3.4]];
  const NEDGE = [[0, 1], [0, 2], [1, 3], [2, 3], [2, 4], [3, 4]];
  const LANE = [7.2, 8.4, 9.6];
  const ds = () => [
    ...ground,
    ...TREE.map(([x, y], i) => ({ t: "doc", id: "tr" + i, x, y, w: 0.8, d: 0.7, h: 0.25, info: "트리의 마디: " + TINFO[i] })),
    ...TEDGE.map(([a, b]) => link("te" + a + b, [TREE[a][0] + 0.4, TREE[a][1] + 0.35, 0.25], [TREE[b][0] + 0.4, TREE[b][1] + 0.35, 0.25], { lift: 0.3 })),
    tag("tr0", [2.2, 0.6, 0.3], ["트리 · s3://logs/2026/12/17/"], { info: "트리: 파티션 경로, B-tree 인덱스(RDS), 계층 데이터(조직도)" }),
    ...NODE.map(([x, y], i) => ({ t: "box", id: "gn" + i, x, y, w: 0.6, d: 0.6, h: 0.4, mat: "m-lb", info: "그래프의 노드: 고객 · 상품 · 계좌 같은 것" })),
    ...NEDGE.map(([a, b]) => link("ge" + a + b, [NODE[a][0] + 0.3, NODE[a][1] + 0.3, 0.4], [NODE[b][0] + 0.3, NODE[b][1] + 0.3, 0.4], { lift: 0.25, info: "그래프의 관계(엣지)" })),
    tag("gn0", [11.1, 0.7, 0.45], ["그래프 · 추천 · 사기 탐지"], { info: "그래프: 노드와 관계. 추천, 사기 탐지, 소셜 네트워크" }),
    ...svc("neptune", 14.0, 3.0, 1.4, 1.4, 1.4, "Neptune", { kind: "db", mat: "m-subject", tone: "accent", at: [15.4, 3.0, 1.4], side: "right", info: "Neptune: 그래프 데이터베이스" }),
    link("to-nep", [13.5, 2.3, 0.4], [14.7, 3.7, 1.4], { flow: true, lift: 0.5 }),
    ...[7.6, 8.6, 9.6].map((y, i) => ({ t: "doc", id: "hr" + i, x: 0.2, y, w: 1.0, d: 0.7, h: 0.25, info: "레코드: 파티션 키를 가짐" })),
    ...svc("h-fn", 2.4, 8.6, 1.4, 1.4, 0.8, "해시 · 파티션 키 배정", { kind: "compute", at: [3.8, 8.6, 0.8], side: "right", info: "해시: 파티션 키를 해시해 어느 파티션(샤드)에 넣을지 정함. Kinesis, DynamoDB, 조인" }),
    ...[7.6, 8.6, 9.6].map((y, i) => link("hin" + i, [0.7, y + 0.35, 0.25], [3.1, 9.3, 0.8], { flow: true, lift: 0.3 })),
    ...LANE.map((y, i) => flat("ln" + i, 5.0, y, 3.6, 0.8, "stream", "파티션 " + (i + 1) + ": 같은 키는 늘 같은 곳으로")),
    ...LANE.map((y, i) => link("hl" + i, [3.1, 9.3, 0.8], [5.2, y + 0.4, 0.1], { flow: true, lift: 0.3 })),
    tag("ln", [8.6, 8.8, 0.1], ["같은 키는 같은 파티션"], { side: "right" }),
  ];

  // ── 디테일 ①: 동시성 계산 · 비동기 재시도 ──────────────────────────────────
  const detail1 = () => [
    ...ground,
    flat("a-in", 0.4, 1.0, 3.2, 1.4, "stream", "초당 100건이 들어옴. 한 건에 2초씩 걸림"),
    tag("a-in", [0.4, 1.0, 0.1], ["초당 100건 · 건당 2초"]),
    ...Array.from({ length: 6 }, (_, i) => ({ t: "box", id: "ra" + i, x: 4.4 + i * 0.9, y: 0.6, w: 0.6, d: 0.8, h: 0.5, mat: "m-lb", kind: "compute", info: "1초 전에 들어온 100건: 아직 실행 중(건당 2초)" })),
    ...Array.from({ length: 6 }, (_, i) => ({ t: "box", id: "rb" + i, x: 4.4 + i * 0.9, y: 1.8, w: 0.6, d: 0.8, h: 0.5, mat: "m-subject", kind: "compute", info: "이번 1초에 들어온 100건" })),
    link("a-go", [3.4, 1.7, 0.1], [4.7, 2.2, 0.5], { flow: true, lift: 0.3 }),
    tag("a-sum", [9.5, 0.6, 0.5], ["100건씩 2초 동안 겹침", "동시 실행 ≈ 200"], { tone: "accent", side: "right", info: "필요한 동시성 ≈ 초당 요청 수 × 평균 실행 시간(초) = 100 × 2 = 200" }),
    { t: "doc", id: "b-ev", x: 0.5, y: 7.6, w: 1.4, d: 1.2, h: 0.4, info: "비동기 호출: 호출한 쪽은 결과를 기다리지 않음" },
    tag("b-ev", [1.2, 8.2, 0.45], ["비동기 호출"]),
    flat("b-road", 2.0, 7.6, 11.9, 1.2, "road", "비동기 호출 실패 → 재시도 → 실패 대상"),
    flat("b-turn", 12.7, 4.2, 1.2, 3.4, "road", "재시도해도 실패하면 실패 대상으로"),
    ...[5.0, 7.4, 9.8].map((x, i) => ({ t: "gate", id: "bg" + i, from: [x, 7.6], to: [x, 8.8], warn: true,
      info: ["Lambda 실행: 처리 실패", "재시도 1: 비동기 호출 실패는 기본 2번 재시도", "재시도 2: 그래도 실패하면 실패 대상(destination)이나 DLQ로"][i] })),
    ...svc("b-dlq", 12.6, 2.6, 1.4, 1.2, 0.6, "실패 대상 · DLQ", { kind: "queue", mat: "m-lc", tone: "warn", info: "재시도해도 실패하면 실패 대상(destination)이나 DLQ로 보냄" }),
    { t: "runner", kind: "packet", route: [[2.0, 8.2], [13.3, 8.2], [13.3, 4.2]], base: "비동기 이벤트", tone: "warn", stop: "end",
      gates: [{ at: [5.0, 8.2], label: "① 처리 실패" }, { at: [7.4, 8.2], label: "② 재시도 1 · 실패" }, { at: [9.8, 8.2], label: "③ 재시도 2 · 실패" }] },
  ];

  // ── 디테일 ②: 같은 템플릿을 계정마다, Lambda는 조금씩 ────────────────────────
  const detail2 = () => [
    ...ground,
    flat("v-road", 0.6, 1.4, 10.6, 1.2, "road", "같은 템플릿을 계정마다 차례로 승격"),
    ...[3.4, 6.6, 9.8].map((x, i) => ({ t: "gate", id: "vg" + i, from: [x, 1.4], to: [x, 2.6], info: ["개발 계정", "스테이징 계정", "운영 계정"][i] })),
    { t: "runner", kind: "packet", route: [[0.6, 2.0], [10.8, 2.0]], base: "같은 템플릿", stop: "end",
      gates: [{ at: [3.4, 2.0], label: "① 개발 계정" }, { at: [6.6, 2.0], label: "② 스테이징 계정" }, { at: [9.8, 2.0], label: "③ 운영 계정으로 승격" }] },
    flat("v-in", 0.2, 6.8, 1.4, 0.8, "stream", "들어오는 요청"),
    ...svc("v-alias", 1.6, 6.4, 1.6, 1.6, 0.9, "Lambda 별칭 · 요청 입구", { mat: "m-subject", tone: "accent", info: "별칭(alias): 요청은 별칭으로 들어오고, 별칭이 버전마다 트래픽을 나눔" }),
    link("v-a0", [0.9, 7.2, 0.1], [2.4, 7.2, 0.9], { flow: true, lift: 0.3 }),
    ...svc("v-1", 6.4, 5.4, 1.6, 1.6, 1.0, "버전 1 · 대부분", { kind: "compute", info: "지금 버전: 트래픽 대부분" }),
    ...svc("v-2", 5.8, 9.4, 1.6, 1.0, 1.0, "버전 2 · 조금씩", { kind: "compute", mat: "m-lb", tone: "good", info: "새 버전: 트래픽을 조금씩 옮겨 받음" }),
    link("v-a1", [2.4, 7.2, 0.9], [7.2, 6.2, 1.0], { flow: true, lift: 0.6 }),
    link("v-a2", [2.4, 7.2, 0.9], [6.6, 9.9, 1.0], { flow: true, lift: 0.6 }),
    ...svc("v-cd", 12.2, 5.0, 1.8, 1.6, 1.2, "CodeDeploy · 점진 배포", { kind: "flow", info: "CodeDeploy: 별칭의 트래픽을 새 버전으로 조금씩 옮김. 문제가 생기면 자동 롤백" }),
    link("v-shift", [13.1, 5.8, 1.2], [2.4, 7.2, 0.9], { kind: "ask", lift: 1.6, info: "트래픽을 조금씩 새 버전으로" }),
    link("v-rb", [13.1, 5.8, 1.2], [6.6, 9.9, 1.0], { kind: "claim", lift: 0.5, info: "문제가 생기면 자동 롤백" }),
  ];

  // ── 정리 그림: 커밋에서 운영까지 ────────────────────────────────────────
  const overview = () => [
    ...ground,
    { t: "doc", id: "o-git", x: 0.2, y: 5.4, w: 1.4, d: 1.2, h: 0.4, info: "Git 저장소: 코드 + 템플릿" },
    tag("o-git", [0.9, 6.0, 0.45], ["Git 저장소"]),
    flat("o-road", 1.8, 5.4, 13.0, 1.2, "road", "CodePipeline: 커밋부터 운영 배포까지"),
    ...[4.0, 7.4, 10.8, 14.0].map((x, i) => ({ t: "gate", id: "og" + i, from: [x, 5.4], to: [x, 6.6],
      info: ["CodeBuild: pytest 단위 테스트 · 빌드", "CloudFormation: 변경 세트를 보고 배포", "통합 테스트 + 수동 승인", "운영: Lambda는 별칭 + CodeDeploy 점진 배포"][i] })),
    ...svc("o-build", 3.2, 0.6, 1.6, 1.6, 0.9, "CodeBuild · pytest", { kind: "compute", info: "CodeBuild: Glue 로컬 개발 이미지로 pytest 단위 테스트" }),
    ...svc("o-cfn", 6.6, 9.4, 1.6, 1.2, 1.0, "CloudFormation", { kind: "compute", info: "CloudFormation: 변경 세트로 바뀔 내용을 먼저 봄. 데이터 리소스에는 DeletionPolicy: Retain" }),
    ...svc("o-prd", 13.6, 0.6, 1.6, 1.6, 1.2, "운영 · 점진 배포", { mat: "m-subject", tone: "accent", info: "운영 계정: 같은 템플릿. Lambda는 별칭 + CodeDeploy로 조금씩, 문제 시 자동 롤백" }),
    link("o-build-l", [4.0, 5.6, 1.0], [4.0, 1.4, 0.9], { kind: "ask", lift: 0.4 }),
    link("o-cfn-l", [7.4, 6.4, 1.0], [7.4, 10.0, 1.0], { kind: "ask", lift: 0.4 }),
    link("o-prd-l", [14.0, 5.6, 1.0], [14.4, 1.4, 1.2], { kind: "ask", lift: 0.4 }),
    person("o-appr", 11.6, 10.4, ["승인 담당자"], { mat: "p-a", info: "수동 승인: 통합 테스트 결과를 보고 운영 배포를 허락" }),
    link("o-ok", [11.6, 10.2, 1.4], [10.8, 6.4, 1.0], { kind: "ask", lift: 0.6 }),
    ...svc("o-s3", 2.4, 9.4, 1.2, 1.2, 0.8, "원본 버킷 · Retain", { kind: "bucket", tone: "good", info: "원본 버킷: DeletionPolicy: Retain으로 스택을 지워도 남음" }),
    { t: "runner", kind: "packet", route: [[1.8, 6.0], [14.8, 6.0]], base: "커밋", stop: "end",
      gates: [{ at: [4.0, 6.0], label: "① 단위 테스트 통과" }, { at: [7.4, 6.0], label: "② 변경 세트 · 배포" }, { at: [10.8, 6.0], label: "③ 통합 테스트 · 승인" }, { at: [14.0, 6.0], label: "④ 운영 · 점진 배포" }] },
  ];

  // ── 패널 ──────────────────────────────────────────────────────────
  const table = (head, rows) => `<div class="scroll"><table><thead><tr>${head.map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
  const kv = (rows) => `<div class="scroll"><table><tbody>${rows.map(([k, v]) => `<tr><th scope="row">${k}</th><td>${v}</td></tr>`).join("")}</tbody></table></div>`;
  const list = (items) => `<ul>${items.map((x) => `<li>${x}</li>`).join("")}</ul>`;

  const P_LIMIT = kv([
    ["실행 시간", "최대 15분"],
    ["메모리", "128MB~10,240MB. CPU도 메모리에 비례"],
    ["/tmp", "512MB~10,240MB. 실행이 끝나면 보장되지 않음"],
    ["동시 실행", "리전당 기본 1,000"],
    ["페이로드", "동기 6MB, 비동기 1MB"],
    ["레이어", "함수당 최대 5개"],
  ]) + "<p>DB 연결 · SDK 클라이언트는 핸들러 밖에서 초기화해 재사용</p>";
  const P_CONC = table(["설정", "하는 일", "이럴 때"], [
    ["예약 동시성", "함수 하나가 쓸 수 있는 최대치를 확보 · 제한", "다른 함수에 밀리지 않게, 뒷단 DB 보호. 0이면 호출이 멈춤(긴급 차단)"],
    ["프로비저닝된 동시성", "미리 초기화해 둔 실행 환경", "콜드 스타트 지연을 없앨 때"],
    ["리전 한도", "동시 실행 리전당 기본 1,000", "넘으면 스로틀링: 비동기 호출은 재시도, 동기 호출은 429 오류"],
  ]) + "<p>많은 Lambda가 RDS에 연결을 폭주시키면(too many connections) RDS Proxy: 연결 풀을 관리해 적은 수의 DB 연결을 함께 씀</p>";
  const P_STORE = table(["어디에", "성격", "쓰임"], [
    ["Lambda 레이어", "공통 라이브러리를 따로 패키징. 함수당 최대 5개", "여러 함수가 같은 라이브러리를 씀"],
    ["/tmp", "실행 환경의 임시 공간, 512MB~10,240MB. 실행이 끝나면 보장 안 됨", "실행 중에 잠깐 쓰는 파일"],
    ["EFS 마운트", "여러 함수가 공유하고 계속 남음. VPC 설정 필요", "큰 모델 · 라이브러리, 함께 쓰는 파일"],
    ["S3", "-", "최종 결과"],
    ["컨테이너 이미지", "배포 방식", "라이브러리가 매우 클 때"],
  ]);
  const P_IAC = table(["도구", "작성 방식", "특징"], [
    ["CloudFormation", "YAML · JSON 템플릿", "리소스를 선언. 스택 단위로 생성 · 변경 · 삭제"],
    ["CDK", "Python · TypeScript 코드", "CloudFormation 템플릿을 생성. cdk synth · cdk diff · cdk deploy"],
    ["SAM", "서버리스 전용 축약 문법", "Lambda, Step Functions, DynamoDB, API Gateway. sam build · sam deploy, sam local invoke로 로컬 테스트"],
  ]) + "<p>같은 템플릿으로 개발 · 운영 환경을 똑같이 반복 생성</p>";
  const P_STACK = kv([
    ["DeletionPolicy: Retain · Snapshot", "스택을 지워도 S3 버킷 · DB 데이터를 남김. 데이터 리소스에는 필수"],
    ["종료 보호", "스택 삭제 자체를 막을 뿐. 리소스 보존 정책은 아님"],
    ["변경 세트", "적용 전에 무엇이 바뀌는지 미리 봄"],
    ["드리프트 감지", "콘솔에서 손으로 바꾼 설정 찾기"],
    ["StackSets", "여러 계정 · 리전에 한 번에 배포"],
  ]);
  const P_CICD = table(["서비스", "하는 일"], [
    ["CodePipeline", "소스 → 빌드 → 배포 단계를 연결"],
    ["CodeBuild", "테스트와 빌드 실행"],
    ["CodeDeploy", "Lambda · EC2 배포(점진 배포 포함)"],
  ]) + `<h4>데이터 파이프라인 테스트</h4>${list(["변환 함수 단위 테스트", "샘플 데이터 통합 테스트", "데이터 품질 검사"])}<h4>엔지니어링 습관</h4>${list(["버전 관리(Git)로 Glue 스크립트, SQL, DAG를 관리", "구조화된 로그(JSON)와 CloudWatch 지표"])}`;
  const P_DIST = `<h4>분산 처리</h4>${list([
    "Spark: 데이터를 파티션으로 나눠 실행기(executor)가 병렬 처리",
    "그룹 · 조인 때는 같은 키를 한 곳에 모으는 셔플이 일어나 비용이 큼",
    "MapReduce: 맵(나눠 처리) → 셔플 → 리듀스(합치기)",
  ])}<h4>코드 실행 시간 줄이기</h4>${list([
    "필요한 컬럼만 읽기, 조인 전에 필터",
    "작은 테이블은 브로드캐스트 조인: 작은 테이블을 모든 노드에 복사해 셔플을 없앰",
    "행 단위 Python UDF 대신 내장 함수 · 벡터화(pandas UDF)",
    "API는 배치로 호출",
  ])}`;
  const P_DS = table(["구조", "AWS에서 보이는 곳"], [
    ["트리", "B-tree 인덱스(RDS), 계층 데이터(조직도), 파티션 경로"],
    ["그래프", "노드와 관계. 추천, 사기 탐지, 소셜 네트워크 → Neptune"],
    ["해시", "파티션 키 배정(Kinesis, DynamoDB), 조인"],
  ]) + "<h4>언어와 프레임워크</h4>" + table(["언어", "쓰임"], [
    ["Python", "PySpark, boto3(AWS SDK로 서비스 API를 코드에서 호출)"],
    ["SQL", "Athena · Redshift"],
    ["Scala · Java", "Spark, Flink"],
    ["Bash · PowerShell", "자동화 스크립트"],
    ["R", "통계"],
  ]);
  const P_D1 = `<h4>숫자</h4>${kv([
    ["필요한 동시성", "초당 요청 수 × 평균 실행 시간(초)"],
    ["예", "초당 100건 × 2초 = 200"],
    ["동시 실행", "리전당 기본 1,000"],
    ["비동기 호출 실패", "기본 2번 재시도 후 실패 대상(destination)이나 DLQ"],
  ])}<h4>콜드 스타트 · 비용</h4>${list([
    "예약 동시성 0: 함수 호출이 멈춤(긴급 차단)",
    "SnapStart(Java, Python, .NET): 초기화된 스냅샷에서 시작해 콜드 스타트를 줄임",
    "Lambda Power Tuning: 메모리 설정을 바꿔 가며 비용 · 속도 최적점을 찾음",
  ])}`;
  const P_D2 = `<h4>SAM</h4>${list([
    "Transform: AWS::Serverless-2016-10-31",
    "AWS::Serverless::Function · StateMachine · SimpleTable",
    "sam build → sam deploy(내부적으로 CloudFormation 변경 세트), sam local invoke로 로컬 테스트",
  ])}<h4>CDK</h4>${list(["cdk synth: 템플릿 생성", "cdk diff: 변경 비교", "cdk deploy: 배포"])}<h4>데이터 파이프라인 CI/CD</h4>${list([
    "Glue 스크립트를 Git으로 관리하고, CodeBuild에서 Glue 로컬 개발 이미지로 pytest 단위 테스트",
    "개발 → 스테이징 → 운영 계정으로 같은 템플릿을 승격",
    "Lambda는 별칭(alias) + CodeDeploy로 트래픽을 조금씩 옮기는 점진 배포. 문제 시 자동 롤백",
  ])}`;
  const P_RECAP = table(["문제에 이런 말이 나오면", "정답", "헷갈리는 오답"], [
    ["서버리스 리소스를 코드로 정의, 로컬 테스트", "AWS SAM", "-"],
    ["파이프라인 인프라를 코드로 배포, 스택 삭제 시 데이터 보존", "CloudFormation · CDK + DeletionPolicy: Retain", "종료 보호만"],
    ["여러 Lambda가 같은 라이브러리 사용", "Lambda 레이어", "실행마다 pip 설치"],
    ["많은 Lambda가 RDS 연결을 폭주시킴", "RDS Proxy", "인스턴스 업그레이드"],
    ["몰린 첫 요청이 느림(콜드 스타트)", "프로비저닝된 동시성", "예약 동시성: 확보 · 제한만"],
    ["다른 함수에 밀리지 않게, 뒷단 DB 보호", "예약 동시성", "-"],
    ["필요한 동시성 어림", "초당 요청 수 × 평균 실행 시간", "초당 요청 수만"],
    ["Glue 스크립트를 커밋하면 자동 배포", "CodePipeline · CodeBuild · CodeDeploy", "-"],
    ["새 Lambda 버전을 조금씩, 문제면 되돌림", "별칭 + CodeDeploy 점진 배포 · 자동 롤백", "-"],
    ["적용 전에 바뀔 내용 확인", "변경 세트 · cdk diff", "-"],
    ["콘솔에서 손으로 바꾼 설정 찾기", "드리프트 감지", "-"],
    ["조인이 느림, 한쪽 테이블이 작음", "브로드캐스트 조인", "-"],
    ["추천 · 사기 탐지 · 소셜 네트워크", "그래프 → Neptune", "-"],
  ]);

  // ── 시험 문제(보기마다 그림이 바뀜) ────────────────────────────────────
  const EXAM = [
    { k: "reserved", v: "① 예약 동시성을 200으로 설정한다", ok: false, go: 2, why: "예약 동시성은 함수가 쓸 수 있는 최대치를 확보 · 제한할 뿐, 실행 환경을 미리 초기화하지 않음. 몰린 첫 요청은 여전히 초기화를 기다림" },
    { k: "prov", v: "② 프로비저닝된 동시성을 설정해 실행 환경을 미리 초기화해 둔다", ok: true, why: "정답. 프로비저닝된 동시성은 미리 초기화해 둔 실행 환경이라 콜드 스타트 지연을 없앰" },
    { k: "timeout", v: "③ 함수 제한 시간을 최대값인 15분으로 늘린다", ok: false, go: 1, why: "제한 시간은 한 번의 실행이 얼마나 오래 돌 수 있는지일 뿐. 실행 환경을 준비하는 시작 지연과 관계없음" },
    { k: "quota", v: "④ 리전 동시 실행 한도를 늘려 달라고 요청한다", ok: false, go: 2, why: "한도는 넘쳤을 때의 스로틀링(동기 호출 429)에 해당함. 지금은 스로틀링이 없고, 한도를 늘려도 새 실행 환경은 초기화부터 시작함" },
  ];
  const XL = 5.6; // 시험 그림의 길 가운데 y
  const ENV = { // 실행 환경 이름표: 보기마다 무엇이 그대로인지
    none: ["실행 환경 · 요청 때 초기화"],
    reserved: ["예약 200 · 초기화는 그대로"],
    prov: ["미리 초기화 · 지연 없음"],
    timeout: ["제한 시간과 무관 · 초기화 그대로"],
    quota: ["한도와 무관 · 초기화 그대로"],
  };
  const examScene = (opt) => {
    const k = opt ? opt.k : "none", good = !!(opt && opt.ok);
    const g1 = { at: [4.4, XL] }, g2 = { at: [9.6, XL] };
    const run = {
      reserved: { gates: [{ ...g1, label: "초기화는 그대로" }, { ...g2, label: "여전히 늦은 첫 응답" }], tone: "warn" },
      prov: { gates: [{ ...g1, label: "미리 초기화된 환경" }, { ...g2, label: "첫 요청도 바로 응답" }], tone: "good" },
      timeout: { gates: [{ ...g1, label: "새로 초기화 · 느림" }, { ...g2, label: "여전히 늦은 첫 응답" }], tone: "warn" },
      quota: { gates: [{ ...g1, label: "새로 초기화 · 느림" }, { ...g2, label: "여전히 늦은 첫 응답" }], tone: "warn" },
    }[k] || { gates: [{ ...g1, label: "새로 초기화 · 느림" }, { ...g2, label: "몇 초 늦은 첫 응답" }], tone: "warn" };
    return [
      ...ground,
      flat("x-road", 1.0, XL - 0.6, 12.0, 1.2, "road", "9시에 몰린 요청이 Lambda를 거쳐 응답으로"),
      { t: "gate", id: "x-g1", from: [4.4, XL - 0.6], to: [4.4, XL + 0.6], warn: !good, info: "실행 환경 준비: 새 실행 환경이면 초기화부터(콜드 스타트)" },
      { t: "gate", id: "x-g2", from: [9.6, XL - 0.6], to: [9.6, XL + 0.6], info: "응답" },
      ...(k === "reserved" ? [flat("x-res", 2.9, 0.7, 4.0, 1.6, "region", "예약 동시성 200: 자리만 확보 · 제한")] : []),
      ...[3.2, 4.4, 5.6].map((x, i) => ({ t: "box", id: "x-env" + i, x, y: 1.0, w: 1.0, d: 1.0, h: 0.7, kind: "compute", mat: good ? "m-lb" : "m-civic",
        info: good ? "미리 초기화해 둔 실행 환경" : "요청이 와야 초기화되는 실행 환경" })),
      tag("x-env", [3.2, 1.0, 0.75], ENV[k], { tone: good ? "good" : opt ? "warn" : undefined }),
      link("x-el", [4.9, 1.5, 0.7], [4.4, XL - 0.2, 1.0], { kind: "ask", lift: 0.4 }),
      ...svc("x-app", 10.4, 0.6, 1.6, 1.4, 0.8, "주문 앱", { kind: "device", info: "주문 앱: 응답을 받는 쪽" }),
      link("x-al", [9.6, XL - 0.2, 1.0], [11.2, 1.3, 0.8], { flow: true, lift: 0.4 }),
      { t: "runner", kind: "packet", route: [[1.0, XL], [12.6, XL]], base: "9시 요청 몰림", gates: run.gates, tone: run.tone, stop: "end" },
    ];
  };

  Course.lesson({
    id: "d1-4", unit: "d1", order: 4, minutes: 24,
    title: "1.4 프로그래밍 개념",
    summary: "Lambda 한도 · 동시성 · 레이어, CloudFormation · CDK · SAM과 CodePipeline 배포, Spark 셔플과 자료구조까지 파이프라인을 코드로 다루는 기본기를 익힘",
    legend: ["남색 점 = 데이터 흐름", "회색 점선 = 실행 지시", "빨간 선 = 실패·위험", "길 위 관문 = 단계 · 검사", "서비스·관문을 누르면 설명이 나옴"],
    foot: "근거: AWS DEA-C01 시험 가이드 Task 1.4, 학습서 1장. 수치는 2026-12 기준",
    steps: [
      { short: "문제", chapter: "problem", title: "콘솔에서 손으로 만든 파이프라인",
        body: ["쇼핑몰 데이터 팀의 파이프라인은 엔지니어 한 명이 콘솔에서 손으로 만들었음",
               "자주 터지는 일",
               ["Lambda마다 같은 라이브러리를 따로 넣어 배포", "트래픽이 몰리면 RDS 연결이 폭주함", "스택을 지우면 데이터 버킷도 같이 지워질 수 있음", "테스트 없이 운영에 바로 반영"],
               "Task 1.4는 코드로 다루는 기본기: Lambda 설정, 인프라를 코드로(IaC), CI/CD, 분산 처리와 자료구조"],
        callout: { kind: "insight", text: "같은 템플릿으로 개발 · 운영 환경을 똑같이 반복 생성하는 것이 IaC. 콘솔에서 손으로 바꾼 설정은 드리프트 감지로 찾음" },
        changes: ["+ 데이터 지도: 수집 · 변환 · 오케스트레이션 칸", "! 엔지니어가 콘솔에서 손으로 설정"],
        scene: problem() },

      { short: "Lambda 한도", chapter: "concept", title: "Lambda: 15분 안에, 메모리만큼 CPU",
        body: ["Lambda 한도",
               ["실행 최대 15분", "메모리 128MB~10,240MB. CPU도 메모리에 비례", "/tmp 512MB~10,240MB", "동시 실행 리전당 기본 1,000"],
               "성능: 메모리를 올리면 CPU도 같이 늘어 처리 시간이 줄 수 있음",
               "DB 연결 · SDK 클라이언트는 핸들러 밖에서 초기화해 다음 호출에 재사용",
               "15분 넘는 처리: 타임아웃 연장 불가 → Glue, AWS Batch, ECS Fargate(Task 1.2)"],
        callout: { kind: "tip", text: "‘CPU가 모자라 느림’이면 메모리를 올림. CPU는 메모리에 비례해 같이 늘어남" },
        changes: ["+ Lambda 둘: 128MB · 10,240MB", "+ 시간 길: 5분 · 10분 · 15분 관문", "! 15분이 끝 · 연장 불가"],
        panel: { title: "Lambda 한도", html: P_LIMIT },
        scene: limits() },

      { short: "동시성", chapter: "concept", title: "예약은 자리 확보, 프로비저닝은 미리 초기화",
        body: ["동시 실행은 리전당 기본 1,000. 계정의 함수들이 나눠 씀",
               "예약 동시성: 함수 하나가 쓸 수 있는 최대치를 확보 · 제한",
               ["다른 함수에 밀리지 않게 할 때", "뒷단 DB를 보호할 때"],
               "프로비저닝된 동시성: 미리 초기화해 둔 실행 환경 → 콜드 스타트 지연을 없앰",
               "한도를 넘으면 스로틀링",
               ["비동기 호출: 재시도", "동기 호출: 429 오류"],
               "많은 Lambda가 RDS 연결을 폭주시키면(too many connections) RDS Proxy로 연결을 모아 씀"],
        callout: { kind: "warn", text: "콜드 스타트 지연은 프로비저닝된 동시성. 예약 동시성은 자리를 확보 · 제한할 뿐 미리 초기화하지 않음" },
        changes: ["+ 리전 동시 실행 경계 · 기본 1,000", "+ 프로비저닝 · 예약 · 나머지 칸", "! 한도 넘으면 스로틀링"],
        panel: { title: "동시성 설정", html: P_CONC },
        ox: { q: "콜드 스타트 지연을 없애려면 예약 동시성을 늘리면 된다", a: false, why: "예약 동시성은 최대치를 확보 · 제한할 뿐. 미리 초기화한 실행 환경은 프로비저닝된 동시성" },
        scene: conc() },

      { short: "레이어·저장", chapter: "technique", title: "라이브러리는 레이어, 공유는 EFS, 결과는 S3",
        body: ["Lambda 레이어: 공통 라이브러리를 따로 패키징해 여러 함수가 공유(함수당 최대 5개)",
               ["실행마다 /tmp에 pip로 설치하면 콜드 스타트가 길어지고 실패 위험", "라이브러리가 매우 크면 컨테이너 이미지 배포도 대안"],
               "파일은 어디에",
               ["/tmp: 실행 환경의 임시 공간. 실행이 끝나면 보장되지 않음", "EFS 마운트: 여러 함수가 공유하고 계속 남는 파일, 큰 모델 · 라이브러리. VPC 설정 필요", "최종 결과는 S3에 저장"]],
        callout: { kind: "warn", text: "‘실행마다 pip 설치’는 오답 쪽. 여러 함수의 공통 라이브러리는 레이어" },
        changes: ["+ Lambda 레이어 → 함수 셋", "+ 공유 EFS · 결과 S3 · 임시 /tmp"],
        panel: { title: "코드와 파일의 자리", html: P_STORE },
        ox: { q: "여러 Lambda가 같은 라이브러리를 쓰면 실행할 때마다 /tmp에 pip로 설치하는 것이 좋다", a: false, why: "실행마다 설치하면 콜드 스타트가 길어지고 실패 위험이 있음. 레이어로 분리해 공유함" },
        scene: layers() },

      { short: "IaC 도구", chapter: "concept", title: "인프라를 코드로: 결국 CloudFormation",
        body: ["CloudFormation: YAML · JSON 템플릿으로 리소스를 선언. 스택 단위로 생성 · 변경 · 삭제",
               "CDK: Python · TypeScript 코드로 작성하면 CloudFormation 템플릿을 생성",
               "SAM: 서버리스 전용 축약 문법(Lambda, Step Functions, DynamoDB, API Gateway)",
               ["sam build · sam deploy로 패키징 · 배포", "sam local invoke로 로컬 테스트"],
               "같은 템플릿으로 개발 · 운영 환경을 똑같이 반복 생성"],
        callout: { kind: "tip", text: "‘서버리스 리소스를 코드로 정의하고 로컬에서 테스트’면 SAM. CDK도 인프라를 코드로 정의하지만 로컬 서버리스 테스트 도구로는 SAM CLI가 대표적" },
        changes: ["+ 템플릿 셋: CloudFormation · CDK · SAM", "+ CloudFormation → 개발 스택 · 운영 스택"],
        panel: { title: "IaC 도구", html: P_IAC },
        ox: { q: "CDK로 작성한 코드는 CloudFormation 템플릿으로 바뀌어 배포된다", a: true, why: "CDK는 Python · TypeScript 코드에서 CloudFormation 템플릿을 생성함(cdk synth)" },
        scene: iac() },

      { short: "스택 지키기", chapter: "technique", title: "스택을 지워도 데이터는 남게",
        body: ["DeletionPolicy: Retain · Snapshot: 스택을 지워도 S3 버킷 · DB 데이터를 남김. 데이터 리소스에는 필수",
               "종료 보호: 스택 삭제 자체를 막을 뿐, 리소스 보존 정책은 아님",
               "바꾸기 전 · 바꾼 뒤",
               ["변경 세트: 적용 전에 무엇이 바뀌는지 미리 봄", "드리프트 감지: 콘솔에서 손으로 바꾼 설정 찾기"],
               "StackSets: 여러 계정 · 리전에 한 번에 배포"],
        callout: { kind: "warn", text: "‘스택을 지워도 데이터 버킷은 남게’면 DeletionPolicy: Retain. ‘종료 보호만 켜기’는 오답 쪽" },
        changes: ["+ 스택 삭제가 리소스를 차례로 지나감", "+ 버킷 Retain · DB Snapshot은 남음", "+ 종료 보호: 삭제만 막음"],
        panel: { title: "스택 안전장치", html: P_STACK },
        ox: { q: "스택에 종료 보호를 켜 두면 스택을 삭제할 때 데이터 버킷이 남는다", a: false, why: "종료 보호는 스택 삭제 자체를 막을 뿐. 삭제할 때 리소스를 남기는 것은 DeletionPolicy: Retain" },
        scene: guard() },

      { short: "CI/CD", chapter: "technique", title: "커밋하면 테스트를 거쳐 운영까지",
        body: ["CodePipeline이 단계를 연결",
               ["Git 저장소: 코드 + 템플릿", "CodeBuild: 단위 테스트 · 빌드", "개발 배포: CloudFormation", "통합 테스트 + 수동 승인 → 운영 배포"],
               "CodeDeploy: Lambda · EC2 배포(점진 배포 포함)",
               "데이터 파이프라인 테스트: 변환 함수 단위 테스트, 샘플 데이터 통합 테스트, 데이터 품질 검사",
               "버전 관리(Git)로 Glue 스크립트, SQL, DAG를 관리. 로그는 구조화된 JSON, 지표는 CloudWatch"],
        callout: { kind: "tip", text: "‘Glue 스크립트를 커밋하면 자동 배포’면 CodePipeline · CodeBuild · CodeDeploy" },
        changes: ["+ Git → CodeBuild → 개발 배포 → 승인 → 운영 배포", "+ CodePipeline이 단계를 연결", "+ 승인 담당자"],
        panel: { title: "CI/CD", html: P_CICD },
        scene: cicd() },

      { short: "분산 처리", chapter: "concept", title: "나눠서 처리하고, 셔플은 줄임",
        body: ["큰 데이터를 여러 노드로 나눠 동시에 처리",
               "Spark: 데이터를 파티션으로 나눠 실행기(executor)가 병렬 처리",
               "그룹 · 조인 때는 같은 키를 한 곳에 모으는 셔플이 일어나 비용이 큼",
               "MapReduce: 맵(나눠 처리) → 셔플 → 리듀스(합치기)",
               "코드 실행 시간 줄이기",
               ["필요한 컬럼만 읽고, 조인 전에 필터", "작은 테이블은 브로드캐스트 조인", "행 단위 Python UDF 대신 내장 함수 · 벡터화(pandas UDF)", "API는 배치로 호출"]],
        callout: { kind: "tip", text: "‘조인이 느림, 한쪽 테이블이 작음’이면 브로드캐스트 조인. 작은 테이블을 모든 노드에 복사해 셔플을 없앰" },
        changes: ["+ 파티션 넷 → 실행기(맵)", "! 셔플: 같은 키를 한 곳에", "+ 리듀스 → S3 결과"],
        panel: { title: "분산 처리와 코드 속도", html: P_DIST },
        scene: dist() },

      { short: "자료구조", chapter: "concept", title: "트리 · 그래프 · 해시가 숨은 곳",
        body: ["트리: B-tree 인덱스(RDS), 계층 데이터(조직도), 파티션 경로",
               "그래프: 노드와 관계. 추천, 사기 탐지, 소셜 네트워크 → Neptune",
               "해시: 파티션 키 배정(Kinesis, DynamoDB), 조인",
               "언어와 프레임워크",
               ["Python(PySpark, boto3), SQL(Athena · Redshift)", "Scala · Java(Spark, Flink), Bash · PowerShell(자동화 스크립트), R(통계)"]],
        callout: { kind: "tip", text: "‘관계를 따라가는 조회(추천, 사기 탐지, 소셜 네트워크)’면 그래프 → Neptune" },
        changes: ["+ 트리: S3 파티션 경로", "+ 그래프 → Neptune", "+ 해시: 키마다 파티션 배정"],
        panel: { title: "자료구조와 언어", html: P_DS },
        scene: ds() },

      { short: "디테일 ①", chapter: "detail", title: "실전 디테일 ① 동시성 계산과 비동기 재시도",
        body: ["필요한 동시성 ≈ 초당 요청 수 × 평균 실행 시간(초)",
               ["초당 100건 × 2초 = 200"],
               "예약 동시성을 0으로 두면 함수 호출이 멈춤(긴급 차단)",
               "비동기 호출 실패는 기본 2번 재시도 후 실패 대상(destination)이나 DLQ로",
               "콜드 스타트 · 비용",
               ["SnapStart(Java, Python, .NET): 초기화된 스냅샷에서 시작해 콜드 스타트를 줄임", "Lambda Power Tuning: 메모리 설정을 바꿔 가며 비용 · 속도 최적점을 찾음"]],
        callout: { kind: "warn", text: "동시성은 초당 요청 수가 아니라 ‘초당 요청 수 × 실행 시간’. 초당 100건이라도 2초씩 걸리면 200이 필요함" },
        changes: ["+ 초당 100건 · 건당 2초 → 동시 실행 200", "! 비동기 호출 실패 → 2번 재시도 → DLQ"],
        panel: { title: "동시성 · 재시도 숫자", html: P_D1 },
        ox: { q: "예약 동시성을 0으로 두면 그 함수의 호출이 멈춘다", a: true, why: "예약 동시성 0은 긴급 차단 용도. 함수 호출이 멈춤" },
        scene: detail1() },

      { short: "디테일 ②", chapter: "detail", title: "실전 디테일 ② 같은 템플릿, 조금씩 배포",
        body: ["SAM: Transform: AWS::Serverless-2016-10-31",
               ["리소스: AWS::Serverless::Function · StateMachine · SimpleTable", "sam build → sam deploy(내부적으로 CloudFormation 변경 세트), sam local invoke로 로컬 테스트"],
               "CDK: cdk synth(템플릿 생성), cdk diff(변경 비교), cdk deploy",
               "데이터 파이프라인 CI/CD",
               ["Glue 스크립트를 Git으로 관리하고, CodeBuild에서 Glue 로컬 개발 이미지로 pytest 단위 테스트", "개발 → 스테이징 → 운영 계정으로 같은 템플릿을 승격"],
               "Lambda는 별칭(alias) + CodeDeploy로 트래픽을 조금씩 옮기는 점진 배포. 문제 시 자동 롤백"],
        callout: { kind: "tip", text: "‘새 버전을 조금씩 내보내고 문제면 되돌림’이면 Lambda 별칭 + CodeDeploy 점진 배포" },
        changes: ["+ 같은 템플릿: 개발 → 스테이징 → 운영 계정", "+ 별칭 → 버전 1 · 버전 2", "+ CodeDeploy: 점진 배포 · 자동 롤백"],
        panel: { title: "SAM · CDK · 배포 세부", html: P_D2 },
        scene: detail2() },

      { short: "정리", chapter: "recap", title: "정리: 코드로 만들고, 테스트하고, 조금씩 배포",
        body: ["Lambda: 최대 15분, 메모리를 올리면 CPU도. 콜드 스타트는 프로비저닝된 동시성, 확보 · 제한은 예약 동시성",
               "공통 라이브러리는 레이어, 공유 파일은 EFS, 결과는 S3. RDS 연결 폭주는 RDS Proxy",
               "IaC: CloudFormation(템플릿) · CDK(코드 → 템플릿) · SAM(서버리스 + 로컬 테스트). 데이터 리소스에는 DeletionPolicy: Retain",
               "CI/CD: CodePipeline이 CodeBuild 테스트 → 배포 → 승인 → 운영을 연결. Lambda는 별칭 + CodeDeploy로 조금씩",
               "분산 처리는 셔플을 줄이고, 자료구조는 트리 · 그래프 · 해시"],
        callout: { kind: "tip", text: "아래 ‘이 내용을 묻는 문제’에서 Task 1.4 문제로 바로 갈 수 있음" },
        topics: [T],
        panel: { title: "시험 직전 표 · 프로그래밍 개념", html: P_RECAP },
        scene: overview() },

      { short: "시험 문제", chapter: "exam", title: "아침 9시, 첫 요청만 느리다",
        body: ["주문 조회 API 뒤의 Lambda 함수는 밤새 호출이 거의 없다가 매일 아침 9시에 요청이 몰린다. 이때 처음 몰린 요청들만 응답이 몇 초씩 늦고, 이후에는 빠르다. 스로틀링 오류는 없다. 코드를 바꾸지 않고 이 지연을 없애는 가장 알맞은 방법은?"],
        quiz: { options: EXAM, explain: "<p>처음 몰린 요청이 늦는 것은 실행 환경을 새로 초기화하는 콜드 스타트 때문임. 프로비저닝된 동시성은 미리 초기화해 둔 실행 환경이라 콜드 스타트 지연을 없앰. 예약 동시성은 최대치를 확보 · 제한할 뿐이고, 제한 시간과 리전 한도는 시작 지연과 관계없음</p>" },
        scene: ({ opt }) => examScene(opt) },
    ],
  });
})();
