/* Task 1.2 데이터 변환과 처리 (도메인 1 · Skill 1.2.1~1.2.10)
 * 근거: 학습서(book.html) 1장 Task 1.2, 3장 스큐 대응, 시험 직전 총정리 도메인 1 표, 1장 문제 풀이 해설.
 * 수치는 2026-12 기준(Glue 타임아웃 기본값 2,880분(4.0 이하) · 480분(5.0 이상), Athena CTAS 파티션 100개).
 * 그림 좌표: x 0~15.4(오른쪽 아래), y 0~10.6(왼쪽 아래). 원본(S3 Raw)은 왼쪽 위 가장자리(x 작음), 결과는 오른쪽 아래(x 큼). */
(() => {
  const T = "Task 1.2 · 데이터 변환과 처리";
  const { svc, link, tag, flat, person } = W;
  const ground = W.ground();

  // ── 작업 넷 → 엔진 넷 → S3 정제 영역 ─────────────────────────────────
  const ROW = [1.2, 3.9, 6.6, 9.3]; // 줄 가운데 y. 이름표가 겹치지 않게 2.7씩 띄움
  const JOB = [
    { id: "j-ev", name: "파일 하나 · 몇 초", info: "작업 ①: 파일이 올라올 때마다 형식만 검사. 몇 초면 끝남 → Lambda" },
    { id: "j-night", name: "매일 밤 · 수백 GB", info: "작업 ②: 주문 CSV를 정제·조인해 Parquet로. 새 파일만 처리해야 함 → Glue Job + Job Bookmark" },
    { id: "j-jar", name: "기존 Spark JAR", info: "작업 ③: 이미 있는 Spark 코드(JAR). 코드를 그대로 써야 함 → EMR (가끔 돌리면 EMR Serverless)" },
    { id: "j-sql", name: "SQL로 Parquet", info: "작업 ④: 분석가가 SQL만으로 CSV 테이블을 Parquet로 바꾸고 싶음 → Athena CTAS" },
  ];
  const ENG = [
    { id: "e-lam", name: "Lambda", info: "Lambda: 이벤트별 짧은 처리. 최대 15분, 소량. 몇 초짜리는 Glue보다 쌈" },
    { id: "e-glue", name: "Glue Job · Spark", factory: true, info: "Glue Job: 서버리스 Spark. 운영 부담 최소, 중대형 배치 ETL. DPU × 시간으로 과금" },
    { id: "e-emr", name: "EMR", factory: true, info: "EMR: 기존 Spark·Hive·Presto 코드, 세밀한 튜닝, 초대형 처리" },
    { id: "e-ath", name: "Athena CTAS", info: "Athena CTAS: SQL 한 번으로 S3 데이터를 Parquet·파티션으로 바꿔 새 테이블을 만듦. 쿼리당 파티션 최대 100개" },
  ];
  const raw = () => [{ t: "slab", id: "raw", x: 0.3, y: 0.4, w: 2.4, d: 9.8, h: 0.14, mat: "m-lot", info: "S3 Raw 영역: 수집한 원본(CSV·JSON)을 그대로 둠. 로직을 고치면 여기서 다시 읽음" }];
  const cur = () => [
    { t: "slab", id: "cur", x: 11.4, y: 0.6, w: 3.6, d: 9.6, h: 0.14, mat: "m-subject", info: "S3 정제 영역: 변환 결과를 Parquet로 날짜별 경로에 씀" },
    tag("cur", [13.2, 5.4, 0.2], ["S3 정제 · Parquet"]),
  ];
  const jobs = () => JOB.flatMap((j, i) => [
    { t: "doc", id: j.id, x: 0.6, y: ROW[i] - 0.55, w: 1.8, d: 1.1, h: 0.45, z: 0.14, info: j.info },
    tag(j.id, [1.5, ROW[i], 0.65], [j.name], { info: j.info }),
  ]);
  const EX = [5.0, 6.0, 7.0, 8.0]; // 엔진을 비스듬히 놓아 이름표끼리 겹치지 않게 함
  const engines = () => ENG.flatMap((g, i) => [
    ...svc(g.id, EX[i], ROW[i] - 0.6, 1.8, 1.2, g.factory ? 0.8 : 0.9, g.name, { factory: g.factory, mat: "m-subject", tone: "accent", info: g.info }),
    link("f-j" + i, [1.5, ROW[i], 0.6], [EX[i] + 0.9, ROW[i], 1.0], { flow: true, lift: 0.6 }),
    link("f-e" + i, [EX[i] + 0.9, ROW[i], 1.0], [12.0, ROW[i], 0.2], { flow: true, lift: 0.6 }),
  ]);
  const overview = () => [...ground, ...raw(), ...cur(), ...jobs(), ...engines()];

  // ── Glue Job 안쪽: 드라이버 하나 + 워커 여섯(둘은 쉼) ─────────────────────
  const WK = [[6.6, 1.2], [8.6, 1.2], [6.6, 4.2], [8.6, 4.2], [6.6, 7.2], [8.6, 7.2]];
  const glueJob = () => [
    ...ground,
    { t: "slab", id: "g-raw", x: 0.4, y: 1.4, w: 2.4, d: 7.6, h: 0.14, mat: "m-lot", info: "S3 Raw: 원본 CSV·JSON" },
    tag("g-raw", [1.6, 5.2, 0.2], ["S3 Raw"]),
    flat("g-job", 3.6, 0.6, 7.0, 9.4, "region", "Glue Job: AWS가 Spark 실행 환경을 띄우고 끝나면 거둠. 서버 관리 없음. 과금은 DPU · 시간"),
    tag("g-job", [7.4, 9.7, 0.05], ["Glue Job · 과금 = DPU × 시간"], { tone: "accent" }),
    ...svc("g-drv", 4.2, 1.0, 1.4, 1.6, 1.5, "드라이버", { kind: "compute", mat: "m-subject", tone: "accent", info: "드라이버: 일을 나눠 워커에게 맡기고 결과를 모음. collect()로 큰 데이터를 드라이버에 모으면 OOM" }),
    ...WK.flatMap(([x, y], i) => svc("wk" + i, x, y, 1.2, 1.2, 0.9, "워커 G.1X · 1 DPU", { kind: "compute", tag: i === 0, dim: i >= 4,
      info: i >= 4 ? "Auto Scaling: 일이 적으면 워커를 덜 씀. 필요한 만큼만 워커 사용" : "워커: Spark 작업을 나눠 처리. G.1X = 1 DPU = 4 vCPU · 16GB, G.2X = 2 DPU" })),
    ...WK.slice(0, 4).map(([x, y], i) => link("ga" + i, [4.9, 1.8, 1.6], [x + 0.6, y + 0.6, 1.0], { kind: "ask", lift: 0.5 })),
    tag("as", [9.2, 7.8, 1.0], ["Auto Scaling · 필요한 만큼만"], { tone: "good", info: "Auto Scaling: 필요한 만큼만 워커를 씀. 쉬는 워커는 띄우지 않음" }),
    link("gin", [1.6, 5.2, 0.2], [7.2, 4.8, 1.0], { flow: true, lift: 1.0 }),
    link("gout", [9.2, 4.8, 1.0], [12.8, 5.2, 0.2], { flow: true, lift: 0.8 }),
    { t: "slab", id: "g-out", x: 11.6, y: 1.4, w: 3.4, d: 7.6, h: 0.14, mat: "m-subject", info: "S3 정제 영역: Parquet로 씀" },
    tag("g-out", [13.3, 5.2, 0.2], ["S3 · Parquet"]),
  ];

  // ── Job Bookmark: 1회차에 처리한 파일은 건너뛰고 새 파일만 ───────────────────
  const bookmark = () => [
    ...ground,
    { t: "slab", id: "b-raw", x: 0.4, y: 3.0, w: 2.8, d: 5.0, h: 0.14, mat: "m-lot", info: "S3 orders/ 폴더: 매일 새 파일이 추가됨" },
    { t: "doc", id: "f01", x: 0.9, y: 3.4, w: 1.6, d: 1.0, h: 0.4, z: 0.14, dim: true, info: "file-01: 1회차에 처리함 → 2회차에는 건너뜀" },
    { t: "doc", id: "f02", x: 0.9, y: 4.8, w: 1.6, d: 1.0, h: 0.4, z: 0.14, dim: true, info: "file-02: 1회차에 처리함 → 2회차에는 건너뜀" },
    { t: "doc", id: "f03", x: 0.9, y: 6.4, w: 1.6, d: 1.0, h: 0.4, z: 0.14, info: "file-03: 1회차 뒤에 새로 들어온 파일 → 2회차에 이것만 처리" },
    tag("f01", [1.7, 3.9, 0.6], ["file-01 · 02 · 처리함"]),
    tag("f03", [1.7, 6.9, 0.6], ["file-03 · 새 파일"], { tone: "accent" }),
    // 달리는 꾸러미의 이름표는 오른쪽 아래로 쓸고 지나가므로, 다른 이름표는 길에서 멀리(맨 뒤 · 맨 앞) 둠
    flat("b-lane", 3.4, 5.4, 9.2, 1.2, "road", "Glue Job이 S3를 읽어 Redshift에 적재하는 길"),
    flat("b-lane2", 11.4, 2.8, 1.2, 2.6, "road", "Redshift로 적재"),
    { t: "gate", id: "b-g1", from: [5.8, 5.4], to: [5.8, 6.6], info: "① 북마크 확인: 지난 실행에서 처리한 파일(file-01·02)은 건너뜀" },
    { t: "gate", id: "b-g2", from: [9.4, 5.4], to: [9.4, 6.6], info: "② 새 파일만 변환: file-03만 Spark로 처리" },
    { t: "doc", id: "bm", x: 5.0, y: 8.8, w: 1.6, d: 1.2, h: 0.5, info: "북마크: 어디까지 처리했는지 적은 기록. 원천을 transformation_ctx로 식별하고, 스크립트 끝의 job.commit() 때 저장됨" },
    tag("bm", [5.8, 9.4, 0.6], ["북마크 · file-02까지"]),
    link("bm-g", [5.8, 9.4, 0.5], [5.8, 6.4, 1.1], { kind: "ask", lift: 0.4 }),
    ...svc("b-glue", 7.6, 0.4, 2.2, 2.0, 1.0, "Glue Job · 끝에 job.commit()", { kind: "compute", info: "Glue Job 2회차 실행: 원천을 읽을 때 transformation_ctx 지정, 스크립트 끝에서 job.commit() 호출 → 이번에 처리한 위치(file-03)까지 북마크 갱신" }),
    link("glue-g", [8.7, 1.4, 1.1], [9.4, 5.6, 1.1], { kind: "ask", lift: 0.4 }),
    link("commit", [8.4, 2.2, 1.0], [6.2, 9.2, 0.6], { kind: "ask", lift: 1.6, info: "job.commit(): 이번에 처리한 위치(file-03)까지 북마크를 갱신. 빠지면 북마크가 저장되지 않음" }),
    ...svc("b-rs", 11.2, 0.6, 1.6, 1.8, 1.6, "Redshift · 중복 없음", { info: "Redshift: 새 파일분만 적재되어 중복이 없음" }),
    { t: "runner", kind: "packet", route: [[3.4, 6.0], [12.0, 6.0], [12.0, 2.8]], base: "orders/ 파일 셋", gates: [{ at: [5.8, 6.0], label: "① file-01·02 건너뜀" }, { at: [9.4, 6.0], label: "② file-03만 변환" }], stop: "end" },
  ];

  // ── EMR 노드 셋: Primary · Core · Task ─────────────────────────────────
  const emr = () => [
    ...ground,
    flat("cl", 0.6, 0.6, 9.8, 9.6, "fence", "EMR 클러스터(EMR on EC2): 작업 때만 띄우는 임시 클러스터면 끝나면 종료해 비용을 아낌"),
    ...svc("pri", 1.2, 1.2, 1.8, 1.8, 2.0, "Primary · 클러스터 관리", { kind: "compute", mat: "m-subject", tone: "accent", info: "Primary 노드: 클러스터를 관리. 스팟으로 두면 회수될 때 클러스터가 멈출 위험 → 온디맨드" }),
    ...svc("core1", 4.4, 1.0, 1.6, 1.6, 1.3, "Core · 계산 + HDFS", { kind: "compute", info: "Core 노드: 계산하고 HDFS에 데이터를 저장. 빠지면 데이터 손실 위험 → 온디맨드" }),
    ...svc("core2", 1.0, 4.4, 1.6, 1.6, 1.3, "", { kind: "compute", tag: false, info: "Core 노드: 계산 + HDFS 저장 → 온디맨드" }),
    ...svc("task1", 7.6, 1.2, 1.4, 1.4, 0.9, "Task · 계산만 · 스팟", { kind: "compute", mat: "m-lb", tone: "good", info: "Task 노드: 계산만 하고 저장소가 없음. 회수돼도 데이터 손실 없음 → 스팟으로 비용 절감" }),
    ...svc("task2", 4.6, 4.6, 1.4, 1.4, 0.9, "", { kind: "compute", tag: false, mat: "m-lb", info: "Task 노드(스팟): 계산만" }),
    ...svc("task3", 1.4, 7.8, 1.4, 1.4, 0.9, "", { kind: "compute", tag: false, mat: "m-lb", dim: true, info: "스팟 회수된 Task 노드: 저장소가 없어 데이터 손실이 없음. 작업은 다른 노드가 이어 받음" }),
    ...[[5.2, 1.8, 1.4], [1.8, 5.2, 1.4], [8.3, 1.9, 1.0], [5.3, 5.3, 1.0]].map((to, i) => link("pc" + i, [2.1, 2.1, 2.1], to, { kind: "ask", lift: 0.5 })),
    link("spot", [2.1, 8.5, 1.0], [4.4, 10.4, 0.1], { kind: "claim", lift: 0.6, label: "스팟 회수 · 손실 없음" }),
    { t: "slab", id: "emrfs", x: 11.2, y: 1.0, w: 3.8, d: 8.6, h: 0.14, mat: "m-subject", info: "S3(EMRFS): 데이터는 S3에 둠. 클러스터를 꺼도 데이터는 S3에 남음" },
    tag("emrfs", [13.1, 5.3, 0.2], ["S3 · EMRFS"]),
    link("rd", [12.4, 3.0, 0.2], [8.3, 1.9, 1.0], { flow: true, lift: 0.8 }),
    link("wr", [5.3, 5.3, 1.0], [12.2, 6.4, 0.2], { flow: true, lift: 1.0 }),
  ];

  // ── EMR 배포 방식 셋 + 컨테이너 ─────────────────────────────────────
  const pads = () => [
    ...ground,
    flat("pa", 0.5, 0.5, 6.2, 4.2, "region", "EMR on EC2: 노드 종류·크기를 직접 정함. 가장 세밀한 제어"),
    ...[[1.0, 1.0, 1.4, "m-subject"], [3.0, 1.0, 1.1, "m-civic"], [1.0, 2.9, 1.1, "m-civic"], [3.0, 2.9, 0.8, "m-lb"], [5.0, 1.0, 0.8, "m-lb"]].map(([x, y, h, mat], i) =>
      ({ t: "box", id: "pa" + i, x, y, w: 1.3, d: 1.3, h, mat, kind: "compute", info: "EMR on EC2의 노드: Primary · Core · Task를 직접 고름" })),
    tag("pa0", [3.6, 2.6, 1.6], ["EMR on EC2 · 세밀한 제어"]),
    flat("pb", 8.4, 0.5, 6.5, 4.2, "region", "EMR Serverless: EMR과 같은 Spark·Hive 런타임, 클러스터 관리 없음. 작업이 도는 동안만 과금"),
    { t: "doc", id: "jar", x: 8.8, y: 1.6, w: 1.4, d: 1.2, h: 0.45, info: "기존 Spark JAR: 코드를 그대로 제출" },
    ...svc("srv", 11.4, 1.2, 2.4, 2.4, 1.2, "EMR Serverless · 관리 없음", { mat: "m-subject", tone: "accent", info: "EMR Serverless: 작업을 제출하면 필요한 만큼 띄우고 끝나면 거둠. 사전 초기화된 용량으로 시작 지연을 줄임" }),
    link("sub", [9.5, 2.2, 0.5], [12.6, 2.4, 1.3], { kind: "ask", lift: 0.6 }),
    flat("pc", 0.5, 6.0, 6.2, 4.2, "region", "EMR on EKS: 이미 EKS를 운영 중이면 같은 클러스터에서 Spark 실행"),
    ...[[1.0, 6.5, "m-subject"], [2.8, 6.5, "m-subject"], [1.0, 8.4, "m-house"], [2.8, 8.4, "m-house"], [4.6, 8.4, "m-house"]].map(([x, y, mat], i) =>
      ({ t: "box", id: "pod" + i, x, y, w: 1.2, d: 1.2, h: 0.7, mat, kind: "compute", info: mat === "m-subject" ? "EKS 위의 Spark 작업(EMR on EKS)" : "같은 EKS 클러스터의 다른 앱" })),
    tag("pod1", [3.4, 7.1, 0.8], ["EMR on EKS · 같은 EKS에서"]),
    flat("pd", 8.4, 6.0, 6.5, 4.2, "region", "컨테이너 배치: 특정 라이브러리·런타임이 필요할 때"),
    { t: "doc", id: "ecr", x: 8.8, y: 6.4, w: 1.4, d: 1.2, h: 0.5, info: "ECR: 컨테이너 이미지를 저장" },
    tag("ecr", [9.5, 7.0, 0.6], ["ECR · 이미지"]),
    ...svc("batch", 11.2, 7.0, 1.8, 1.8, 1.0, "AWS Batch · Fargate Spot", { info: "AWS Batch: 대량 배치 작업 대기열과 컴퓨팅을 자동 관리. Fargate Spot으로 돌리면 서버 관리 없이 싸게" }),
    ...[[13.6, 6.6], [13.6, 8.4], [11.6, 9.2]].map(([x, y], i) => ({ t: "box", id: "fg" + i, x, y, w: 1.0, d: 1.0, h: 0.6, mat: "m-lb", kind: "compute", info: "Fargate: 서버 관리 없이 컨테이너 실행. Spot으로 중단 가능한 배치 비용 절감" })),
    ...[[14.1, 7.1], [14.1, 8.9], [12.1, 9.7]].map((to, i) => link("disp" + i, [12.1, 7.9, 1.1], [...to, 0.7], { kind: "ask", lift: 0.4 })),
    link("pull", [9.5, 7.0, 0.5], [12.1, 7.9, 1.1], { kind: "ask", lift: 0.5 }),
  ];

  // ── 연결 · 통합: Glue 연결, 연합 쿼리, zero-ETL ─────────────────────────
  const integrate = () => [
    ...ground,
    flat("vpc", 0.3, 2.6, 3.2, 3.2, "fence", "VPC: 안의 DB에 붙으려면 Glue 연결에 서브넷과 보안 그룹을 지정"),
    ...svc("rds", 0.9, 3.3, 1.8, 1.8, 1.4, "RDS · VPC 안", { kind: "db", info: "RDS(MySQL·PostgreSQL): JDBC로 읽음. 주소·자격 증명은 Glue 연결에 담음" }),
    { t: "gate", id: "conn", from: [4.3, 2.4], to: [4.3, 4.2], info: "Glue 연결(Connection): JDBC 주소, 자격 증명, VPC · 서브넷 · 보안 그룹을 담음" },
    tag("conn", [4.3, 3.3, 0.5], ["Glue 연결"], { info: "Glue 연결(Connection): JDBC 주소, 자격 증명, VPC · 서브넷 · 보안 그룹을 담음" }),
    { t: "slab", id: "i-s3", x: 3.8, y: 0.3, w: 2.8, d: 1.6, h: 0.14, mat: "m-subject", info: "S3: 주문 로그" },
    tag("i-s3", [5.2, 1.1, 0.2], ["S3 · 주문 로그"]),
    ...svc("i-glue", 8.4, 0.6, 2.2, 2.0, 0.9, "Glue Job · S3 + JDBC 조인", { kind: "compute", info: "Glue Job: S3와 JDBC(RDS)를 함께 읽어 조인한 결과를 씀" }),
    link("j1", [2.7, 4.0, 1.2], [9.5, 1.6, 1.0], { flow: true, lift: 0.6 }),
    link("j2", [5.2, 1.1, 0.2], [9.5, 1.6, 1.0], { flow: true, lift: 0.6 }),
    ...svc("ddb", 0.4, 8.6, 1.8, 1.4, 0.9, "DynamoDB", { info: "DynamoDB: Athena가 Lambda 커넥터로 함께 조회" }),
    ...svc("conn-l", 4.2, 7.8, 1.2, 1.2, 0.7, "Lambda 커넥터", { info: "Lambda 커넥터: Athena 연합 쿼리가 RDS · DynamoDB 같은 원천을 읽는 다리" }),
    ...svc("i-ath", 6.8, 8.4, 1.6, 1.6, 1.0, "Athena 연합 쿼리", { mat: "m-subject", tone: "accent", info: "Athena 연합 쿼리: S3 밖의 원천도 SQL 하나로 함께 조회" }),
    link("a0", [1.8, 5.1, 1.0], [4.8, 8.4, 0.8], { flow: true, lift: 0.5 }),
    link("a1", [1.3, 9.3, 0.9], [4.8, 8.4, 0.8], { flow: true, lift: 0.5 }),
    link("a2", [4.8, 8.4, 0.8], [7.6, 9.2, 1.1], { flow: true, lift: 0.5 }),
    // 회색 점선 = 그 자리에서 조회(연합 쿼리), 남색 실선 = 계속 복제(zero-ETL)
    ...svc("i-rs", 10.4, 5.0, 1.8, 1.8, 1.8, "Redshift: 연합 쿼리 · zero-ETL", { info: "Redshift: 연합 쿼리(회색 점선)로 RDS · Aurora를 그 자리에서 직접 조회하거나, zero-ETL(남색 실선)로 파이프라인 없이 자동 복제된 테이블을 씀" }),
    link("fq", [2.7, 4.6, 1.2], [10.8, 5.6, 1.9], { kind: "ask", lift: 0.8, info: "Redshift 연합 쿼리: RDS · Aurora PostgreSQL · MySQL을 Redshift에서 직접 조회" }),
    link("ze", [2.7, 4.6, 1.2], [10.8, 5.6, 1.9], { flow: true, lift: 2.0, info: "zero-ETL: Aurora · RDS · DynamoDB → Redshift로 파이프라인 없이 자동 복제" }),
  ];

  // ── 포맷: 행 단위 CSV → 열 단위 Parquet ─────────────────────────────────
  const COLS = 6, READ = [1, 4];
  const formats = () => [
    ...ground,
    ...Array.from({ length: 6 }, (_, i) => ({ t: "slab", id: "row" + i, x: 0.8, y: 3.4, w: 3.0, d: 2.4, h: 0.16, z: i * 0.28, mat: "m-doc", info: "CSV: 한 줄(행)에 모든 열이 붙어 있음" })),
    tag("row5", [2.3, 4.6, 1.8], ["CSV · 행 단위"]),
    ...svc("conv", 6.0, 3.6, 1.8, 2.0, 0.9, "Glue Job · Athena CTAS", { kind: "compute", mat: "m-subject", tone: "accent", info: "포맷 변환: Glue Job, Athena CTAS, Firehose 포맷 변환, EMR. Crawler는 형식을 바꾸지 않음" }),
    link("c-in", [2.3, 4.6, 1.7], [6.9, 4.6, 1.3], { flow: true, lift: 0.6 }),
    link("c-out", [6.9, 4.6, 1.3], [10.4, 4.6, 1.2], { flow: true, lift: 0.6 }),
    ...Array.from({ length: COLS }, (_, i) => ({ t: "box", id: "col" + i, x: 10.0 + i * 0.75, y: 3.4, w: 0.55, d: 2.4, h: 1.7, mat: READ.includes(i) ? "m-subject" : "m-lot",
      info: READ.includes(i) ? "읽는 열: 쿼리에 필요한 열만 읽음" : "읽지 않는 열: 건너뜀" })),
    tag("col2", [12.0, 4.6, 1.8], ["Parquet · 열 단위 · 압축"]),
    person("ana", 12.6, 8.8, ["분석가 · Athena"], { mat: "p-a", info: "분석가: SELECT에 쓴 열 두 개만 읽으므로 스캔량과 비용이 줄어듦" }),
    link("rd0", [12.6, 8.8, 1.5], [10.4 + READ[0] * 0.75, 4.6, 1.8], { kind: "ask", lift: 0.6, label: "필요한 열 둘만 읽음" }),
    link("rd1", [12.6, 8.8, 1.5], [10.4 + READ[1] * 0.75, 4.6, 1.8], { kind: "ask", lift: 0.6 }),
  ];

  // ── 흔한 변환 실패 넷 ──────────────────────────────────────────────
  const LANE = [3.0, 5.4, 7.8];
  const fails = () => [
    ...ground,
    { t: "slab", id: "s-raw", x: 0.4, y: 0.6, w: 2.6, d: 7.4, h: 0.14, mat: "m-lot", info: "S3 Raw: 수 KB짜리 파일이 수만 개" },
    ...Array.from({ length: 12 }, (_, i) => ({ t: "doc", id: "sf" + i, x: 0.7 + (i % 3) * 0.75, y: 1.0 + Math.floor(i / 3) * 1.8, w: 0.5, d: 0.5, h: 0.2, z: 0.14, bg: true })),
    tag("s-raw", [1.7, 4.3, 0.4], ["작은 파일 수만 개"], { tone: "warn", info: "작은 파일: 읽기 오버헤드 → groupFiles · groupSize로 묶어 읽거나 쓰는 단계에서 합침" }),
    ...svc("cw", 0.6, 8.8, 1.8, 1.4, 0.8, "로그 · 지표 · Spark UI", { info: "원인 보는 곳 · Glue: CloudWatch 로그, 작업 지표, Spark UI. EMR: S3 단계별 로그, Spark History Server. Lambda: CloudWatch Logs" }),
    ...svc("s-drv", 4.2, 0.6, 1.4, 1.4, 1.4, "드라이버 OOM · collect()", { mat: "m-lc", tone: "warn", info: "OOM(메모리 부족): 워커 타입을 키우거나(G.2X 이상), 드라이버로 데이터를 모으는 collect()를 피함" }),
    ...LANE.map((y, i) => flat("ln" + i, 4.0, y, 6.4, 1.2, i === 1 ? "hot" : "stream", i === 1 ? "한 태스크에 몰림: 특정 키(예: 서울)에 데이터가 몰려 이 태스크만 오래 걸림" : "다른 태스크: 금방 끝나고 기다림")),
    tag("ln1", [8.8, 6.0, 0.1], ["스큐 · 한 태스크만 오래"], { tone: "warn", info: "데이터 스큐 → 솔팅(몰린 키에 접미사를 붙여 나눈 뒤 다시 합침), 재파티셔닝" }),
    ...LANE.map((y, i) => link("si" + i, [1.7, 4.3, 0.3], [4.4, y + 0.6, 0.1], { flow: true, lift: 0.6 })),
    { t: "gate", id: "perm", from: [11.4, 2.8], to: [11.4, 9.4], warn: true, info: "권한 오류: Glue 역할에 S3 쓰기 권한이나 KMS 키 권한이 빠짐" },
    tag("perm", [11.4, 6.1, 1.3], ["권한 · S3 · KMS 누락"], { tone: "warn" }),
    { t: "slab", id: "s-out", x: 12.0, y: 2.8, w: 3.0, d: 6.6, h: 0.14, mat: "m-lot", info: "S3 출력: 권한이 없으면 쓰지 못함" },
    tag("s-out", [13.5, 6.1, 0.2], ["S3 출력"]),
  ];

  // ── API로 내주기 · LLM 배치 추론 ─────────────────────────────────────
  const apiLlm = () => [
    ...ground,
    ...svc("app", 0.6, 1.0, 1.6, 1.4, 0.9, "앱 · 대시보드", { kind: "device", info: "앱: REST API로 데이터를 받아 감" }),
    ...svc("apigw", 3.8, 1.0, 1.6, 1.4, 1.1, "API Gateway · 스로틀링", { info: "API Gateway: REST API 입구. 스로틀링 · 사용량 계획으로 호출량을 제한" }),
    ...svc("a-lam", 7.2, 1.0, 1.4, 1.4, 0.9, "Lambda", { info: "Lambda: 요청을 받아 Redshift Data API로 SQL 실행" }),
    ...svc("a-rs", 11.2, 0.8, 1.8, 1.8, 1.8, "Redshift", { info: "Redshift: Data API로 받은 SQL을 실행. 결과는 24시간 보관" }),
    link("r1", [1.4, 1.7, 1.0], [4.6, 1.7, 1.2], { kind: "ask", lift: 0.5 }),
    link("r2", [4.6, 1.7, 1.2], [7.9, 1.7, 1.0], { kind: "ask", lift: 0.5 }),
    link("r3", [7.9, 1.7, 1.0], [12.1, 1.7, 1.9], { kind: "ask", lift: 0.6, label: "Data API · 연결 관리 없음" }),
    flat("llm-zone", 0.3, 5.6, 14.8, 4.7, "region", "LLM으로 비정형 텍스트 처리: 분류 · 개체 추출 · 요약 · 감성 분석"),
    { t: "slab", id: "rev", x: 0.6, y: 6.2, w: 3.0, d: 3.6, h: 0.14, mat: "m-lot", info: "S3: 고객 리뷰 텍스트(JSONL 입력 파일)" },
    ...Array.from({ length: 6 }, (_, i) => ({ t: "doc", id: "rv" + i, x: 0.9 + (i % 2) * 1.3, y: 6.5 + Math.floor(i / 2) * 1.1, w: 1.0, d: 0.8, h: 0.3, z: 0.14, bg: true })),
    tag("rev", [2.1, 8.0, 0.5], ["S3 · 리뷰 JSONL"]),
    ...svc("bed", 6.4, 6.8, 2.4, 2.2, 1.3, "Bedrock 배치 추론", { kind: "compute", mat: "m-subject", tone: "accent", info: "Bedrock 배치 추론: S3의 JSONL 입력을 비동기로 대량 처리해 결과를 S3에 씀. 지원 모델은 온디맨드 가격의 50%" }),
    link("b-in", [2.1, 8.0, 0.4], [7.6, 7.9, 1.4], { flow: true, lift: 0.6 }),
    { t: "slab", id: "res", x: 11.4, y: 6.2, w: 3.2, d: 3.6, h: 0.14, mat: "m-subject", info: "S3: 결과를 JSON 같은 구조화 형식으로 받음" },
    tag("res", [13.0, 8.0, 0.2], ["S3 · 결과 JSON"]),
    link("b-out", [7.6, 7.9, 1.4], [12.4, 8.0, 0.2], { flow: true, lift: 0.6 }),
  ];

  // ── 디테일 ①: 파티션 걸러 읽기 · 작은 파일 묶기 · 출력 파일 수 ─────────────
  const TILE = [[3.4, 4.6], [5.4, 4.6], [7.4, 4.6], [3.4, 6.6], [5.4, 6.6], [7.4, 6.6], [3.4, 8.6], [5.4, 8.6], [7.4, 8.6]];
  const partitions = () => [
    ...ground,
    ...svc("cat", 0.6, 0.6, 2.4, 1.8, 0.6, "Data Catalog · 파티션 수십만 개", { mat: "m-doc", info: "Glue Data Catalog: 테이블의 파티션 목록. 수십만 개면 목록을 받아 오는 것만으로 오래 걸림" }),
    { t: "gate", id: "pidx", from: [4.4, 0.4], to: [4.4, 2.6], info: "파티션 인덱스 + catalogPartitionPredicate: 카탈로그 서버 쪽에서 파티션을 거름. 목록 자체가 줄어듦" },
    tag("pidx", [4.4, 1.5, 1.3], ["파티션 인덱스 · 서버에서 거름"], { tone: "accent" }),
    ...svc("p-glue", 7.0, 0.8, 2.2, 2.0, 0.9, "Glue Job", { factory: true, info: "Glue Job: 오늘 파티션만 받아 읽음" }),
    link("plist", [1.8, 1.5, 0.7], [8.1, 1.8, 1.3], { kind: "ask", lift: 0.6, label: "catalogPartitionPredicate" }),
    { t: "slab", id: "p-s3", x: 3.0, y: 4.2, w: 6.2, d: 6.2, h: 0.1, mat: "m-lot", info: "S3: 날짜별 파티션 경로" },
    ...TILE.map(([x, y], i) => ({ t: "slab", id: "pt" + i, x, y, w: 1.8, d: 1.8, h: 0.12, z: 0.1, mat: i === 8 ? "m-subject" : "m-far", info: i === 8 ? "오늘 파티션: 이것만 읽음" : "다른 날짜 파티션: 읽지 않음" })),
    ...Array.from({ length: 4 }, (_, i) => ({ t: "doc", id: "sm" + i, x: 7.6 + (i % 2) * 0.8, y: 8.8 + Math.floor(i / 2) * 0.8, w: 0.5, d: 0.5, h: 0.2, z: 0.22, bg: true })),
    tag("pt8", [8.3, 9.5, 0.5], ["오늘만 · groupFiles로 묶어 읽음"], { tone: "accent" }),
    link("pread", [8.3, 9.5, 0.4], [8.1, 1.8, 1.3], { flow: true, lift: 1.2 }),
    { t: "slab", id: "p-out", x: 11.2, y: 3.4, w: 3.8, d: 6.4, h: 0.14, mat: "m-subject", info: "출력: 쓰기 전 coalesce(줄이기만, 셔플 적음) · repartition(늘리거나 고르게, 셔플 발생)으로 파일 수를 조절. partitionKeys로 날짜별 경로" },
    ...[[11.8, 4.2], [11.8, 6.2], [11.8, 8.2]].map(([x, y], i) => ({ t: "doc", id: "big" + i, x, y, w: 2.6, d: 1.4, h: 0.5, z: 0.14, info: "큰 파일 몇 개: 작은 파일 수천 개보다 읽기 빠름" })),
    tag("big1", [13.1, 6.9, 0.7], ["coalesce · 큰 파일 몇 개"], { tone: "good" }),
    link("pw", [8.1, 1.8, 1.3], [13.1, 4.9, 0.7], { flow: true, lift: 0.8, label: "partitionKeys · 날짜별 경로" }),
  ];

  // ── 디테일 ②: 인스턴스 플릿 · 부트스트랩 · 자동 종료 ───────────────────────
  const POOL = [{ y: 0.8, cls: "hot", name: "타입 A · 스팟 부족", tone: "warn" }, { y: 4.0, cls: "cool", name: "타입 B · 확보", tone: "good" }, { y: 7.2, cls: "cool", name: "타입 C · 확보", tone: "good" }];
  const fleet = () => [
    ...ground,
    flat("fl-cl", 0.4, 0.4, 7.6, 9.8, "fence", "EMR 클러스터: 관리형 스케일링으로 노드 수 자동 조정, 자동 종료로 유휴 시간이 지나면 종료"),
    tag("fl-cl", [1.0, 9.6, 0.05], ["관리형 스케일링 · 자동 종료"], { info: "관리형 스케일링: 부하에 따라 노드 수 자동 조정. 자동 종료: 유휴 시간이 지나면 클러스터 종료" }),
    ...svc("fl-pri", 1.0, 1.0, 1.6, 1.6, 1.6, "Primary · Core 온디맨드", { kind: "compute", mat: "m-subject", tone: "accent", info: "Primary · Core: 온디맨드" }),
    ...svc("fl-core", 1.0, 3.6, 1.6, 1.6, 1.1, "", { kind: "compute", tag: false, info: "Core 노드: 온디맨드" }),
    ...[[5.0, 1.2, 1.2], [5.0, 4.2, 1.6], [5.0, 7.2, 1.4]].map(([x, y, w], i) => ({ t: "box", id: "ft" + i, x, y, w, d: w, h: 0.8, mat: "m-lb", kind: "compute", info: "Task 노드(스팟): 후보 타입 중 확보되는 것으로 채움" })),
    tag("ft1", [5.8, 5.0, 0.9], ["인스턴스 플릿 · 여러 타입 후보"], { tone: "accent", info: "인스턴스 플릿: 여러 타입과 온디맨드 · 스팟을 섞어 스팟 확보 가능성을 높임. 인스턴스 그룹은 노드 유형마다 타입 하나" }),
    ...POOL.map((p, i) => flat("pool" + i, 10.0, p.y, 4.8, 2.4, p.cls, p.name)),
    ...POOL.map((p, i) => tag("pool" + i, [12.4, p.y + 1.2, 0.1], [p.name], { tone: p.tone })),
    link("got1", [11.0, 5.2, 0.1], [5.8, 5.0, 0.9], { flow: true, lift: 0.8 }),
    link("got2", [11.0, 8.4, 0.1], [5.7, 7.9, 0.9], { flow: true, lift: 0.8 }),
    link("miss", [11.0, 2.0, 0.1], [5.6, 1.8, 0.9], { kind: "claim", lift: 0.8 }),
    { t: "doc", id: "boot", x: 1.2, y: 6.6, w: 1.6, d: 1.2, h: 0.5, info: "부트스트랩 작업: 노드가 시작될 때 라이브러리 설치 같은 스크립트를 실행" },
    tag("boot", [2.0, 7.2, 0.6], ["부트스트랩 · 라이브러리 설치"]),
    link("bt", [2.0, 7.2, 0.5], [5.7, 7.9, 0.9], { kind: "ask", lift: 0.5 }),
  ];

  // ── 패널 ──────────────────────────────────────────────────────────
  const table = (head, rows) => `<div class="scroll"><table><thead><tr>${head.map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
  const kv = (rows) => `<div class="scroll"><table><tbody>${rows.map(([k, v]) => `<tr><th scope="row">${k}</th><td>${v}</td></tr>`).join("")}</tbody></table></div>`;
  const list = (items) => `<ul>${items.map((x) => `<li>${x}</li>`).join("")}</ul>`;

  const P_ENGINE = table(["엔진", "맞는 상황", "안 맞는 상황"], [
    ["Glue Job (Spark)", "서버리스, 운영 부담 최소, 중대형 배치 ETL", "몇 초짜리 가벼운 처리, Spark 세부 튜닝"],
    ["EMR (EC2 · Serverless · EKS)", "기존 Spark · Hive · Presto 코드, 세밀한 튜닝, 초대형 처리", "운영 인력이 적고 단순한 ETL"],
    ["Lambda", "이벤트별 짧은 처리, 15분 이내, 소량", "대용량 파일 변환, 긴 작업"],
    ["Redshift SQL (ELT)", "이미 Redshift에 있는 데이터의 집계 · 조인", "비정형 데이터 정제"],
    ["Athena CTAS · INSERT INTO", "S3 데이터를 SQL로 포맷 변환 · 파티셔닝", "복잡한 다단계 로직"],
    ["ECS · EKS · AWS Batch", "커스텀 컨테이너, 특정 라이브러리 · 런타임 필요", "표준 ETL (Glue가 더 간단)"],
    ["Glue DataBrew", "코드 없는 정제, 분석가", "복잡한 대규모 파이프라인"],
  ]);
  const P_GLUE = table(["기능", "해결하는 문제"], [
    ["Job Bookmark", "증분 처리, 재처리 방지"],
    ["Flex 실행", "급하지 않은 배치 비용 절감 (여유 용량, 시작이 늦을 수 있음)"],
    ["Auto Scaling", "필요한 만큼만 워커 사용"],
    ["Pushdown predicate", "필요한 파티션만 읽기"],
    ["Glue Data Quality", "품질 규칙 검사 (도메인 3)"],
    ["Streaming ETL", "Kinesis · MSK를 Spark로 처리"],
    ["Python shell", "Spark가 필요 없는 작은 작업"],
    ["민감 데이터 탐지", "PII 식별과 마스킹 (도메인 4)"],
  ]) + `<h4>워커 타입</h4>` + kv([["G.1X", "1 DPU = 4 vCPU · 16GB"], ["G.2X", "2 DPU"], ["G.4X · G.8X", "메모리를 많이 쓰는 작업"], ["G.025X", "저용량 스트리밍"]]);
  const P_BM = kv([
    ["원천 읽기", "transformation_ctx 지정 (북마크가 원천을 식별)"],
    ["스크립트 끝", "job.commit() 호출 (이때 북마크가 저장됨)"],
    ["옵션", "enable · disable · pause"],
    ["처음부터 다시", "북마크 reset"],
    ["JDBC 원천", "계속 증가하는 북마크 키 (예: id, updated_at)"],
  ]) + "<p>둘(transformation_ctx · job.commit) 중 하나라도 없으면 북마크가 저장되지 않아 매번 전체를 다시 읽음</p>";
  const P_EMR = table(["노드", "하는 일", "구매"], [
    ["Primary", "클러스터 관리", "온디맨드 (스팟이면 클러스터 중단 위험)"],
    ["Core", "계산 + HDFS 저장", "온디맨드 (빠지면 데이터 손실 위험)"],
    ["Task", "계산만, 저장소 없음", "스팟 (빠져도 괜찮음)"],
  ]) + "<p>임시 클러스터: 작업 때만 띄우고 끝나면 종료. 데이터는 S3(EMRFS)에 둠</p>";
  const P_DEPLOY = table(["고를 것", "이럴 때"], [
    ["EMR on EC2", "가장 세밀한 제어. 임시 클러스터 + S3(EMRFS)로 비용 절감"],
    ["EMR Serverless", "EMR 호환 + 클러스터 관리 없음. 작업이 도는 동안만 과금. 기존 Spark 코드를 가끔 돌릴 때"],
    ["EMR on EKS", "이미 EKS를 운영 중이면 같은 클러스터에서 Spark 실행"],
    ["ECS · EKS 작업", "CPU · 메모리를 요청량에 맞게 (과다 할당은 비용, 과소는 OOM)"],
    ["Fargate (Spot)", "서버 관리 없이 컨테이너 실행. Spot으로 중단 가능한 배치 비용 절감"],
    ["AWS Batch", "대량 배치 작업 대기열과 컴퓨팅 자동 관리"],
  ]) + "<p>컨테이너 이미지는 ECR에 저장. ‘운영 부담 최소 + Spark’면 EMR on EC2보다 Glue나 EMR Serverless</p>";
  const P_INT = table(["방법", "하는 일"], [
    ["JDBC · ODBC", "JDBC는 Java 계열(Glue · EMR Spark), ODBC는 BI 도구 · Windows 앱. Redshift · Athena 모두 둘 다 제공"],
    ["Glue 연결(Connection)", "JDBC 주소 · 자격 증명 · VPC · 서브넷 · 보안 그룹"],
    ["Glue Job (S3 + JDBC)", "두 원천을 읽어 조인"],
    ["Athena 연합 쿼리", "Lambda 커넥터로 RDS · DynamoDB 등을 SQL로 함께 조회"],
    ["Redshift 연합 쿼리", "RDS · Aurora PostgreSQL · MySQL을 Redshift에서 직접 조회"],
    ["zero-ETL", "Aurora · RDS · DynamoDB → Redshift로 파이프라인 없이 자동 복제"],
  ]);
  const P_FMT = table(["형식 · 압축", "특징"], [
    ["Parquet · ORC", "열(컬럼) 기반. 필요한 열만 읽음, 압축률 높음 → 분석용"],
    ["Avro", "행 기반, 스키마 진화에 강함 → 스트리밍 직렬화"],
    ["CSV · JSON", "행 기반 텍스트 → 변환 전 원본"],
    ["Snappy", "빠름"],
    ["GZIP", "압축률 높음. 단일 파일은 분할 처리 불가"],
    ["ZSTD", "Snappy · GZIP과 함께 고를 수 있는 압축"],
  ]) + "<p>변환 도구: Glue Job, Athena CTAS, Firehose 포맷 변환, EMR. Athena CTAS · INSERT INTO는 쿼리당 파티션 최대 100개라, 더 많으면 여러 번 나눠 INSERT</p>";
  const P_FAIL = table(["증상", "원인", "해법"], [
    ["메모리 부족으로 실패", "OOM, 드라이버로 collect()", "워커 타입 키우기(G.2X 이상), collect() 피하기"],
    ["한 태스크만 오래 걸림", "데이터 스큐(키 편중)", "솔팅, 재파티셔닝"],
    ["타입이 섞인 컬럼에서 실패", "스키마 불일치", "DynamicFrame ResolveChoice, 스키마 레지스트리"],
    ["파일이 수만 개라 느림", "작은 파일 읽기 오버헤드", "groupFiles · groupSize, 파일 합치기"],
    ["권한 오류", "Glue 역할의 S3 · KMS 권한 누락", "역할에 권한 추가"],
  ]) + `<h4>처리 비용 줄이기</h4>${list(["스팟: EMR Task 노드, Batch, Fargate Spot", "Glue Flex, Auto Scaling, 적정 워커 수", "Graviton 인스턴스", "Parquet + 파티셔닝으로 읽는 양 줄이기", "임시 클러스터: 작업이 끝나면 종료"])}`;
  const P_API = table(["조건", "고르는 것"], [
    ["DB · 쿼리 결과를 REST API로", "API Gateway + Lambda"],
    ["Lambda에서 Redshift SQL, 드라이버 · 연결 관리 없이", "Redshift Data API (HTTP로 SQL 실행)"],
    ["API 호출량 제한", "API Gateway 스로틀링 · 사용량 계획"],
    ["Volume(양)이 큼", "분산 처리: EMR, Glue, Redshift"],
    ["Velocity(속도)가 빠름", "스트리밍: Kinesis, MSK, Flink"],
    ["Variety: 반정형(JSON · 로그)", "Glue · Athena"],
    ["Variety: 비정형(이미지 · 문서)", "S3 + AI 서비스"],
    ["대량 텍스트 LLM 처리, 실시간 불필요", "Bedrock 배치 추론 (S3 JSONL 입력 → S3 결과)"],
  ]) + "<p>LLM 결과는 JSON 같은 구조화 형식으로 받도록 지시. 호출 한도(스로틀링)는 재시도와 동시성 제한으로 다룸</p>";
  const P_D1 = `<h4>숫자</h4>${kv([["Glue 타임아웃 기본값", "2,880분(4.0 이하) · 480분(5.0 이상), 최대 7일"], ["Athena CTAS · INSERT INTO", "쿼리당 파티션 최대 100개"]])}<h4>파티션 읽기</h4>${list([
    "push_down_predicate: 카탈로그에서 파티션 목록을 받은 뒤 조건에 맞는 것만 읽음",
    "catalogPartitionPredicate: 카탈로그 서버 쪽에서 거름. 파티션이 수십만 개일 때 더 빠름. 파티션 인덱스를 만들면 효과가 커짐",
    "groupFiles · groupSize: 작은 파일을 묶어 한 태스크가 읽게 함",
    "JDBC 큰 테이블: hashfield · hashpartitions로 나눠 병렬로 읽음",
  ])}<h4>쓰기 결과 다듬기</h4>${list([
    "repartition: 늘리거나 고르게 (셔플 발생)",
    "coalesce: 줄이기만 (셔플 적음)",
    "partitionKeys: S3 경로를 날짜별로 나눠 씀",
    "출력 파일이 수천 개로 쪼개지면 쓰기 전 coalesce · repartition",
  ])}<h4>Job Bookmark</h4>${list(["transformation_ctx + job.commit(). ‘켰는데도 매번 전체를 읽음’은 둘 중 하나가 빠진 것", "처음부터 다시 처리하려면 reset"])}`;
  const P_D2 = `<h4>EMR</h4>${list([
    "인스턴스 그룹: 노드 유형마다 인스턴스 타입 하나",
    "인스턴스 플릿: 여러 타입과 온디맨드 · 스팟을 섞어 스팟 확보 가능성을 높임",
    "관리형 스케일링: 부하에 따라 노드 수 자동 조정",
    "자동 종료: 유휴 시간이 지나면 클러스터 종료",
    "부트스트랩 작업: 노드 시작 시 라이브러리 설치 같은 스크립트 실행",
    "S3는 2020년부터 강한 일관성 → EMRFS 일관된 보기(consistent view)는 더 이상 필요 없음",
    "EMR Serverless: 사전 초기화된 용량으로 시작 지연을 줄임",
  ])}<h4>Glue 운영 옵션</h4>${list([
    "최대 동시 실행 수: 같은 작업이 겹치지 않게 1로 두는 경우가 많음",
    "최대 재시도: 일시 오류 자동 재실행",
    "타임아웃: 최대 7일. 스트리밍 작업은 유지보수 창에 재시작될 수 있음",
    "대화형 세션: 노트북에서 개발 · 테스트한 뒤 작업으로 저장",
    "작업 관측성 지표(job observability): 스큐 · 메모리 문제를 찾음",
  ])}`;
  const P_RECAP = table(["문제에 이런 말이 나오면", "정답", "헷갈리는 오답"], [
    ["새 파일만 처리, 중복 없이 증분", "Glue Job Bookmark (transformation_ctx + job.commit)", "Crawler: 스키마만 갱신"],
    ["Bookmark를 켰는데도 매번 전체를 읽음", "transformation_ctx · job.commit() 누락", "Glue 버전 · 워커 타입 탓"],
    ["급하지 않은 배치, 비용 절감", "Glue Flex 실행", "워커 업그레이드: 비용 증가"],
    ["수십만 개 작은 파일 때문에 느림", "groupFiles · groupSize, 쓰는 쪽에서 파일 합치기", "워커만 늘리기"],
    ["출력 파일이 수천 개로 쪼개짐", "쓰기 전 coalesce · repartition", "워커만 늘리기"],
    ["JDBC 큰 테이블 읽기가 태스크 하나", "hashfield · hashpartitions 병렬 읽기", "워커 타입만 올리기"],
    ["파티션이 아주 많은 카탈로그 테이블, 작업 시작이 느림", "파티션 인덱스 + catalogPartitionPredicate", "push_down_predicate만"],
    ["15분 안에 끝나는 이벤트별 가벼운 처리", "Lambda", "Glue: 시작 시간과 최소 과금"],
    ["15분 넘는 처리, 서버 관리 없이", "Glue, AWS Batch, ECS Fargate", "Lambda 타임아웃 연장(불가)"],
    ["기존 Spark · Hive 코드, 세밀한 튜닝", "EMR (가끔 실행이면 EMR Serverless)", "Glue로 재작성: 코드 변경"],
    ["EMR 비용 절감, 끊겨도 재실행 가능", "임시 클러스터 + 스팟 Task 노드, 인스턴스 플릿", "Core · Primary 노드 스팟"],
    ["별도 클러스터 없이 CSV 테이블을 Parquet로", "Athena CTAS", "Crawler: 형식을 바꾸지 않음"],
    ["분석가가 코드 없이 정제 · 프로파일링", "Glue DataBrew", "Glue ETL 스크립트"],
    ["LLM으로 대량 텍스트 일괄 처리, 실시간 불필요", "Bedrock 배치 추론", "건별 동기 InvokeModel"],
  ]);

  // ── 시험 문제(보기마다 그림이 바뀜) ────────────────────────────────────
  const EXAM = [
    { k: "lam", v: "① Lambda에 바이너리를 넣고 타임아웃을 1시간으로 늘린다", ok: false, go: 1, why: "Lambda 실행 시간은 최대 15분이라 더 늘릴 수 없음. 20~40분짜리 파일은 15분에서 끊김", say: ["Lambda 최대 15분 · 못 늘림"] },
    { k: "shell", v: "② Glue Python shell 작업에서 바이너리를 호출한다", ok: false, go: 2, why: "Python shell은 Spark가 필요 없는 작은 작업용임. 특정 라이브러리 · 런타임이 필요한 대량 배치는 컨테이너(ECS · EKS · AWS Batch)가 맞음", say: ["Python shell = 작은 작업용"] },
    { k: "batch", v: "③ 바이너리를 컨테이너 이미지로 ECR에 올리고 AWS Batch(Fargate Spot)로 돌린다", ok: true, why: "정답. 특정 런타임이 필요하면 컨테이너, 대량 배치 대기열과 컴퓨팅은 AWS Batch가 자동 관리함. Fargate라 서버 관리가 없고, 끊겨도 되는 작업이라 Spot으로 비용을 줄임" },
    { k: "emr", v: "④ EMR on EC2 클러스터를 상시 띄우고 부트스트랩 작업으로 바이너리를 설치한다", ok: false, go: 5, why: "돌아는 가지만 클러스터 운영과 유휴 비용이 남아 ‘서버 관리 없이’에 어긋남. EMR은 기존 Spark · Hive 코드나 세밀한 튜닝이 필요할 때임", say: ["상시 클러스터 · 운영 부담"] },
  ];
  const LN = 5.6; // 시험 그림의 길 가운데 y
  const examScene = (opt) => {
    const k = opt ? opt.k : null;
    const eng = {
      lam: svc("x-eng", 4.8, 1.4, 1.8, 1.6, 0.9, "Lambda", { info: "Lambda: 실행 시간 최대 15분" }),
      shell: svc("x-eng", 4.8, 1.4, 1.8, 1.6, 0.8, "Glue Python shell", { info: "Glue Python shell: Spark가 필요 없는 작은 작업용" }),
      batch: svc("x-eng", 4.4, 1.0, 2.4, 2.2, 1.2, "AWS Batch · Fargate Spot", { mat: "m-subject", tone: "good", info: "AWS Batch: 대량 배치 작업 대기열과 컴퓨팅을 자동 관리. Fargate Spot이라 서버 관리 없이 싸게" }),
      emr: svc("x-eng", 4.2, 0.8, 2.8, 2.4, 1.2, "EMR on EC2 · 상시", { factory: true, info: "EMR on EC2: 클러스터를 직접 운영. 상시면 쉬는 시간에도 과금" }),
    }[k] || svc("x-eng", 4.8, 1.4, 1.8, 1.6, 0.9, "어떤 엔진?", { mat: "m-case", info: "조건: 특정 C++ 바이너리, 20~40분, 서버 관리 없이, 끊기면 다시 돌림" });
    const gates = k === "batch" ? [{ at: [6.4, LN], label: "15분 넘어도 계속" }, { at: [9.8, LN], label: "40분 · 끝 · S3에 씀" }]
      : k === "emr" ? [{ at: [6.4, LN], label: "15분 넘어도 계속" }, { at: [9.8, LN], label: "끝 · 클러스터는 계속 켜짐" }]
      : [{ at: [6.4, LN], label: "15분 지남" }, { at: [9.8, LN], label: "40분 · 끝" }];
    const base = { lam: "15분에 강제 종료", shell: "대량 배치에는 안 맞음" }[k] || "파일 하나 · 20~40분";
    const stop = { lam: "before", shell: "still" }[k] || "end";
    const good = opt && opt.ok;
    return [
      ...ground,
      { t: "slab", id: "x-raw", x: 0.4, y: 2.6, w: 2.4, d: 6.0, h: 0.14, mat: "m-lot", info: "S3 Raw: 변환할 파일 수천 개" },
      ...[3.2, 4.6, 6.0].map((y, i) => ({ t: "doc", id: "xf" + i, x: 0.9, y, w: 1.4, d: 1.0, h: 0.4, z: 0.14, bg: true })),
      tag("x-raw", [1.6, 8.3, 0.2], ["S3 · 파일 수천 개"]),
      flat("x-lane", 3.0, LN - 0.6, 9.4, 1.2, "road", "파일 하나가 변환되는 시간: 20~40분"),
      { t: "gate", id: "x-15", from: [6.4, LN - 0.6], to: [6.4, LN + 0.6], warn: k === "lam", info: "15분 지점: Lambda 실행 시간의 상한" },
      { t: "gate", id: "x-40", from: [9.8, LN - 0.6], to: [9.8, LN + 0.6], info: "40분 지점: 가장 긴 파일이 끝나는 시각" },
      ...eng,
      link("x-run", [5.7, 2.2, 1.2], [3.6, LN, 0.1], { kind: "ask", lift: 0.6 }),
      ...(k === "batch" ? [{ t: "doc", id: "x-ecr", x: 1.0, y: 0.4, w: 1.6, d: 1.2, h: 0.5, info: "ECR: 바이너리를 담은 컨테이너 이미지" }, tag("x-ecr", [1.8, 1.0, 0.6], ["ECR · 이미지"]), link("x-pull", [1.8, 1.0, 0.5], [5.0, 1.6, 1.2], { kind: "ask", lift: 0.5 })] : []),
      { t: "slab", id: "x-out", x: 12.6, y: 2.6, w: 2.4, d: 6.0, h: 0.14, mat: good ? "m-subject" : "m-lot", info: "S3: 변환 결과" },
      tag("x-out", [13.8, 8.3, 0.2], ["S3 · 결과"]),
      { t: "runner", kind: "packet", route: [[3.0, LN], [12.6, LN]], base, gates, tone: good ? "good" : k === "lam" || k === "shell" ? "warn" : undefined, stop },
      opt ? tag("ans", [11.0, 1.2, 2.2], good ? ["컨테이너 + Batch · 서버 관리 없음"] : opt.say, { tone: good ? "good" : "warn" })
          : tag("ans", [11.0, 1.2, 2.2], ["15분 넘게 · 서버 없이?"], { tone: "accent" }),
    ];
  };

  Course.lesson({
    id: "d1-2", unit: "d1", order: 2, minutes: 28,
    title: "1.2 데이터 변환과 처리",
    summary: "작업의 크기·실행 시간·기존 코드로 Glue·EMR·Lambda·Athena·컨테이너를 고르고, Job Bookmark·스팟 노드·포맷 변환·장애 해결·LLM 배치 추론까지 변환의 정답 조건을 쌓음",
    legend: ["남색 점 = 데이터 흐름", "회색 점선 = 실행 지시", "빨간 선 = 실패·위험", "톱니바퀴 = 계산 엔진", "서비스·관문을 누르면 설명이 나옴"],
    foot: "근거: AWS DEA-C01 시험 가이드 Task 1.2, 학습서 1장. 수치는 2026-12 기준",
    steps: [
      { short: "문제", chapter: "problem", title: "원본은 쌓였는데, 무엇으로 바꾸나",
        body: ["쇼핑몰 S3 레이크의 Raw 영역에 원본이 쌓임. 분석하기 좋은 모양으로 바꿔야 함",
               ["주문 CSV: 매일 밤 수백 GB, 정제 · 조인해 Parquet로. 새 파일만 처리해야 함", "기존 Spark 배치(JAR): EMR 클러스터를 24시간 켜 둔 채 하루 몇 번만 돌림", "파일이 올라올 때마다 몇 초짜리 형식 검사", "분석가: SQL만 씀. CSV 테이블을 Parquet로 바꾸고 싶음"],
               "작업마다 맞는 변환 엔진과 설정이 다름",
               "시험은 ‘작업 크기 · 실행 시간 · 기존 코드 · 운영 부담’ 넷으로 엔진을 가름"],
        callout: { kind: "insight", text: "먼저 물을 것은 넷임. 15분 안에 끝나나(Lambda), 서버 없이 Spark면 되나(Glue), 기존 Spark 코드를 그대로 써야 하나(EMR), SQL로 충분한가(Athena · Redshift)" },
        changes: ["+ 데이터 지도: S3 레이크 · 변환 칸", "+ 길 위 관문 셋: 수집 · 저장 · 변환"],
        scene: [...W.map({ focus: ["lake", "etl"], flows: ["db-ingest", "app-ingest", "ingest-lake", "lake-etl", "etl-lake"] }), ...W.pipeGates(3), W.pipeRunner({ upto: 3, base: "CSV · JSON 원본" }),
          tag("q", [11.4, 2.2, 2.4], ["어떤 엔진으로?"], { tone: "accent" })] },

      { short: "엔진 고르기", chapter: "concept", title: "작업 크기와 시간으로 엔진을 고름",
        body: ["같은 ‘변환’도 작업 모양에 따라 엔진이 다름",
               ["파일 하나 · 몇 초 → Lambda: 이벤트별 짧은 처리, 최대 15분", "매일 밤 수백 GB → Glue Job: 서버리스 Spark, 운영 부담 최소", "기존 Spark JAR → EMR: 기존 Spark · Hive · Presto 코드, 세밀한 튜닝", "SQL로 형식 변환 → Athena CTAS: S3 데이터를 SQL로 Parquet · 파티션"],
               "그 밖의 엔진",
               ["이미 Redshift에 있는 데이터의 집계 · 조인 → Redshift SQL(ELT)", "특정 라이브러리 · 런타임이 필요 → ECS · EKS · AWS Batch", "코드 없이 정제하는 분석가 → Glue DataBrew"],
               "Glue Job은 최소 과금 시간이 있어 몇 초짜리 처리는 Lambda가 쌈. 반대로 15분을 넘으면 Lambda는 답이 아님"],
        callout: { kind: "warn", text: "Lambda 타임아웃은 15분보다 길게 못 늘림. ‘15분 넘는 처리, 서버 관리 없이’면 Glue · AWS Batch · ECS Fargate" },
        changes: ["+ 작업 넷 → 엔진 넷", "+ 결과: S3 정제 영역(Parquet)"],
        panel: { title: "변환 엔진 고르기", html: P_ENGINE },
        ox: { q: "파일이 올라올 때마다 몇 초면 끝나는 검사는 Glue Job이 Lambda보다 싸다", a: false, why: "Glue Job은 시작 시간과 최소 과금 시간이 있어 몇 초짜리 처리는 Lambda가 쌈. 이벤트별 짧은 처리는 Lambda" },
        scene: overview() },

      { short: "Glue Job", chapter: "concept", title: "Glue Job: 서버리스 Spark, DPU × 시간으로 과금",
        body: ["Glue Job은 서버 없이 Spark를 돌림. 드라이버가 일을 나누고 워커들이 나눠 처리함",
               "과금은 DPU · 시간. 워커 타입으로 크기를 정함",
               ["G.1X = 1 DPU = 4 vCPU · 16GB, G.2X = 2 DPU", "G.4X · G.8X: 메모리를 많이 쓰는 작업, G.025X: 저용량 스트리밍"],
               "비용과 속도를 맞추는 기능",
               ["Auto Scaling: 필요한 만큼만 워커를 씀", "Flex 실행: 여유 용량으로 돌려 더 쌈. 시작이 늦어질 수 있어 급하지 않은 배치에", "Python shell: Spark가 필요 없는 작은 작업", "Streaming ETL: Kinesis · MSK를 Spark로 처리"],
               "DynamicFrame: 스키마가 들쭉날쭉한 데이터를 다루는 Glue 구조. 타입 충돌은 ResolveChoice로 풂"],
        callout: { kind: "tip", text: "‘아침 9시 전에만 끝나면 됨, 로직은 그대로, 비용 절감’이면 Flex. 워커 타입을 올리면 DPU가 늘어 오히려 비쌈" },
        changes: ["+ Glue Job: 드라이버 하나 · 워커 여섯", "+ 쉬는 워커 둘(Auto Scaling)"],
        panel: { title: "Glue 기능 → 해결하는 문제", html: P_GLUE },
        scene: glueJob() },

      { short: "Bookmark", chapter: "technique", title: "Job Bookmark: 이미 처리한 파일은 건너뜀",
        body: ["북마크가 없으면 매번 폴더 전체를 다시 읽음 → 중복 적재와 비용",
               "북마크는 지난 실행에서 어디까지 처리했는지 기록함",
               ["1회차: file-01 · file-02 처리 → 북마크에 위치 기록", "2회차: file-01 · file-02 건너뜀 → 새로 온 file-03만 처리"],
               "동작 조건 둘: 원천을 읽을 때 transformation_ctx 지정, 스크립트 끝에서 job.commit() 호출",
               "문제에 ‘증분 처리’, ‘새 파일만’, ‘중복 없이’가 나오면 Job Bookmark"],
        callout: { kind: "warn", text: "Crawler는 스키마(테이블 정의)만 갱신함. 새 파일만 처리하는 일은 Job Bookmark가 함" },
        changes: ["+ S3 orders/: file-01 · 02(처리함) · 03(새 파일)", "+ 북마크 · 관문 둘: 확인 → 새 파일만"],
        panel: { title: "Bookmark가 동작하는 조건", html: P_BM },
        ox: { q: "Job Bookmark를 켜 두면 스크립트에 job.commit()이 없어도 다음 실행은 새 파일만 읽는다", a: false, why: "북마크는 job.commit() 때 저장됨. transformation_ctx나 job.commit()이 빠지면 켜 둬도 매번 전체를 다시 읽음" },
        scene: bookmark() },

      { short: "EMR 노드", chapter: "concept", title: "EMR 노드 셋: 스팟은 Task 노드에",
        body: ["EMR 클러스터는 노드 세 종류로 이루어짐",
               ["Primary: 클러스터 관리", "Core: 계산 + HDFS 저장. 빠지면 데이터 손실 위험 → 온디맨드", "Task: 계산만, 저장소 없음. 빠져도 괜찮음 → 스팟으로 비용 절감"],
               "EMR on EC2 비용 절감: 작업 때만 띄우는 임시 클러스터 + 데이터는 S3(EMRFS)",
               "‘끊겨도 다시 돌리면 됨’이면 Task 노드를 스팟으로 늘림"],
        callout: { kind: "warn", text: "Core 노드를 스팟으로 쓰면 HDFS 데이터를 잃을 수 있음. Primary를 스팟으로 두면 클러스터가 멈출 위험. 스팟은 Task 노드" },
        changes: ["+ EMR 클러스터: Primary · Core 둘 · Task 셋", "! Task 노드 하나 스팟 회수", "+ S3(EMRFS)"],
        panel: { title: "노드 종류와 구매 방식", html: P_EMR },
        ox: { q: "EMR 비용을 줄이려면 Core 노드를 모두 스팟으로 바꾸는 것이 가장 안전하다", a: false, why: "Core 노드는 HDFS에 데이터를 저장해 스팟 회수 때 데이터를 잃을 수 있음. 스팟은 저장소가 없는 Task 노드에" },
        scene: emr() },

      { short: "EMR·컨테이너", chapter: "concept", title: "EMR 배포 방식 셋과 컨테이너",
        body: ["EMR 배포 방식",
               ["EMR on EC2: 가장 세밀한 제어. 노드 종류 · 크기를 직접 정함", "EMR Serverless: EMR과 같은 런타임, 클러스터 관리 없음. 작업이 도는 동안만 과금", "EMR on EKS: 이미 EKS를 운영 중이면 같은 클러스터에서 Spark 실행"],
               "컨테이너로 돌리는 변환",
               ["ECS · EKS 작업은 CPU · 메모리를 요청량에 맞게 잡음 (과다 할당은 비용, 과소는 OOM)", "Fargate: 서버 관리 없이 컨테이너 실행. Spot으로 중단 가능한 배치 비용 절감", "AWS Batch: 대량 배치 작업 대기열과 컴퓨팅을 자동 관리", "이미지는 ECR에 저장"],
               "‘운영 부담 최소 + Spark’면 EMR on EC2보다 Glue나 EMR Serverless"],
        callout: { kind: "tip", text: "기존 Spark 코드를 하루 몇 번만 돌리는데 클러스터를 24시간 켜 두면 EMR Serverless로 옮김. Glue로 다시 쓰는 보기는 ‘코드 변경 최소’에 어긋남" },
        changes: ["+ EMR on EC2 · Serverless · on EKS", "+ ECR → AWS Batch → Fargate Spot"],
        panel: { title: "EMR 배포 방식 · 컨테이너", html: P_DEPLOY },
        scene: pads() },

      { short: "연결·통합", chapter: "concept", title: "여러 원천을 잇고 합치기",
        body: ["드라이버: JDBC는 Java 계열(Glue · EMR Spark), ODBC는 BI 도구 · Windows 앱이 DB에 붙는 표준 인터페이스. Redshift · Athena 모두 둘 다 제공",
               "VPC 안 DB에 붙으려면 Glue 연결(Connection)에 서브넷과 보안 그룹을 지정함. 연결에는 JDBC 주소와 자격 증명도 담김",
               "여러 원천을 합치는 길",
               ["Glue Job: S3 + JDBC를 읽어 조인", "Athena 연합 쿼리: Lambda 커넥터로 RDS · DynamoDB 등을 SQL로 함께 조회", "Redshift 연합 쿼리: RDS · Aurora PostgreSQL · MySQL을 Redshift에서 직접 조회", "zero-ETL: Aurora · RDS · DynamoDB → Redshift로 파이프라인 없이 자동 복제"]],
        callout: { kind: "insight", text: "그 자리에 둔 채 함께 조회하면 연합 쿼리, Redshift로 계속 복제해 두고 쓰면 zero-ETL, 조인 결과를 새로 만들어 저장하면 Glue Job" },
        changes: ["+ VPC 안 RDS · Glue 연결", "+ Glue Job: S3 + JDBC 조인", "+ DynamoDB → Lambda 커넥터 → Athena", "+ RDS → Redshift: 점선 = 연합 쿼리, 실선 = zero-ETL"],
        panel: { title: "연결과 통합", html: P_INT },
        scene: integrate() },

      { short: "포맷 변환", chapter: "concept", title: "CSV · JSON → Parquet: 필요한 열만 읽게",
        body: ["변환 도구: Glue Job, Athena CTAS, Firehose 포맷 변환, EMR",
               "Parquet · ORC는 열(컬럼) 기반이라 필요한 열만 읽음. 압축률도 높음",
               "Avro는 행 기반이지만 스키마 진화에 강해 스트리밍 직렬화에 쓰임",
               "압축",
               ["Snappy: 빠름", "GZIP: 압축률이 높음. 단일 파일은 나눠 읽기(분할 처리) 불가", "ZSTD"],
               "Athena CTAS는 별도 클러스터 없이 SQL 한 번으로 Parquet 테이블을 만듦. 쿼리 하나로 만드는 파티션은 최대 100개"],
        callout: { kind: "warn", text: "Crawler는 형식을 바꾸지 않고 읽기만 함. CSV → Parquet 변환은 Glue Job · Athena CTAS · Firehose · EMR이 함" },
        changes: ["+ CSV: 행 단위로 쌓인 파일", "+ Parquet: 열 단위로 나뉜 파일", "+ 분석가: 필요한 열 둘만 읽음"],
        panel: { title: "형식과 압축", html: P_FMT },
        ox: { q: "GZIP으로 압축한 큰 CSV 파일 하나는 여러 태스크가 나눠 읽을 수 있다", a: false, why: "GZIP은 압축률이 높지만 단일 파일은 분할 처리가 안 됨. 나눠 읽으려면 Parquet 같은 형식이나 파일을 여럿으로" },
        scene: formats() },

      { short: "비용·장애", chapter: "concept", title: "처리 비용 줄이기와 흔한 변환 실패",
        body: ["처리 비용 줄이기",
               ["스팟: EMR Task 노드, Batch, Fargate Spot", "Glue Flex, Auto Scaling, 적정 워커 수, Graviton 인스턴스", "Parquet + 파티셔닝으로 읽는 양 줄이기, 임시 클러스터는 작업이 끝나면 종료"],
               "흔한 변환 실패와 해법",
               ["OOM(메모리 부족): 워커 타입을 키우거나, 드라이버로 데이터를 모으는 collect()를 피함", "데이터 스큐: 특정 키에 데이터가 몰려 한 작업만 오래 걸림 → 솔팅(몰린 키에 접미사를 붙여 나눈 뒤 다시 합침), 재파티셔닝", "스키마 불일치: 타입이 섞인 컬럼 → ResolveChoice, 스키마 레지스트리", "작은 파일: 읽기 오버헤드 → 파일 합치기", "권한 오류: Glue 역할의 S3 · KMS 권한 누락"],
               "원인은 Glue는 CloudWatch 로그 · 작업 지표 · Spark UI, EMR은 S3 단계별 로그 · Spark History Server, Lambda는 CloudWatch Logs에서 봄"],
        callout: { kind: "tip", text: "작은 파일 수만 개는 Glue · Athena 모두 느리게 함. 워커만 늘리지 말고 groupFiles로 묶어 읽거나 쓰는 단계에서 합침" },
        changes: ["! 입력: 작은 파일 수만 개", "! 드라이버 OOM", "! 태스크 하나에 몰림(스큐)", "! 출력: S3 · KMS 권한"],
        panel: { title: "증상 → 원인 → 해법", html: P_FAIL },
        scene: fails() },

      { short: "API·LLM", chapter: "concept", title: "데이터를 API로 내주고, LLM으로 텍스트를 처리",
        body: ["데이터를 API로 제공",
               ["API Gateway + Lambda: DynamoDB · Athena · Redshift 결과를 REST API로 노출", "Redshift Data API: 드라이버나 연결 관리 없이 HTTP로 SQL 실행. Lambda에서 쓰기 좋음", "API Gateway의 스로틀링 · 사용량 계획으로 호출량을 제한"],
               "3V로 처리 방식을 고름",
               ["Volume(양): 크면 분산 처리 (EMR, Glue, Redshift)", "Velocity(속도): 빠르면 스트리밍 (Kinesis, MSK, Flink)", "Variety(다양성): 반정형(JSON · 로그)은 Glue · Athena, 비정형(이미지 · 문서)은 S3 + AI 서비스"],
               "LLM: 비정형 텍스트의 분류 · 개체 추출 · 요약 · 감성 분석은 Bedrock 모델을 Lambda · Glue에서 호출",
               ["대량 처리는 실시간 호출보다 Bedrock 배치 추론이 쌈", "결과를 JSON 같은 구조화 형식으로 받도록 지시", "호출 한도(스로틀링)는 재시도와 동시성 제한으로 다룸"]],
        callout: { kind: "tip", text: "‘실시간 응답 불필요 + 대량 텍스트 + 비용 최소’면 Bedrock 배치 추론. 건별 동기 InvokeModel은 처리량 한도 · 비용 · 재시도 관리 부담이 큼" },
        changes: ["+ 앱 → API Gateway → Lambda → Redshift", "+ S3 리뷰 → Bedrock 배치 추론 → S3 결과"],
        panel: { title: "API · 3V · LLM", html: P_API },
        scene: apiLlm() },

      { short: "디테일 ①", chapter: "detail", title: "실전 디테일 ① Glue 읽기 · 쓰기",
        body: ["보기 두 개가 모두 그럴듯할 때 답을 가르는 설정임",
               "파티션 읽기",
               ["push_down_predicate: 카탈로그에서 파티션 목록을 모두 받은 뒤 조건에 맞는 것만 읽음", "catalogPartitionPredicate: 카탈로그 서버 쪽에서 거름. 파티션이 수십만 개일 때 더 빠름. 파티션 인덱스를 만들면 효과가 커짐", "groupFiles · groupSize: 작은 파일을 묶어 한 태스크가 읽음"],
               "쓰기 결과 다듬기",
               ["repartition: 파티션 수를 늘리거나 고르게 (셔플 발생)", "coalesce: 줄이기만 (셔플 적음) → 출력 파일 수 조절", "partitionKeys: S3 경로를 날짜별로 나눠 씀"],
               "JDBC 큰 테이블을 읽는 태스크가 하나뿐이면 hashfield · hashpartitions로 나눠 병렬로 읽음"],
        callout: { kind: "warn", text: "‘파티션 수십만 개, 작업 시작 단계가 오래 걸림’이면 push_down_predicate만으로는 부족함. 목록을 다 받아 오는 것이 병목이라 파티션 인덱스 + catalogPartitionPredicate" },
        changes: ["+ 카탈로그: 파티션 수십만 개", "+ 파티션 인덱스 관문", "+ 오늘 파티션만 · 출력은 큰 파일 몇 개"],
        panel: { title: "Glue 읽기 · 쓰기 세부", html: P_D1 },
        ox: { q: "파티션이 수십만 개인 카탈로그 테이블은 파티션 인덱스와 catalogPartitionPredicate로 서버 쪽에서 거르는 것이 빠르다", a: true, why: "push_down_predicate는 먼저 파티션 목록 전체를 받아 옴. 목록 조회가 병목이면 카탈로그 서버에서 걸러 목록 자체를 줄임" },
        scene: partitions() },

      { short: "디테일 ②", chapter: "detail", title: "실전 디테일 ② EMR · Glue 운영",
        body: ["EMR",
               ["인스턴스 그룹: 노드 유형마다 인스턴스 타입 하나", "인스턴스 플릿: 여러 타입과 온디맨드 · 스팟을 섞어 스팟 확보 가능성을 높임", "관리형 스케일링: 부하에 따라 노드 수 자동 조정. 자동 종료: 유휴 시간이 지나면 클러스터 종료", "부트스트랩 작업: 노드 시작 시 라이브러리 설치 같은 스크립트 실행", "S3가 2020년부터 강한 일관성을 제공해 EMRFS 일관된 보기(consistent view)는 더 이상 필요 없음", "EMR Serverless는 사전 초기화된 용량으로 시작 지연을 줄임"],
               "Glue 운영 옵션",
               ["최대 동시 실행 수: 같은 작업이 겹치지 않게 1로 두는 경우가 많음", "최대 재시도: 일시 오류 자동 재실행", "타임아웃 최대 7일. 기본값은 2,880분(4.0 이하) · 480분(5.0 이상)", "스트리밍 작업은 유지보수 창에 재시작될 수 있음", "대화형 세션: 노트북에서 개발 · 테스트한 뒤 작업으로 저장", "작업 관측성 지표(job observability)로 스큐 · 메모리 문제를 찾음"]],
        callout: { kind: "tip", text: "‘특정 타입의 스팟을 자주 못 받음’이면 인스턴스 플릿으로 여러 타입을 후보로 둠. 온디맨드로 바꾸면 확보는 되지만 비용 절감을 버림" },
        changes: ["+ 스팟 후보: 타입 A 부족 · B · C 확보", "+ 부트스트랩 · 관리형 스케일링 · 자동 종료"],
        panel: { title: "EMR · Glue 운영 세부", html: P_D2 },
        scene: fleet() },

      { short: "정리", chapter: "recap", title: "정리: 변환은 작업 모양으로 고름",
        body: ["엔진: 몇 초 · 이벤트별이면 Lambda, 서버 없는 배치 Spark면 Glue, 기존 Spark 코드 · 튜닝이면 EMR, SQL로 충분하면 Athena CTAS · Redshift",
               "Glue: 새 파일만이면 Job Bookmark(transformation_ctx + job.commit), 급하지 않으면 Flex, 작은 파일이면 groupFiles",
               "EMR: 스팟은 Task 노드, 가끔 돌리면 임시 클러스터나 EMR Serverless, 스팟 확보는 인스턴스 플릿",
               "포맷: 분석용은 Parquet · ORC, 스트리밍 직렬화는 Avro, GZIP 단일 파일은 분할 불가",
               "실패: OOM은 워커 타입 · collect() 피하기, 스큐는 솔팅 · 재파티셔닝, 권한은 S3 · KMS",
               "LLM 대량 처리는 Bedrock 배치 추론"],
        callout: { kind: "tip", text: "아래 ‘이 내용을 묻는 문제’에서 Task 1.2 문제로 바로 갈 수 있음" },
        topics: [T],
        panel: { title: "시험 직전 표 · 변환", html: P_RECAP },
        scene: overview() },

      { short: "시험 문제", chapter: "exam", title: "15분을 넘는 C++ 변환",
        body: ["회사가 만든 C++ 바이너리로 파일을 변환해야 한다. 파일 하나에 20~40분이 걸리고 매일 밤 수천 개를 처리한다. 서버는 관리하고 싶지 않고, 중간에 끊기면 다시 돌리면 된다. 가장 알맞은 구성은?"],
        quiz: { options: EXAM, explain: "<p>15분을 넘는 처리를 서버 관리 없이 돌리려면 Glue · AWS Batch · ECS Fargate임. 그중 표준 ETL이 아니라 특정 바이너리 · 런타임이 필요하면 컨테이너임. 이미지는 ECR에 두고, 대량 배치 대기열은 AWS Batch, 중단해도 되는 작업은 Spot으로 비용을 줄임</p>" },
        scene: ({ opt }) => examScene(opt) },
    ],
  });
})();
