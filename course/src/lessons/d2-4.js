/* Task 2.4 데이터 모델과 스키마 진화 (도메인 2 · Skill 2.4.1~2.4.6)
 * 근거: 학습서(book.html) 2장 Task 2.4와 실전 디테일, 시험 직전 총정리 도메인 2 표, 숫자 표(DynamoDB 파티션 3,000 RCU · 1,000 WCU). 2026-12 기준
 * 그림 좌표: x 0~15.4(오른쪽 아래), y 0~10.6(왼쪽 아래). 흐름은 화면 가로줄(x+y 일정)로 놓아 이름표가 서로 덮지 않게 함 */
(() => {
  const T = "Task 2.4 · 데이터 모델과 스키마 진화";
  const { svc, link, tag, flat, person } = W;
  const ground = W.ground();

  // ── 패널 ──────────────────────────────────────────────────────────
  const table = (head, rows) => `<div class="scroll"><table><thead><tr>${head.map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
  const kv = (rows) => `<div class="scroll"><table><tbody>${rows.map(([k, v]) => `<tr><th scope="row">${k}</th><td>${v}</td></tr>`).join("")}</tbody></table></div>`;

  const P_STAR = kv([
    ["팩트 테이블", "주문처럼 큰 테이블. KEY 분산(조인 키) + 날짜 정렬 키"],
    ["차원 테이블", "고객 · 상품 · 날짜처럼 작은 테이블. ALL 분산"],
    ["비정규화", "조인을 줄이려고 일부 비정규화하기도 함"],
    ["컬럼 타입", "가능한 가장 작은 타입, VARCHAR 길이는 실제에 맞게, 날짜는 DATE · TIMESTAMP"],
    ["압축", "ENCODE AUTO가 기본. 숫자 · 날짜는 AZ64, 문자열은 ZSTD가 일반적"],
    ["Spectrum 뷰", "외부 테이블을 참조하는 뷰는 WITH NO SCHEMA BINDING(late-binding view)"],
  ]);
  const P_DDB = table(["패턴", "방법", "이럴 때"], [
    ["접근 패턴 먼저", "조회 패턴을 정하고 키를 설계. 정규화보다 한 번의 조회로 필요한 데이터", "DynamoDB 설계의 시작"],
    ["복합 정렬 키", "‘STATUS#2026-12-17’처럼 이어 붙이고 begins_with로 범위 조회", "상태 + 기간으로 조회"],
    ["GSI", "추가 조회 패턴용 인덱스", "운영 중 새 패턴(LSI는 테이블 생성 시에만)"],
    ["희소 인덱스", "특정 속성이 있는 항목만 GSI에 들어감", "일부만 싸게 조회"],
    ["인접 목록", "인접 목록 패턴으로 모델링", "다대다 관계"],
    ["큰 값", "400KB를 넘는 값은 S3에 두고 경로만 저장", "첨부 · 큰 문서"],
  ]);
  const P_SHARD = kv([
    ["한계", "DynamoDB 파티션 하나는 3,000 RCU · 1,000 WCU"],
    ["증상", "테이블 전체 용량은 충분한데 한 키에 쓰기가 몰려 스로틀링(핫 키)"],
    ["해결", "쓰기 샤딩: 키에 접미사(예: #0~#9)를 붙여 여러 파티션으로 나눠 씀"],
    ["읽기", "나눈 키를 모두 읽어 합침"],
    ["헷갈리는 오답", "DAX: 읽기 캐시라 쓰기 몰림을 못 풂"],
  ]);
  const P_ZONE = kv([
    ["raw(원본)", "들어온 그대로"],
    ["정제(cleansed)", "정제한 데이터"],
    ["집계(curated)", "분석용으로 집계한 데이터"],
    ["카탈로그 · 권한", "테이블은 Glue Data Catalog에 등록, 권한은 Lake Formation이 관리"],
    ["저장 방식", "날짜 파티셔닝, Parquet, Iceberg"],
  ]);
  const P_OPT = table(["기법", "방법", "주의 · 이럴 때"], [
    ["파티셔닝", "자주 거는 조건(날짜)으로 경로를 나눔", "너무 잘게 나누면 작은 파일 문제"],
    ["버킷팅", "고유값이 많은 컬럼을 고정 개수 파일로 나눔(CLUSTERED BY ... INTO n BUCKETS)", "사용자 ID처럼 고유값이 많은 컬럼의 조인 · 조회"],
    ["압축", "Snappy, ZSTD, GZIP", "GZIP 단일 파일은 분할 불가"],
    ["인덱스", "RDS B-tree, DynamoDB GSI, Redshift 정렬 키, 벡터 HNSW · IVF", "-"],
    ["파일 크기", "분석용 파일은 대략 128MB 이상으로 합침", "작은 파일이 많으면 느림"],
  ]);
  const P_REG = table(["호환성 모드", "보장하는 것", "허용되는 변경", "먼저 업그레이드"], [
    ["BACKWARD (기본값)", "새 스키마로 이전 데이터를 읽음", "필드 삭제, 기본값 있는 필드 추가", "소비자"],
    ["FORWARD", "이전 스키마로 새 데이터를 읽음", "필드 추가, 기본값 있는 필드 삭제", "생산자"],
    ["FULL", "양쪽 모두", "기본값 있는 필드의 추가 · 삭제만", "순서 무관"],
    ["_ALL 붙은 모드", "직전 버전이 아니라 모든 이전 버전과 비교", "위와 같음", "-"],
    ["NONE · DISABLED", "검사 안 함 · 새 버전 등록 불가", "-", "-"],
  ]) + "<p>Kinesis · MSK 같은 스트리밍 데이터의 스키마(Avro, JSON Schema, Protobuf)를 버전별로 관리. 호환되지 않는 변경은 등록 단계에서 막혀 소비자가 깨지지 않음</p>";
  const P_EVO = table(["상황", "방법"], [
    ["레이크 테이블에 컬럼 추가", "Crawler 스키마 변경 정책으로 반영"],
    ["컬럼 추가 · 이름 변경 · 타입 확장", "Iceberg가 안전하게 지원"],
    ["파일마다 스키마", "Parquet는 파일마다 스키마를 담아 컬럼 추가에 비교적 유연"],
    ["이기종 DB 이전(Oracle → Aurora PostgreSQL)", "SCT 또는 DMS Schema Conversion으로 스키마 · 코드 변환, 데이터는 DMS"],
    ["자동 변환이 어려운 부분", "변환 평가 보고서로 미리 확인"],
    ["Teradata DW를 Redshift로, 수백 TB", "SCT 데이터 추출 에이전트(+ Snowball Edge)"],
  ]);
  const P_LIN = table(["도구", "추적하는 것", "수집"], [
    ["SageMaker Catalog", "데이터 자산의 계보 시각화(OpenLineage 호환)", "Glue · Redshift 자동(연결별로 켜야 함), EMR · Airflow 등은 OpenLineage로 보냄"],
    ["SageMaker ML Lineage Tracking", "데이터셋, 학습 작업, 모델, 엔드포인트의 관계", "ML 워크플로 단계 기록"],
  ]) + "<p>계보를 쓰는 곳: 오류 원인 추적, 영향도 분석, 감사</p>";
  const P_D1 = kv([
    ["Athena가 읽는 방식", "Parquet는 컬럼 이름으로, ORC는 위치(인덱스)로. 컬럼 순서 · 이름을 바꿀 때 결과가 달라지는 이유"],
    ["CSV", "위치로 읽으므로 새 컬럼은 맨 끝에만 추가"],
    ["Spark", "스키마가 다른 Parquet 파일을 합쳐 읽을 때 mergeSchema 옵션"],
    ["SCT", "데스크톱 도구, 평가 보고서, 대규모 DW 이전용 데이터 추출 에이전트(Snowball Edge와 함께)"],
    ["DMS Schema Conversion", "DMS 콘솔의 관리형 변환(마이그레이션 프로젝트)"],
    ["DynamoDB 큰 값", "400KB를 넘으면 S3에 두고 경로만 저장"],
  ]);
  const P_D2 = kv([
    ["파티션 키", "고유값이 적당한 컬럼(날짜)"],
    ["고유값이 많은 컬럼", "사용자 ID 같은 컬럼은 버킷팅(CLUSTERED BY ... INTO n BUCKETS)"],
    ["파일 안 정렬", "자주 거는 컬럼으로 정렬해 두면 Parquet 행 그룹의 최소 · 최대 통계로 건너뛰는 양이 늘어남"],
    ["분할 가능한 압축", "bzip2는 분할 가능, GZIP 단일 파일은 불가. Parquet 안의 Snappy · ZSTD는 블록 단위라 문제없음"],
    ["파일 크기", "분석용 파일은 대략 128MB 이상"],
  ]);
  const P_RECAP = table(["문제에 이런 말이 나오면", "정답", "헷갈리는 오답"], [
    ["큰 테이블끼리 조인, 노드 간 이동이 많음", "조인 키로 KEY 분산", "ALL: 큰 테이블에는 부적합"],
    ["작은 차원 테이블을 모든 조인에 사용", "DISTSTYLE ALL", "-"],
    ["날짜 범위 조건이 대부분", "날짜 정렬 키(존 맵으로 블록 건너뛰기)", "분산 키만 변경"],
    ["일부 항목만 자주 조회, 읽기 비용이 큼", "희소 GSI", "FilterExpression: RCU 그대로"],
    ["한 키에 쓰기가 몰림", "쓰기 샤딩(키 접미사)", "DAX: 읽기 캐시"],
    ["스트리밍 스키마 변경의 호환성 관리", "Glue Schema Registry (생산자 먼저 = FORWARD)", "-"],
    ["소비자가 먼저 새 스키마로 업그레이드", "BACKWARD", "-"],
    ["Teradata DW를 Redshift로, 수백 TB", "SCT 데이터 추출 에이전트(+ Snowball Edge)", "-"],
    ["대시보드 숫자의 원천 추적", "SageMaker Catalog 계보 (EMR 등은 OpenLineage)", "-"],
    ["사용자 ID처럼 고유값이 많은 컬럼", "버킷팅 (파티션 키는 날짜)", "-"],
  ]);

  // ── 스타 스키마 그림 (1단계 · 정리에서 다시 씀) ────────────────────────
  const FACT_TOP = [7.3, 4.9, 1.3];
  const starScene = () => [...ground,
    ...svc("f-fact", 5.8, 3.6, 3.0, 2.6, 1.2, ["주문 팩트", "KEY 분산 · 날짜 정렬 키"], { kind: "warehouse", mat: "m-subject", tone: "accent", info: "주문 팩트 테이블: 크고 계속 늘어남. 조인 키로 KEY 분산, 날짜 정렬 키" }),
    ...svc("f-cus", 1.2, 6.4, 1.8, 1.6, 0.8, "고객 차원 · ALL", { kind: "warehouse", info: "고객 차원: 작아서 모든 노드에 복사(ALL)" }),
    ...svc("f-prd", 10.4, 0.4, 1.8, 1.6, 0.8, "상품 차원 · ALL", { kind: "warehouse", info: "상품 차원: 작아서 모든 노드에 복사(ALL)" }),
    ...svc("f-day", 10.6, 7.4, 1.8, 1.6, 0.8, "날짜 차원 · ALL", { kind: "warehouse", info: "날짜 차원: 작아서 모든 노드에 복사(ALL)" }),
    ...[[2.1, 7.2, 0.9], [11.3, 1.2, 0.9], [11.5, 8.2, 0.9]].map((p, i) => link("f-j" + i, FACT_TOP, p, { kind: "ask", lift: 0.6 })),
  ];

  // ── 시험 문제(보기마다 그림이 바뀜) ────────────────────────────────────
  const EXAM = [
    { v: "① 날짜(dt)로 파티셔닝하고 user_id는 버킷팅(CLUSTERED BY user_id INTO n BUCKETS)하며, 파일은 128MB 이상으로 합친다", ok: true, show: "bucket",
      why: "정답. 파티션 키는 고유값이 적당한 날짜, 고유값이 많은 user_id는 고정 개수 파일로 나누는 버킷팅이 맞음" },
    { v: "② user_id 파티셔닝은 두고 파티션 프로젝션을 설정한다", ok: false, go: 5, show: "proj",
      why: "프로젝션은 파티션 등록을 없앨 뿐 파티션 수백만 개와 작은 파일은 그대로임. 파티션을 너무 잘게 나눈 것이 원인", say: ["등록만 생략 · 작은 파일 그대로"] },
    { v: "③ 파일을 GZIP으로 압축한다", ok: false, go: 10, show: "gzip",
      why: "압축해도 파티션 · 파일 수는 그대로임. GZIP 단일 파일은 분할도 안 됨", say: ["압축해도 파일 수 그대로"] },
    { v: "④ user_id와 시간(hour)으로 더 잘게 파티셔닝한다", ok: false, go: 5, show: "finer",
      why: "파티션을 더 잘게 나누면 파일이 더 작아지고 더 많아짐. 작은 파일 문제가 심해짐", say: ["파티션 더 많고 파일 더 작음"] },
  ];

  Course.lesson({
    id: "d2-4", unit: "d2", order: 4, minutes: 26,
    title: "2.4 데이터 모델과 스키마 진화",
    summary: "Redshift 스타 스키마, DynamoDB 키 설계와 쓰기 샤딩, 데이터 레이크 영역과 최적화(파티셔닝 · 버킷팅 · 압축), Schema Registry 호환성, 스키마 변환과 데이터 계보까지 모델 문제의 정답 조건을 쌓음",
    legend: ["남색 점 = 데이터 흐름", "회색 점선 = 실행 지시 · 가리킴", "빨간 선 = 실패·위험", "노란 상자 = 지금 보는 모델", "서비스·관문을 누르면 설명이 나옴"],
    foot: "근거: AWS DEA-C01 시험 가이드 Task 2.4, 학습서 2장. 2026-12 기준",
    steps: [
      { short: "문제", chapter: "problem", title: "모델을 대충 정하면 생기는 일",
        body: ["쇼핑몰 데이터 팀이 저장소마다 모델을 깊이 생각하지 않고 만듦",
               ["Redshift: 큰 테이블끼리 조인할 때마다 노드 사이로 데이터가 오감", "DynamoDB: 인기 키 하나에 쓰기가 몰려 스로틀링", "스트리밍: 생산자가 필드를 바꾸자 소비자 앱이 깨짐", "S3 레이크: user_id로 파티셔닝해 작은 파일이 수백만 개"],
               "모델 · 스키마는 처음 설계와 이후 변화 관리가 함께 필요함"],
        callout: { kind: "insight", text: "Task 2.4의 질문은 둘: 처음에 어떤 모양으로 둘지(모델), 바뀔 때 무엇이 깨지지 않게 할지(스키마 진화)" },
        changes: ["+ Redshift: 큰 조인", "+ DynamoDB: 한 키에 쓰기", "+ 스트림: 소비자 깨짐", "+ S3: 작은 파일 수백만 개"],
        scene: [...ground,
          ...svc("p-rs", 0.0, 5.3, 2.2, 2.2, 1.4, ["Redshift", "큰 테이블끼리 조인"], { tone: "warn", info: "Redshift: 분산 설계 없이 큰 테이블끼리 조인해 노드 간 데이터 이동이 많음" }),
          ...svc("p-ddb", 5.4, 0.1, 2.0, 2.0, 1.2, ["DynamoDB", "한 키에 쓰기 몰림"], { tone: "warn", info: "DynamoDB: 인기 키 하나에 쓰기가 몰려 스로틀링" }),
          ...svc("p-pro", 2.0, 9.0, 1.3, 1.3, 0.9, "생산자 · 필드 변경", { kind: "device", info: "생산자: 필드 이름을 바꿔 보냄" }),
          ...svc("p-kds", 5.2, 7.9, 1.6, 1.2, 0.6, "Kinesis", { kind: "stream", info: "Kinesis Data Streams: 스키마 검사 없이 그대로 전달" }),
          ...svc("p-con", 9.4, 6.8, 1.4, 1.4, 1.0, ["소비자 앱", "새 필드에 깨짐"], { kind: "device", tone: "warn", info: "소비자 앱: 바뀐 필드를 읽지 못해 실패" }),
          link("p-1", [2.65, 9.65, 1.0], [6.0, 8.5, 0.7], { flow: true, lift: 0.5 }),
          link("p-2", [6.0, 8.5, 0.7], [10.1, 7.5, 1.1], { kind: "claim", lift: 0.5 }),
          ...svc("p-s3", 10.6, 0.6, 2.0, 2.0, 1.0, ["S3 레이크", "작은 파일 수백만 개"], { kind: "bucket", tone: "warn", info: "S3 레이크: user_id로 파티셔닝해 파일마다 몇 KB" }),
          ...Array.from({ length: 6 }, (_, k) => ({ t: "doc", id: "p-f" + k, x: 12.9 + (k % 3) * 0.7, y: 0.8 + Math.floor(k / 3) * 0.9, w: 0.45, d: 0.45, h: 0.2, info: "user_id 파티션 하나에 작은 파일 하나" }))] },

      { short: "스타 스키마", chapter: "concept", title: "Redshift 스타 스키마: 큰 팩트와 작은 차원",
        body: ["스타 스키마: 가운데 팩트 테이블(주문), 주변 차원 테이블(고객, 상품, 날짜)",
               ["팩트: KEY 분산(조인 키) + 날짜 정렬 키", "작은 차원: ALL 분산. 모든 노드에 복사해 조인 때 이동이 없음", "조인을 줄이려고 일부 비정규화하기도 함"],
               "모델링 세부",
               ["컬럼은 가능한 가장 작은 타입, VARCHAR 길이는 실제에 맞게, 날짜는 DATE · TIMESTAMP", "압축은 ENCODE AUTO가 기본. 숫자 · 날짜는 AZ64, 문자열은 ZSTD", "Spectrum 외부 테이블을 참조하는 뷰는 WITH NO SCHEMA BINDING(late-binding view)"]],
        callout: { kind: "tip", text: "‘작은 차원 테이블을 모든 조인에 사용’은 ALL, ‘큰 테이블끼리 조인’은 조인 키로 KEY 분산" },
        changes: ["+ 주문 팩트: KEY 분산 · 날짜 정렬 키", "+ 차원 셋: ALL"],
        panel: { title: "스타 스키마와 모델링 세부", html: P_STAR },
        ox: { q: "작은 차원 테이블뿐 아니라 큰 팩트 테이블도 ALL 분산으로 두면 조인이 가장 빠르다", a: false, why: "ALL은 모든 노드에 복사하므로 큰 테이블에는 부적합함. 큰 팩트는 조인 키로 KEY 분산" },
        scene: starScene() },

      { short: "키 설계", chapter: "technique", title: "DynamoDB: 접근 패턴부터 정하고 키를 짬",
        body: ["접근 패턴을 먼저 정하고 키를 설계. 정규화보다 한 번의 조회로 필요한 데이터를 얻는 구조",
               "복합 정렬 키: ‘STATUS#2026-12-17’처럼 이어 붙여 begins_with로 범위 조회",
               "추가 조회 패턴은 GSI",
               ["희소 인덱스: 특정 속성이 있는 항목만 GSI에 들어가 일부만 싸게 조회"],
               "인접 목록 패턴으로 다대다 관계",
               "400KB를 넘는 큰 값은 S3에 두고 경로만 저장"],
        callout: { kind: "tip", text: "‘일부 항목만 자주 조회, 읽기 비용이 큼’은 희소 GSI. FilterExpression은 읽은 뒤 거르므로 RCU가 그대로" },
        changes: ["+ 항목 셋: 고객 C1 · 상태#날짜 정렬 키", "+ begins_with(SHIPPED#2026-12)", "+ 희소 GSI: 미처리만", "+ 큰 첨부 → S3 경로만"],
        panel: { title: "DynamoDB 모델링", html: P_DDB },
        scene: [...ground,
          flat("k-tbl", 0.6, 0.6, 8.0, 3.0, "region", "orders 테이블: 파티션 키 = 고객 ID, 정렬 키 = 상태#날짜"),
          ...[["k-i0", 0.9, "C1 · SHIPPED#2026-12-15", true], ["k-i1", 3.5, "C1 · SHIPPED#2026-12-17", true], ["k-i2", 6.1, "C1 · PENDING#2026-12-16", false]].flatMap(([id, x, n, hit]) => [
            { t: "doc", id, x, y: 1.4, w: 1.4, d: 1.4, h: 0.4, mat: hit ? "m-lb" : undefined, info: hit ? "begins_with(SK, SHIPPED#2026-12)에 걸리는 항목" : "PENDING 항목: 위 조회에는 안 걸림. 미처리 속성이 있어 희소 GSI에 들어감" },
            tag(id, [x + 0.7, 2.1, 0.45], [n], { side: "right", tone: hit ? "good" : undefined })]),
          ...svc("k-q", 2.0, 8.4, 1.6, 1.4, 0.9, ["조회 begins_with", "SHIPPED#2026-12"], { kind: "query", mat: "m-subject", tone: "accent", info: "Query: 파티션 키 C1 + 정렬 키가 SHIPPED#2026-12로 시작하는 항목만" }),
          link("k-a", [2.8, 9.1, 1.0], [1.6, 2.1, 0.5], { kind: "ask", lift: 0.6 }),
          link("k-b", [2.8, 9.1, 1.0], [4.2, 2.1, 0.5], { kind: "ask", lift: 0.6 }),
          ...svc("k-gsi", 10.6, 3.4, 1.6, 1.4, 0.7, ["희소 GSI", "미처리만"], { kind: "db", info: "희소 GSI: 미처리 속성이 있는 항목만 들어감. 일부만 싸게 조회" }),
          link("k-g", [6.8, 2.1, 0.5], [11.4, 4.1, 0.8], { flow: true, lift: 0.5 }),
          { t: "doc", id: "k-big", x: 7.4, y: 7.6, w: 1.4, d: 1.0, h: 0.4, mat: "m-lc", info: "400KB를 넘는 첨부: 항목에 넣지 않음" },
          tag("k-big", [8.1, 8.1, 0.45], ["첨부 400KB 초과"], { tone: "warn" }),
          ...svc("k-s3", 12.0, 7.0, 1.6, 1.6, 0.9, "S3 · 경로만 저장", { kind: "bucket", info: "S3: 큰 값은 S3에 두고 항목에는 경로만 저장" }),
          link("k-p", [8.1, 8.1, 0.45], [12.8, 7.8, 1.0], { flow: true, lift: 0.5 })] },

      { short: "쓰기 샤딩", chapter: "technique", title: "한 키에 몰린 쓰기: 쓰기 샤딩",
        body: ["DynamoDB 파티션 하나는 3,000 RCU · 1,000 WCU까지",
               ["테이블 전체 용량이 충분해도 한 키에 쓰기가 몰리면 그 파티션에서 스로틀링(핫 키)"],
               "쓰기 샤딩: 키에 접미사(예: #0~#9)를 붙여 여러 파티션으로 나눠 씀",
               ["읽을 때는 나눈 키를 모두 읽어 합침"],
               "읽기 캐시(DAX)는 쓰기 몰림을 풀지 못함"],
        callout: { kind: "warn", text: "‘한 키에 쓰기가 몰림’은 쓰기 샤딩(키 접미사). DAX는 읽기 캐시라 오답" },
        changes: ["+ 위 길: 키 A 하나에 초당 쓰기 수천 건 → 관문에서 막힘", "+ 아래: 접미사 #0~#3으로 나눠 씀"],
        panel: { title: "쓰기 샤딩", html: P_SHARD },
        scene: [...ground,
          flat("w-road", 1.0, 1.2, 7.6, 1.2, "road", "한 파티션으로 가는 쓰기"),
          { t: "gate", id: "w-g", from: [6.0, 1.2], to: [6.0, 2.4], warn: true, info: "DynamoDB 파티션 하나: 3,000 RCU · 1,000 WCU. 넘는 쓰기는 스로틀링" },
          ...svc("w-hot", 8.8, 1.0, 1.6, 2.0, 0.9, ["키 A 파티션", "1,000 WCU 넘음"], { kind: "db", tone: "warn", side: "right", info: "핫 키: 한 파티션 키에 쓰기가 몰려 파티션 한도(1,000 WCU)를 넘음. 스로틀링" }),
          { t: "runner", kind: "packet", route: [[1.2, 1.8], [8.4, 1.8]], base: "키 A · 초당 수천 건", tone: "warn", gates: [{ at: [6.0, 1.8], label: "스로틀링" }], stop: "before" },
          ...svc("w-app", 0.7, 7.9, 1.4, 1.4, 1.0, ["앱", "키에 접미사"], { kind: "device", mat: "m-subject", tone: "accent", info: "앱: 쓰기마다 키 뒤에 #0~#9 같은 접미사를 붙임" }),
          ...[[7.54, 9.46], [9.22, 7.78], [10.9, 6.1], [12.59, 4.41]].flatMap(([cx, cy], i) => [
            ...svc("w-s" + i, cx - 0.6, cy - 0.6, 1.2, 1.2, 0.8, "키 A#" + i, { kind: "db", tone: "good", info: `키 A#${i}: 나눠 받은 쓰기. 파티션마다 한도 안` }),
            link("w-l" + i, [1.4, 8.6, 1.1], [cx, cy, 0.9], { flow: true, lift: 0.4 + i * 0.1 })])] },

      { short: "레이크 영역", chapter: "concept", title: "데이터 레이크: raw → 정제 → 집계",
        body: ["레이크를 영역으로 나눔: raw(원본) → 정제(cleansed) → 집계(curated)",
               ["영역 사이 변환(형식 변환 등): Glue Job, Athena CTAS, EMR"],
               "테이블은 Glue Data Catalog에 등록하고, 권한은 Lake Formation이 관리",
               "저장 방식: 날짜 파티셔닝, Parquet, Iceberg"],
        callout: { kind: "tip", text: "raw 영역을 변경 없이 보관하면 변환 로직이 바뀌어도 다시 돌릴 수 있음(재처리)" },
        changes: ["+ 영역 셋: raw · 정제 · 집계", "+ Glue 작업 둘이 영역 사이를 옮김", "+ Glue Data Catalog · Lake Formation"],
        panel: { title: "레이크 영역", html: P_ZONE },
        scene: [...ground,
          ...[["z-raw", 0.2, 7.4, "raw · 원본", "raw 영역: 들어온 그대로"], ["z-cln", 3.8, 3.8, "정제 (cleansed)", "정제 영역: 정제한 데이터. Parquet"], ["z-cur", 7.4, 0.2, "집계 (curated)", "집계 영역: 분석용으로 집계한 데이터"]].flatMap(([id, x, y, n, info], i) => [
            { t: "slab", id, x, y, w: 2.4, d: 2.4, h: 0.12, mat: "m-lake", info },
            ...[0, 1].map((k) => ({ t: "doc", id: id + k, x: x + 0.3 + k * 1.0, y: y + 0.5 + k * 0.6, w: 0.8, d: 0.7, h: 0.35, z: 0.12, mat: i === 2 ? "m-subject" : undefined, info })),
            tag(id, [x + 1.2, y + 1.2, 0.5], [n], { tone: i === 2 ? "accent" : undefined })]),
          ...[[3.2, 6.8], [6.8, 3.2]].flatMap(([cx, cy], i) => [
            ...svc("z-job" + i, cx - 0.6, cy - 0.6, 1.2, 1.2, 0.8, "Glue 작업", { tag: false, info: i ? "Glue 작업: 정제 → 집계" : "Glue 작업: raw → 정제(형식 변환 · 정리)" }),
            link("z-a" + i, [cx - 1.8, cy + 1.8, 0.4], [cx, cy, 0.9], { flow: true, lift: 0.4 }),
            link("z-b" + i, [cx, cy, 0.9], [cx + 1.8, cy - 1.8, 0.4], { flow: true, lift: 0.4 })]),
          ...svc("z-cat", 7.3, 8.9, 2.2, 1.6, 0.6, "Glue Data Catalog", { info: "Glue Data Catalog: 영역마다 테이블을 등록" }),
          ...svc("z-lf", 11.8, 6.0, 1.4, 1.4, 0.9, "Lake Formation", { info: "Lake Formation: 테이블 · 열 단위 권한 관리" }),
          link("z-c", [8.4, 9.7, 0.7], [5.0, 5.0, 0.5], { kind: "ask", lift: 0.6 }),
          link("z-l", [12.5, 6.7, 1.0], [8.6, 1.4, 0.5], { kind: "ask", lift: 0.6 })] },

      { short: "최적화", chapter: "technique", title: "레이크 최적화: 파티션 · 버킷 · 압축 · 파일 크기",
        body: ["파티셔닝: 자주 거는 조건(날짜)으로 경로를 나눔. 조건에 맞는 경로만 읽음",
               ["너무 잘게 나누면 작은 파일 문제"],
               "버킷팅: 사용자 ID처럼 고유값이 많은 컬럼을 고정 개수 파일로 나눔(CLUSTERED BY ... INTO n BUCKETS)",
               "압축: Snappy, ZSTD, GZIP",
               "인덱스: RDS B-tree, DynamoDB GSI, Redshift 정렬 키, 벡터 HNSW · IVF",
               "파일 크기: 분석용 파일은 대략 128MB 이상으로 합침"],
        callout: { kind: "warn", text: "고유값이 많은 컬럼으로 파티셔닝하면 파티션과 작은 파일이 폭증함. 파티션 키는 날짜, 고유값이 많은 컬럼은 버킷팅" },
        changes: ["+ 날짜 파티션 셋: Athena는 dt=12-18만 읽음", "+ dt=12-18 안: user_id 버킷 넷", "+ 나쁜 예: user_id 파티션 · 작은 파일"],
        panel: { title: "최적화 기법", html: P_OPT },
        scene: [...ground,
          ...[["o-d0", -125, "dt=2026-12-16"], ["o-d1", 0, "dt=2026-12-17"], ["o-d2", 125, "dt=2026-12-18"]].flatMap(([id, X, n], i) => {
            const s = 8.33, dd = X / 20.8, cx = (s + dd) / 2, cy = (s - dd) / 2;
            return [{ t: "doc", id, x: cx - 0.8, y: cy - 0.6, w: 1.6, d: 1.2, h: 0.3, dim: i !== 2, mat: i === 2 ? "m-subject" : undefined, info: i === 2 ? "dt=2026-12-18 파티션: 조건에 맞아 이 경로만 읽음" : "다른 날짜 파티션: 조건에 안 맞아 건너뜀" },
              tag(id, [cx, cy, 0.35], [n], { tone: i === 2 ? "accent" : undefined, dim: i !== 2 })];
          }),
          ...[[8.04, 3.96], [8.77, 3.24], [9.49, 2.52], [10.2, 1.8]].map(([cx, cy], i) => ({ t: "doc", id: "o-b" + i, x: cx - 0.35, y: cy - 0.3, w: 0.7, d: 0.6, h: 0.3, mat: "m-lb", info: `버킷 ${i}: user_id 해시로 나눈 고정 개수 파일 중 하나` })),
          tag("o-b3", [10.55, 1.8, 0.3], ["user_id 버킷 4개"], { side: "right", tone: "good" }),
          ...svc("o-ath", 6.1, 8.1, 1.6, 1.4, 0.9, ["Athena", "WHERE dt = 12-18"], { info: "Athena: 날짜 조건에 맞는 파티션만 읽음" }),
          link("o-q", [6.9, 8.8, 1.0], [7.17, 1.16, 0.35], { kind: "ask", lift: 0.6 }),
          ...svc("o-bad", 11.4, 6.6, 1.8, 1.8, 0.9, ["나쁜 예", "user_id 파티션"], { kind: "bucket", tone: "warn", dim: true, info: "나쁜 예: user_id로 파티셔닝하면 파티션이 수백만 개, 파일마다 몇 KB" }),
          ...Array.from({ length: 6 }, (_, k) => ({ t: "doc", id: "o-t" + k, x: 13.4 + (k % 3) * 0.65, y: 6.8 + Math.floor(k / 3) * 0.8, w: 0.45, d: 0.45, h: 0.2, dim: true, info: "user_id 파티션 하나에 작은 파일 하나" }))] },

      { short: "호환성 모드", chapter: "technique", title: "Glue Schema Registry: 깨지는 변경은 등록에서 막음",
        body: ["Kinesis · MSK 같은 스트리밍 데이터의 스키마(Avro, JSON Schema, Protobuf)를 버전별로 관리",
               "호환성 모드",
               ["BACKWARD(기본값): 새 스키마로 이전 데이터를 읽음. 필드 삭제, 기본값 있는 필드 추가. 소비자 먼저 업그레이드", "FORWARD: 이전 스키마로 새 데이터를 읽음. 필드 추가, 기본값 있는 필드 삭제. 생산자 먼저 업그레이드", "FULL: 양쪽 모두. 기본값 있는 필드의 추가 · 삭제만", "_ALL 붙은 모드: 모든 이전 버전과 비교. NONE: 검사 안 함"],
               "호환되지 않는 변경은 등록 단계에서 막혀 소비자가 깨지지 않음"],
        callout: { kind: "warn", text: "‘생산자가 먼저 새 필드를 추가, 소비자는 나중에’는 FORWARD. ‘소비자가 먼저 업그레이드’는 BACKWARD" },
        changes: ["+ 위 길: 스키마 v3 등록 시도 → BACKWARD 검사에서 거부", "+ 아래: 생산자 → Kinesis → 소비자(v2로 읽음)"],
        panel: { title: "Schema Registry 호환성 모드", html: P_REG },
        ox: { q: "생산자가 먼저 새 필드를 추가하고 소비자는 나중에 업그레이드한다면 BACKWARD 호환성을 고른다", a: false, why: "생산자 먼저는 FORWARD(이전 스키마로 새 데이터를 읽음). BACKWARD는 소비자 먼저" },
        scene: [...ground,
          flat("r-road", 1.0, 1.4, 8.0, 1.2, "road", "스키마 등록 요청"),
          { t: "gate", id: "r-g", from: [6.4, 1.4], to: [6.4, 2.6], warn: true, info: "호환성 검사(BACKWARD): 기본값 없는 필드 추가는 허용하지 않음. 등록 거부" },
          ...svc("r-reg", 10.4, 0.4, 2.0, 2.0, 0.6, "Glue Schema Registry", { kind: "catalog", mat: "m-subject", tone: "accent", info: "Glue Schema Registry: 스키마를 버전별로 관리(v1 · v2 등록됨). 기본 호환성 모드는 BACKWARD" }),
          { t: "runner", kind: "packet", route: [[1.2, 2.0], [9.8, 2.0]], base: "v3 · 기본값 없는 필드 → 거부", tone: "warn", gates: [{ at: [6.4, 2.0], label: "거부됨" }], stop: "before" },
          ...svc("r-pro", 7.34, 9.26, 1.4, 1.4, 1.0, "생산자", { kind: "device", info: "생산자: 레지스트리에 등록된 스키마(v2)로 직렬화해 보냄" }),
          ...svc("r-kds", 9.64, 6.96, 1.6, 1.2, 0.6, "Kinesis", { kind: "stream", info: "Kinesis Data Streams: 레코드를 전달" }),
          ...svc("r-con", 12.15, 4.45, 1.4, 1.4, 1.0, ["소비자", "v2로 읽음"], { kind: "device", info: "소비자: 같은 레지스트리를 참조해 읽음. 호환되지 않는 변경은 등록 단계에서 막혀 깨지지 않음" }),
          link("r-1", [8.04, 9.96, 1.1], [10.44, 7.56, 0.7], { flow: true, lift: 0.5 }),
          link("r-2", [10.44, 7.56, 0.7], [12.85, 5.15, 1.1], { flow: true, lift: 0.5 }),
          link("r-3", [12.85, 5.15, 1.1], [11.4, 1.4, 0.7], { kind: "ask", lift: 0.5 })] },

      { short: "변화·변환", chapter: "technique", title: "스키마가 바뀔 때, DB를 옮길 때",
        body: ["데이터 레이크의 스키마 변화",
               ["Crawler 스키마 변경 정책으로 컬럼 추가 반영", "Iceberg는 컬럼 추가 · 이름 변경 · 타입 확장을 안전하게 지원", "Parquet는 파일마다 스키마를 담아 컬럼 추가에 비교적 유연"],
               "이기종 DB 이전(Oracle → Aurora PostgreSQL)",
               ["스키마 · 코드 변환: SCT 또는 DMS Schema Conversion(콘솔 관리형)", "데이터 이동: DMS", "변환 평가 보고서로 자동 변환이 어려운 부분을 미리 확인"],
               "대규모 DW 이전(Teradata → Redshift, 수백 TB): SCT 데이터 추출 에이전트(+ Snowball Edge)"],
        callout: { kind: "tip", text: "변환 도구는 스키마 · 코드를, DMS는 데이터를 옮김. 둘을 섞은 보기를 조심" },
        changes: ["+ Oracle → SCT · DMS Schema Conversion → Aurora PostgreSQL", "+ 변환 평가 보고서", "+ DMS: 데이터 이동"],
        panel: { title: "스키마 변화와 변환", html: P_EVO },
        scene: [...ground,
          ...svc("e-ora", 0.0, 7.7, 1.8, 1.8, 1.2, "Oracle", { kind: "db", info: "원본 DB: Oracle" }),
          ...svc("e-sct", 2.99, 4.91, 1.6, 1.6, 0.9, ["SCT · DMS SC", "스키마 · 코드 변환"], { kind: "compute", mat: "m-subject", tone: "accent", info: "SCT(데스크톱) 또는 DMS Schema Conversion(관리형): 스키마 · 코드 변환" }),
          ...svc("e-aur", 6.5, 1.2, 1.8, 1.8, 1.2, "Aurora PostgreSQL", { kind: "db", info: "대상 DB: Aurora PostgreSQL" }),
          link("e-1", [0.9, 8.6, 1.3], [3.79, 5.71, 1.0], { kind: "ask", lift: 0.5 }),
          link("e-2", [3.79, 5.71, 1.0], [7.4, 2.1, 1.3], { kind: "ask", lift: 0.5 }),
          { t: "doc", id: "e-rep", x: 5.49, y: 7.61, w: 1.6, d: 1.2, h: 0.4, info: "변환 평가 보고서: 자동 변환이 어려운 부분을 미리 보여 줌" },
          tag("e-rep", [6.29, 8.21, 0.45], ["변환 평가 보고서"]),
          link("e-3", [3.79, 5.71, 1.0], [6.29, 8.21, 0.45], { kind: "ask", lift: 0.4 }),
          ...svc("e-dms", 10.1, 5.3, 1.6, 1.6, 0.9, "DMS · 데이터 이동", { kind: "compute", info: "DMS: 데이터 이동(전체 적재 · CDC)" }),
          link("e-4", [0.9, 8.6, 1.3], [10.9, 6.1, 1.0], { flow: true, lift: 0.5 }),
          link("e-5", [10.9, 6.1, 1.0], [7.4, 2.1, 1.3], { flow: true, lift: 0.8 })] },

      { short: "계보", chapter: "concept", title: "데이터 계보: 어디서 와서 무엇을 거쳤나",
        body: ["데이터 계보(lineage): 데이터가 어디서 와서 어떤 변환을 거쳤는지 추적",
               ["쓰는 곳: 오류 원인 추적, 영향도 분석, 감사"],
               "SageMaker Catalog: 데이터 자산의 계보 시각화(OpenLineage 호환)",
               ["Glue · Redshift에서 자동 수집(연결별로 켜야 함)", "EMR · Airflow 등은 OpenLineage로 보냄"],
               "SageMaker ML Lineage Tracking: 데이터셋, 학습 작업, 모델, 엔드포인트의 관계를 기록"],
        callout: { kind: "tip", text: "‘대시보드 숫자의 원천 추적’은 SageMaker Catalog 계보, ‘어떤 데이터로 학습한 모델인지’는 ML Lineage Tracking" },
        changes: ["+ 위 줄: S3 → Glue → Redshift → 대시보드 · SageMaker Catalog", "+ 아래 줄: 데이터셋 → 학습 → 모델 → 엔드포인트 · ML Lineage Tracking"],
        panel: { title: "계보 도구", html: P_LIN },
        scene: [...ground,
          ...[["n-s3", -150, "S3 원본", "bucket"], ["n-job", -50, "Glue 작업", "compute"], ["n-rs", 50, "Redshift", "warehouse"], ["n-dash", 150, "대시보드", "device"]].flatMap(([id, X, n, kind]) => {
            const s = 9.17, dd = X / 20.8, cx = (s + dd) / 2, cy = (s - dd) / 2;
            return svc(id, cx - 0.8, cy - 0.7, 1.6, 1.4, 0.9, n, { kind, info: n + ": 계보 그래프의 한 단계" });
          }),
          link("n-1", [0.98, 8.18, 1.0], [3.38, 5.79, 1.0], { flow: true, lift: 0.4 }),
          link("n-2", [3.38, 5.79, 1.0], [5.79, 3.38, 1.0], { flow: true, lift: 0.4 }),
          link("n-3", [5.79, 3.38, 1.0], [8.19, 0.98, 1.0], { flow: true, lift: 0.4 }),
          ...svc("n-cat", 0.15, 0.25, 2.2, 2.0, 0.6, ["SageMaker Catalog", "데이터 계보"], { kind: "catalog", mat: "m-subject", tone: "accent", info: "SageMaker Catalog: 계보 시각화(OpenLineage 호환). Glue · Redshift는 연결별로 켜면 자동 수집" }),
          ...[[3.38, 5.79, 1.0], [5.79, 3.38, 1.0]].map((p, i) => link("n-c" + i, p, [1.25, 1.25, 0.7], { kind: "ask", lift: 0.5 })),
          ...[["m-ds", -60, "데이터셋", "bucket"], ["m-tr", 30, "학습 작업", "compute"], ["m-md", 120, "모델", "server"], ["m-ep", 210, "엔드포인트", "server"]].flatMap(([id, X, n, kind]) => {
            const s = 15.83, dd = X / 20.8, cx = (s + dd) / 2, cy = (s - dd) / 2;
            return svc(id, cx - 0.7, cy - 0.7, 1.4, 1.4, 0.8, n, { kind, info: n + ": ML 계보의 한 단계" });
          }),
          ...[[6.48, 9.36], [8.64, 7.2], [10.8, 5.03]].map(([x, y], i) => link("m-f" + i, [x, y, 0.9], [x + 2.16, y - 2.16, 0.9], { flow: true, lift: 0.4 })),
          ...svc("m-trk", 13.6, 8.2, 1.6, 1.2, 0.6, ["SageMaker ML", "Lineage Tracking"], { kind: "catalog", tone: "accent", info: "SageMaker ML Lineage Tracking: 데이터셋 · 학습 작업 · 모델 · 엔드포인트의 관계를 기록" }),
          ...[[6.48, 9.36], [8.64, 7.2], [10.8, 5.03], [12.97, 2.87]].map(([x, y], i) => link("m-k" + i, [14.4, 8.8, 0.7], [x, y, 0.9], { kind: "ask", lift: 0.3 }))] },

      { short: "디테일 ①", chapter: "detail", title: "실전 디테일 ① 파일 스키마와 변환 도구",
        body: ["Athena는 기본적으로 Parquet는 컬럼 이름으로, ORC는 위치(인덱스)로 읽음",
               ["컬럼 순서를 바꾸거나 이름을 바꿀 때 결과가 달라지는 이유"],
               "CSV는 위치로 읽으므로 새 컬럼은 맨 끝에만 추가",
               "Spark에서 스키마가 다른 Parquet 파일을 합쳐 읽을 때는 mergeSchema 옵션",
               "변환 도구",
               ["SCT: 데스크톱 도구, 평가 보고서, 대규모 DW 이전용 데이터 추출 에이전트(Snowball Edge와 함께)", "DMS Schema Conversion: DMS 콘솔의 관리형 변환(마이그레이션 프로젝트)"]],
        callout: { kind: "warn", text: "‘Teradata DW를 Redshift로, 데이터가 수백 TB’는 SCT 데이터 추출 에이전트(+ Snowball Edge)" },
        changes: ["+ Parquet: 이름으로 · ORC: 위치로", "+ CSV: 새 컬럼은 맨 끝에", "+ Spark mergeSchema"],
        panel: { title: "파일 스키마와 변환 도구", html: P_D1 },
        ox: { q: "CSV 테이블에 새 컬럼을 추가할 때는 이름으로 읽으므로 중간 위치에 넣어도 된다", a: false, why: "CSV는 위치로 읽음. 새 컬럼은 맨 끝에만 추가" },
        scene: [...ground,
          ...svc("t-ath", 0.8, 7.6, 1.6, 1.4, 0.9, "Athena", { info: "Athena: 형식마다 읽는 방식이 다름" }),
          { t: "doc", id: "t-pq", x: 3.8, y: 4.9, w: 1.4, d: 1.2, h: 0.45, mat: "m-lb", info: "Parquet: 컬럼 이름으로 읽음. 파일마다 스키마를 담음" },
          tag("t-pq", [4.5, 5.5, 0.5], ["Parquet", "컬럼 이름으로 읽음"], { tone: "good" }),
          { t: "doc", id: "t-orc", x: 7.7, y: 1.0, w: 1.4, d: 1.2, h: 0.45, info: "ORC: 위치(인덱스)로 읽음. 컬럼 순서를 바꾸면 결과가 달라짐" },
          tag("t-orc", [8.4, 1.6, 0.5], ["ORC", "위치(인덱스)로 읽음"]),
          { t: "doc", id: "t-csv", x: 11.2, y: 4.1, w: 1.4, d: 1.2, h: 0.45, mat: "m-lc", info: "CSV: 위치로 읽음. 새 컬럼은 맨 끝에만 추가" },
          tag("t-csv", [11.9, 4.7, 0.5], ["CSV · 위치로 읽음", "새 컬럼은 맨 끝에"], { tone: "warn" }),
          ...[[4.5, 5.5, 0.5], [8.4, 1.6, 0.5], [11.9, 4.7, 0.5]].map((p, i) => link("t-a" + i, [1.6, 8.3, 1.0], p, { kind: "ask", lift: 0.6 })),
          ...svc("t-spk", 6.4, 9.0, 1.4, 1.4, 0.8, "Spark · mergeSchema", { kind: "compute", info: "Spark: 스키마가 다른 Parquet 파일을 합쳐 읽을 때 mergeSchema 옵션" }),
          link("t-m", [7.1, 9.7, 0.9], [4.5, 5.5, 0.5], { kind: "ask", lift: 0.5 })] },

      { short: "디테일 ②", chapter: "detail", title: "실전 디테일 ② 파일 안까지 최적화",
        body: ["파티션 키는 고유값이 적당한 컬럼(날짜). 사용자 ID처럼 고유값이 많은 컬럼은 버킷팅(CLUSTERED BY ... INTO n BUCKETS)",
               "파일 안의 데이터를 자주 거는 컬럼으로 정렬해 두면 Parquet 행 그룹의 최소 · 최대 통계로 건너뛰는 양이 늘어남",
               "분할 가능한 압축",
               ["bzip2는 분할 가능, GZIP 단일 파일은 불가", "Parquet 안의 Snappy · ZSTD는 블록 단위라 문제없음"],
               "분석용 파일은 대략 128MB 이상으로 합침"],
        callout: { kind: "tip", text: "정렬은 행 그룹을 건너뛰게 하고, 분할 가능한 압축은 여러 작업자가 한 파일을 나눠 읽게 함" },
        changes: ["+ Parquet 행 그룹 셋: user_id로 정렬", "+ 조회 user_id = 420 → 행 그룹 2만 읽음", "+ bzip2 vs GZIP 단일 파일"],
        panel: { title: "최적화 세부", html: P_D2 },
        ox: { q: "GZIP으로 압축한 큰 단일 파일은 여러 작업자가 나눠 읽을 수 있다", a: false, why: "GZIP 단일 파일은 분할 불가. bzip2는 분할 가능, Parquet 안의 Snappy · ZSTD는 블록 단위라 문제없음" },
        scene: [...ground,
          ...[["g-0", 1.0, "행 그룹 1 · user_id 1~300", false], ["g-1", 3.6, "행 그룹 2 · 301~600", true], ["g-2", 6.2, "행 그룹 3 · 601~900", false]].flatMap(([id, x, n, hit]) => [
            { t: "doc", id, x, y: 1.4, w: 2.0, d: 1.6, h: 0.5, mat: hit ? "m-subject" : undefined, dim: !hit, info: hit ? "이 행 그룹만 읽음: 최소 301 · 최대 600 안에 420이 있음" : "최소 · 최대 통계로 420이 없음을 알고 건너뜀" },
            tag(id, [x + 1.0, 2.2, 0.55], [n], { side: "right", tone: hit ? "accent" : undefined, dim: !hit })]),
          ...svc("g-q", 1.0, 7.4, 1.6, 1.4, 0.9, ["Athena", "user_id = 420"], { info: "조회: user_id = 420. 행 그룹 통계로 2번만 읽음" }),
          link("g-l", [1.8, 8.1, 1.0], [4.6, 2.2, 0.6], { kind: "ask", lift: 0.6 }),
          { t: "doc", id: "c-bz", x: 5.6, y: 8.4, w: 1.6, d: 1.2, h: 0.45, mat: "m-lb", info: "bzip2: 분할 가능. 여러 작업자가 한 파일을 나눠 읽음" },
          tag("c-bz", [6.4, 9.0, 0.5], ["bzip2 · 분할 가능"], { tone: "good" }),
          { t: "doc", id: "c-gz", x: 11.0, y: 4.6, w: 1.6, d: 1.2, h: 0.45, mat: "m-lc", info: "GZIP 단일 파일: 분할 불가. 작업자 하나가 통째로 읽음" },
          tag("c-gz", [11.8, 5.2, 0.5], ["GZIP 한 파일 · 분할 불가"], { tone: "warn" })] },

      { short: "정리", chapter: "recap", title: "정리: 처음 모양과 바뀔 때의 규칙",
        body: ["Redshift: 팩트는 KEY 분산 + 날짜 정렬 키, 작은 차원은 ALL. 가장 작은 타입, ENCODE AUTO",
               "DynamoDB: 접근 패턴 먼저, 복합 정렬 키 + begins_with, 희소 GSI, 핫 키는 쓰기 샤딩, 400KB 초과 값은 S3",
               "레이크: raw → 정제 → 집계, 날짜 파티션 + 고유값 많은 컬럼은 버킷팅, 파일 128MB 이상",
               "스키마 진화: Schema Registry(생산자 먼저 = FORWARD, 소비자 먼저 = BACKWARD), Iceberg, CSV는 맨 끝에 추가",
               "변환 · 계보: SCT · DMS Schema Conversion + DMS, SageMaker Catalog 계보 · ML Lineage Tracking"],
        callout: { kind: "tip", text: "아래 ‘이 내용을 묻는 문제’에서 Task 2.4 문제로 바로 갈 수 있음" },
        topics: [T],
        panel: { title: "시험 직전 표 · 데이터 모델과 스키마 진화", html: P_RECAP },
        scene: starScene() },

      { short: "시험 문제", chapter: "exam", title: "파티션이 수백만 개인 클릭 로그",
        body: ["클릭 로그를 S3에 Parquet로 쌓고 Athena로 조회한다. 지금은 user_id로 파티셔닝해 파티션이 수백만 개이고 파일마다 몇 KB밖에 안 된다. 쿼리는 대부분 날짜 범위로 거르고, 특정 사용자 조회와 user_id 조인도 자주 한다. 가장 알맞은 설계 변경은?"],
        quiz: { options: EXAM, explain: "<p>파티션 키는 고유값이 적당한 컬럼(날짜)으로 고르고, 사용자 ID처럼 고유값이 많은 컬럼은 버킷팅(CLUSTERED BY ... INTO n BUCKETS)으로 고정 개수 파일에 나눔. 분석용 파일은 대략 128MB 이상으로 합침. 프로젝션은 등록만 없애고, 압축은 파일 수를 줄이지 못하며, 더 잘게 나누면 작은 파일 문제가 커짐</p>" },
        scene: ({ opt }) => {
          const k = opt && opt.show, ok = k === "bucket";
          const tiny = (n) => Array.from({ length: n }, (_, i) => ({ t: "doc", id: "x-t" + i, x: 9.9 + (i % 4) * 0.7, y: 0.6 + Math.floor(i / 4) * 0.8, w: 0.45, d: 0.45, h: 0.2, dim: ok, info: "user_id 파티션 하나에 몇 KB짜리 파일 하나" }));
          const ans = (lines, tone) => tag("ans", [10.6, 8.7, 0.1], lines, { tone });
          const wrong = (id, n, info, mat) => [
            { t: "doc", id, x: 3.7, y: 3.9, w: 1.6, d: 1.2, h: 0.4, mat, info },
            tag(id, [4.5, 4.5, 0.45], [n]),
            link("x-bad", [4.5, 4.5, 0.45], [8.6, 1.4, 1.05], { kind: "claim", lift: 0.5 }),
            ans(opt.say, "warn")];
          return [...ground,
            ...svc("x-ath", 0.8, 7.0, 1.8, 1.6, 1.0, "Athena", { info: "Athena: 날짜 범위 조회, 사용자 조회, user_id 조인" }),
            ...svc("x-s3", 7.6, 0.4, 2.0, 2.0, 1.0, ["S3 클릭 로그", k === "finer" ? "user_id × hour 파티션" : "user_id 파티션"], { kind: "bucket", tone: "warn", dim: ok, info: "S3 클릭 로그: user_id로 파티셔닝해 파티션이 수백만 개, 파일마다 몇 KB" }),
            ...tiny(k === "finer" ? 12 : 8),
            link("x-q", [1.7, 7.8, 1.1], [8.6, 1.4, 1.05], { kind: "ask", lift: 0.8, dim: ok }),
            ...(ok ? [
              ...[[4.81, 7.69], [6.25, 6.25], [7.69, 4.81]].map(([cx, cy], i) => ({ t: "doc", id: "x-d" + i, x: cx - 0.8, y: cy - 0.6, w: 1.6, d: 1.2, h: 0.3, mat: i === 2 ? "m-subject" : undefined, info: `dt 파티션 ${i + 1}: 날짜 범위 조건에 맞는 경로만 읽음` })),
              ...[[7.61, 6.89], [8.33, 6.17], [9.05, 5.45], [9.78, 4.72]].map(([cx, cy], i) => ({ t: "doc", id: "x-b" + i, x: cx - 0.35, y: cy - 0.3, w: 0.7, d: 0.6, h: 0.3, mat: "m-lb", info: `user_id 버킷 ${i}: 고정 개수 파일 중 하나. 128MB 이상으로 합침` })),
              link("x-g", [1.7, 7.8, 1.1], [7.69, 4.81, 0.35], { kind: "ask", lift: 0.6 }),
              ans(["dt 파티션 + user_id 버킷"], "good")]
            : k === "proj" ? wrong("x-r", "파티션 프로젝션", "프로젝션: 파티션 등록을 없앰. 파티션 수 · 파일 크기는 그대로")
            : k === "gzip" ? wrong("x-z", "GZIP 압축", "GZIP: 압축만 함. 파일 수는 그대로, 단일 파일은 분할 불가", "m-lc")
            : k === "finer" ? [ans(opt.say, "warn")]
            : [ans(["어떻게 다시 나눌까?"], "accent")])];
        } },
    ],
  });
})();
