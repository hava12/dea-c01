/* Task 3.2 데이터 분석 (도메인 3 · Skill 3.2.1~3.2.6)
 * 근거: 학습서(book.html) 3장 Task 3.2, 시험 직전 총정리 도메인 3 표. 수치는 2026-12 기준
 *   (Quick Sight 이름: QuickSight → Amazon Quick Suite의 Quick Sight(2025년 10월) → AWS Quick Sight(2026년 11월), 기능과 API는 그대로).
 * 그림 좌표: x 0~15.4(오른쪽 아래), y 0~10.6(왼쪽 아래). 원천은 왼쪽 위, 결과는 오른쪽 아래. */
(() => {
  const T = "Task 3.2 · 데이터 분석";
  const { svc, link, tag, flat, person } = W;
  const ground = W.ground();
  const MAP_FLOWS = ["lake-dw", "lake-query"];
  // 데이터 지도 + Redshift · Athena · 분석가 자리에 직접 단 이름표(문제는 warn, 정리는 good)
  const mapTags = (tone, dw, query, analyst) => [...W.map({ focus: ["dw", "query", "analyst"], flows: MAP_FLOWS, tags: false }),
    tag("t-dw", W.TOP("dw", 0.05), dw, { tone }),
    tag("t-query", W.TOP("query", 0.05), query, { tone: tone === "warn" ? "accent" : tone }),
    tag("t-an", [14.0, 8.6, 1.9], analyst, { tone, side: "right" })];

  // ── 중복 제거 그림: 주문마다 여러 행 → 순위 매기기 관문 → 남는 행 (실전 디테일 ①과 시험 문제) ──
  // keep: 결과에 남는 행. all(5행 그대로) · id(주문번호·시각만) · new(최신) · old(가장 오래된)
  const ROWS = [ // [주문, 버전 순서(0이 가장 오래됨), 최신 여부]
    { id: "r1a", p: 0, x: 2.4, v: 0 }, { id: "r1b", p: 0, x: 3.8, v: 1 }, { id: "r1c", p: 0, x: 5.2, v: 2, last: true },
    { id: "r2a", p: 1, x: 2.4, v: 0 }, { id: "r2b", p: 1, x: 3.8, v: 1, last: true },
  ];
  const PY = [1.4, 4.2]; // 주문 101 · 102 칸의 가운데 y
  const dedupe = (o = {}) => {
    const keep = o.keep || "new";
    const out = keep === "none" ? [] : keep === "all" ? ROWS : ROWS.filter((r) => (keep === "old" ? r.v === 0 : r.last));
    return [
      ...ground,
      ...PY.flatMap((y, i) => [
        flat("part" + i, 0.6, y - 0.8, 6.0, 1.6, "region", `order_id ${101 + i}: 상태가 바뀔 때마다 새 행이 쌓인 칸(PARTITION BY order_id)`),
        tag("part" + i, [0.8, y - 0.6, 0.1], [`order_id ${101 + i} · ${i ? 2 : 3}행`]),
      ]),
      ...ROWS.map((r) => ({ t: "doc", id: r.id, x: r.x, y: PY[r.p] - 0.4, w: 0.9, d: 0.8, h: r.last ? 0.6 : 0.4, mat: r.last ? "m-subject" : undefined,
        info: r.last ? "가장 최근 updated_at 행: 지금 상태" : "예전 updated_at 행: 지난 상태" })),
      { t: "gate", id: "rank", from: [7.6, 0.4], to: [7.6, 5.2], warn: o.bad, info: "순위 매기기: 주문 칸마다 updated_at 순서로 번호를 붙이고 1번만 남김" },
      tag("rank", [7.6, 0.4, 1.3], o.gate || ["ROW_NUMBER() 최신순", "rn = 1만 남김"], { tone: o.bad ? "warn" : o.good ? "good" : "paper" }),
      ...PY.map((y, i) => link("pl" + i, [6.4, y, 0.1], [7.4, y, 0.6], { flow: true, lift: 0.3 })),
      { t: "slab", id: "out", x: 9.8, y: 1.0, w: 4.6, d: 3.6, h: 0.14, mat: o.bad ? "m-lc" : "m-subject", info: "결과 테이블: 주문마다 남은 행" },
      ...out.map((r, i) => ({ t: "doc", id: "o-" + r.id, x: 10.2 + (i % 3) * 1.4, y: 1.4 + Math.floor(i / 3) * 1.6, w: 0.9, d: 0.8, h: keep === "id" ? 0.15 : r.last ? 0.6 : 0.4, z: 0.14,
        mat: keep === "id" ? undefined : r.last ? "m-subject" : undefined, info: keep === "id" ? "order_id · updated_at 두 컬럼만 남은 행" : "결과에 남은 행" })),
      link("po", [7.8, 2.8, 0.6], [11.0, 2.4, 0.2], { flow: true, lift: 0.5 }),
      tag("out", [12.1, 4.4, 0.2], o.say || ["주문마다 최신 1행"], { tone: o.bad ? "warn" : o.good ? "good" : o.ask ? "accent" : "paper" }),
    ];
  };

  // ── 패널 ──────────────────────────────────────────────────────────
  const table = (head, rows) => `<div class="scroll"><table><thead><tr>${head.map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
  const list = (items) => `<ul>${items.map((x) => `<li>${x}</li>`).join("")}</ul>`;

  const P_TOOLS = table(["하고 싶은 일", "도구"], [
    ["S3 데이터를 SQL로 바로 조회 · 중복과 null 확인", "Athena"],
    ["클러스터 없이 PySpark로 대화형 탐색", "Athena for Apache Spark(노트북)"],
    ["분포 · 결측치를 화면으로 확인", "Glue DataBrew 프로필"],
    ["BI 대시보드 · 사용자별 다른 행", "AWS Quick Sight(SPICE, 행 수준 보안)"],
    ["여러 원본의 운영 지표를 한 화면에", "Amazon Managed Grafana"],
    ["레코드 하나씩 검증", "Lambda"],
    ["탐색적 정제 · ML용 데이터 준비", "Jupyter 노트북, SageMaker Data Wrangler"],
  ]);
  const P_AGG = `<pre>-- 지역 · 상품별 합계에 소계 · 총계 행까지
SELECT region, product, SUM(amount)
FROM sales
GROUP BY ROLLUP (region, product);

-- 고유 사용자 수 근사치 (대용량에서 빠름)
SELECT approx_distinct(user_id) FROM events;            -- Athena
SELECT APPROXIMATE COUNT(DISTINCT user_id) FROM events; -- Redshift

-- 자주 쓰는 집계를 이름으로 저장
CREATE VIEW monthly_sales AS
SELECT date_trunc('month', sale_date) AS month, SUM(amount) AS total
FROM sales GROUP BY 1;</pre>${list(["집계: SUM · COUNT · AVG로 여러 행을 값 하나로", "그룹: GROUP BY로 기준별 집계. ROLLUP · CUBE는 소계 · 총계까지", "GROUPING SETS · ROLLUP · CUBE로 여러 단위 집계를 한 번에"])}`;
  const P_MA = `<pre>-- 일별 매출 + 7일 이동 평균 (윈도 함수)
SELECT sale_date,
       SUM(amount) AS daily_sales,
       AVG(SUM(amount)) OVER (
         ORDER BY sale_date
         ROWS BETWEEN 6 PRECEDING AND CURRENT ROW
       ) AS moving_avg_7d
FROM sales
GROUP BY sale_date;</pre>${list(["창(window) = 앞의 6행 + 현재 행 = 7행", "GROUP BY로 일별 합계를 만든 뒤 그 합계 위에서 평균", "전일 대비 변화량은 LAG: total - LAG(total) OVER (ORDER BY sale_date)"])}`;
  const P_PIVOT = `<pre>-- 피벗: 지역별 행을 열로 (조건부 집계, Athena · Redshift 공통)
SELECT product,
       SUM(CASE WHEN region = 'seoul' THEN amount END) AS seoul,
       SUM(CASE WHEN region = 'busan' THEN amount END) AS busan
FROM sales
GROUP BY product;</pre>${list(["Athena: 조건부 집계(CASE WHEN)로 피벗", "Redshift: PIVOT · UNPIVOT 구문도 지원"])}`;
  const P_QS = table(["기능", "하는 일", "이럴 때"], [
    ["SPICE", "인메모리 엔진에 데이터를 올려 조회. 예약 새로 고침 · 증분 새로 고침", "대시보드를 빠르게, 원천 부하는 줄이기"],
    ["직접 쿼리(Direct Query)", "열 때마다 원천에 쿼리", "실시간 데이터가 꼭 필요할 때"],
    ["행 수준 보안(RLS)", "데이터셋 규칙으로 사용자 · 그룹마다 보이는 행 제한", "대시보드 하나를 여러 사람이 다르게 봄"],
    ["열 수준 보안(CLS)", "사용자마다 보이는 컬럼 제한", "민감한 컬럼 숨기기"],
    ["ML 인사이트", "이상 탐지, 예측", "숫자가 평소와 다를 때 자동으로 짚기"],
    ["대시보드 임베딩", "다른 앱 화면 안에 대시보드를 넣음", "사내 포털 · 고객용 화면"],
  ]);
  const P_SPARK = list([
    "노트북에서 PySpark 세션을 바로 시작. 클러스터 생성 · 크기 조정 · 종료가 없음",
    "과금은 DPU 시간 단위",
    "SQL로 어려운 탐색 · 변환을 대화형으로",
    "같은 일을 EMR 클러스터로 하면 클러스터 관리와 켜 둔 시간의 비용이 생김",
  ]);
  const P_SRV = table(["서비스", "프로비저닝", "서버리스 · 온디맨드", "고르는 기준"], [
    ["Redshift", "RA3 클러스터", "Redshift Serverless(RPU)", "꾸준한 고사용량은 프로비저닝, 간헐적이면 서버리스"],
    ["EMR", "EMR on EC2", "EMR Serverless", "세밀한 튜닝 · 특수 설정은 EC2, 운영 최소는 Serverless"],
    ["MSK", "MSK 프로비저닝", "MSK Serverless", "브로커 설정 제어가 필요하면 프로비저닝"],
    ["Kinesis Data Streams", "Provisioned 샤드", "On-demand", "트래픽 예측이 되면 Provisioned가 쌈"],
    ["DynamoDB", "프로비저닝 + 오토 스케일링", "온디맨드", "급변 · 예측 불가는 온디맨드"],
    ["Aurora", "프로비저닝 인스턴스", "Aurora Serverless v2", "부하 변동이 크면 Serverless v2"],
  ]) + "<p>프로비저닝: 꾸준한 고사용량에 단가가 싸고 성능 예측 가능, 놀 때도 비용 발생. 서버리스: 관리 없음, 쓴 만큼 과금</p>";
  const P_D1 = `<pre>-- 중복 제거: 키마다 최신 1건만 남기기
SELECT * FROM (
  SELECT *, ROW_NUMBER() OVER (PARTITION BY order_id ORDER BY updated_at DESC) AS rn
  FROM orders_raw
) WHERE rn = 1;

-- 전일 대비 변화량 (LAG)
SELECT sale_date, total,
       total - LAG(total) OVER (ORDER BY sale_date) AS diff
FROM daily_sales;</pre>${table(["묶음", "함수", "기억할 점"], [
    ["순위", "ROW_NUMBER", "동점에도 1, 2, 3… 번호가 하나씩. 중복 제거에 씀"],
    ["순위", "RANK · DENSE_RANK", "동점 처리 차이: RANK는 동점 뒤 번호를 건너뜀, DENSE_RANK는 안 건너뜀"],
    ["순위", "NTILE", "행을 N개 구간으로 나눔"],
    ["이전 · 다음 행", "LAG · LEAD", "전일 대비 · 다음 값 비교"],
    ["배열 · JSON", "UNNEST, json_extract · json_extract_scalar", "Athena. Redshift는 SUPER 타입 + PartiQL"],
    ["피벗", "CASE WHEN 조건부 집계 / PIVOT · UNPIVOT", "Athena는 CASE WHEN, Redshift는 PIVOT 구문도"],
    ["여러 단위 집계", "GROUPING SETS · ROLLUP · CUBE", "소계 · 총계를 한 번에"],
    ["근사 집계", "approx_distinct / APPROXIMATE COUNT(DISTINCT)", "Athena / Redshift. 대용량에서 빠름"],
  ])}`;
  const P_RECAP = table(["문제에 이런 말이 나오면", "정답", "헷갈리는 오답"], [
    ["서버리스 PySpark 대화형 탐색", "Athena for Apache Spark 노트북", "EMR 클러스터"],
    ["BI 대시보드를 빠르게, 원천 부하는 줄이기", "Quick Sight SPICE", "직접 쿼리"],
    ["실시간 데이터가 꼭 보여야 하는 대시보드", "직접 쿼리(Direct Query)", "-"],
    ["사용자마다 다른 행만 보이는 대시보드", "Quick Sight 행 수준 보안", "대시보드 복사"],
    ["간헐적 분석, 상시 클러스터 비용이 아까움", "Redshift Serverless", "예약 인스턴스"],
    ["최근 7일 이동 평균", "ROWS BETWEEN 6 PRECEDING AND CURRENT ROW", "7 PRECEDING(8행이 됨)"],
    ["키마다 최신 1건만", "ROW_NUMBER() ... DESC, rn = 1", "SELECT DISTINCT"],
    ["전일 대비 변화량", "LAG", "-"],
    ["소계 · 총계를 한 번에", "ROLLUP · CUBE · GROUPING SETS", "-"],
    ["대용량 고유 사용자 수를 빠르게", "approx_distinct · APPROXIMATE COUNT(DISTINCT)", "-"],
    ["행을 열로 펼치기", "CASE WHEN 조건부 집계, Redshift PIVOT", "-"],
    ["운영 지표를 한 화면에", "Amazon Managed Grafana", "-"],
    ["분석가가 분포 · 결측치를 화면으로", "DataBrew 프로필", "-"],
  ]);

  // ── 시험 문제(보기마다 결과 테이블이 바뀜) ──────────────────────────────
  const EXAM = [
    { v: "① SELECT DISTINCT * 로 같은 행을 없앤다", ok: false, go: 9, why: "상태 · updated_at이 달라 행마다 내용이 다름. DISTINCT는 완전히 같은 행만 없애므로 5행이 그대로 남음",
      fx: { keep: "all", bad: true, gate: ["SELECT DISTINCT *"], say: ["5행 그대로 · 내용이 다 다름"] } },
    { v: "② SELECT order_id, MAX(updated_at) ... GROUP BY order_id 로 집계한다", ok: false, go: 2, why: "주문번호와 최근 시각만 남고 status · amount가 빠짐. 원래 행을 다시 조인해야 해서 요구를 그대로 채우지 못함",
      fx: { keep: "id", bad: true, gate: ["MAX(updated_at)", "GROUP BY order_id"], say: ["주문번호 · 시각만 남음"] } },
    { v: "③ ROW_NUMBER() OVER (PARTITION BY order_id ORDER BY updated_at DESC)로 번호를 매기고 1번만 남긴다", ok: true, why: "정답. 주문 칸마다 최신순으로 1, 2, 3… 번호를 붙이고 rn = 1만 남기면 주문마다 최신 행 전체가 남음",
      fx: { keep: "new", good: true, say: ["주문마다 최신 1행"] } },
    { v: "④ RANK() OVER (PARTITION BY order_id ORDER BY updated_at)로 1위만 남긴다", ok: false, go: 9, why: "오름차순이라 1위가 가장 오래된 행임. 처음 상태가 남음. 최신을 남기려면 DESC가 필요함",
      fx: { keep: "old", bad: true, gate: ["RANK() 오래된순", "1위만 남김"], say: ["가장 오래된 행이 남음"] } },
  ];

  Course.lesson({
    id: "d3-2", unit: "d3", order: 2, minutes: 22,
    title: "3.2 데이터 분석",
    summary: "분석 도구를 고르고, 집계 · 이동 평균 · 피벗 · 중복 제거 SQL을 쓰고, Quick Sight SPICE · 행 수준 보안, Athena for Apache Spark, 프로비저닝과 서버리스의 비용 차이를 가림",
    legend: ["남색 점 = 데이터 흐름", "회색 점선 = 실행 지시", "빨간 선 = 실패·위험", "관문 = 거르기·순위", "서비스·관문을 누르면 설명이 나옴"],
    foot: "근거: AWS DEA-C01 시험 가이드 Task 3.2, 학습서 3장. 수치는 2026-12 기준",
    steps: [
      { short: "문제", chapter: "problem", title: "매장 매출 대시보드가 느리고 비쌈",
        body: ["전국 매장 매출을 Redshift에 모아 분석팀이 대시보드를 운영함",
               "요구와 불만이 동시에 들어옴",
               ["대시보드를 열 때마다 Redshift에 무거운 쿼리가 가서 다른 작업까지 느려짐", "점장 120명이 같은 대시보드를 보는데, 각자 자기 매장 숫자만 봐야 함", "일별 매출이 들쭉날쭉해 최근 7일 이동 평균으로 추세를 보고 싶음", "데이터 과학자는 클러스터 없이 PySpark로 S3를 탐색하고 싶어 함", "분석은 하루 몇 시간뿐인데 클러스터는 24시간 켜져 있음"],
               "Task 3.2는 이런 분석 요구에 맞는 도구 · SQL · 과금 방식을 고르는 문제임"],
        callout: { kind: "insight", text: "분석 문제의 정답은 대개 기능 하나임. 부하는 SPICE, 사람마다 다른 행은 행 수준 보안, 간헐적 사용은 서버리스" },
        changes: ["+ 데이터 지도: Redshift · Athena · 분석가", "! 요구 다섯"],
        scene: mapTags("warn", ["Redshift", "대시보드 쿼리 · 24시간 켜 둠"], ["Athena", "PySpark도 하고 싶음"], ["점장 120명", "내 매장 숫자만"]) },

      { short: "분석 도구", chapter: "concept", title: "분석 도구 고르기",
        body: ["같은 S3 데이터라도 하려는 일에 따라 도구가 다름",
               ["SQL로 바로 조회, 중복 · null 확인: Athena", "클러스터 없이 PySpark로 대화형 탐색: Athena for Apache Spark", "분포 · 결측치를 화면으로: Glue DataBrew 프로필", "BI 대시보드: AWS Quick Sight(옛 이름 QuickSight)"],
               "그 밖의 도구",
               ["Amazon Managed Grafana: 여러 원본의 운영 지표 대시보드", "Lambda: 레코드 하나씩 검증", "Jupyter 노트북, SageMaker Data Wrangler: 탐색적 정제"]],
        callout: { kind: "tip", text: "‘운영 지표를 한 화면에’면 Managed Grafana, ‘비즈니스 대시보드 · 사용자별 행’이면 Quick Sight" },
        changes: ["+ S3 데이터 레이크", "+ 도구 넷: Athena · Athena Spark · DataBrew · Quick Sight", "+ 분석가"],
        panel: { title: "분석 도구 고르기", html: P_TOOLS },
        scene: [...ground,
          { t: "slab", id: "lake", x: 0.4, y: 0.6, w: 3.6, d: 4.0, h: 0.14, mat: "m-subject", info: "S3 데이터 레이크: 분석할 원본 파일" },
          tag("lake", [2.2, 2.6, 0.2], ["S3 데이터 레이크"]),
          ...svc("ath", 6.8, 0.6, 1.8, 1.6, 1.2, "Athena · SQL 조회", { info: "Athena: S3를 SQL로 바로 조회. 중복 · null 확인, 집계" }),
          ...svc("spk", 10.6, 1.2, 1.8, 1.6, 1.2, "Athena for Apache Spark", { sub: "노트북 · PySpark", info: "Athena for Apache Spark: 노트북에서 PySpark 세션을 바로 시작. 클러스터 관리 없음" }),
          ...svc("brew", 6.6, 6.4, 1.8, 1.6, 1.2, "DataBrew · 프로필", { info: "DataBrew 프로필: 컬럼별 분포 · 결측치 · 고유값을 화면으로 확인" }),
          ...svc("qs", 10.6, 6.8, 1.8, 1.6, 1.2, "Quick Sight · 대시보드", { info: "AWS Quick Sight: BI 대시보드. SPICE · 행 수준 보안 · ML 인사이트" }),
          link("l1", [2.2, 2.6, 0.2], [7.7, 1.4, 1.3], { flow: true, lift: 0.6 }),
          link("l2", [2.2, 2.6, 0.2], [11.5, 2.0, 1.3], { flow: true, lift: 1.0 }),
          link("l3", [2.2, 2.6, 0.2], [7.5, 7.2, 1.3], { flow: true, lift: 0.6 }),
          link("l4", [7.7, 1.4, 1.3], [11.5, 7.6, 1.3], { kind: "ask", lift: 0.8 }),
          person("an", 3.4, 8.4, ["분석가"], { mat: "p-a", info: "분석가: 하려는 일에 맞는 도구를 고름" })] },

      { short: "집계", chapter: "concept", title: "집계: GROUP BY · ROLLUP · 근사 집계",
        body: ["집계: SUM · COUNT · AVG로 여러 행을 값 하나로 만듦",
               "GROUP BY: 지역 · 상품처럼 기준별로 나눠 집계",
               "ROLLUP · CUBE: 소계 · 총계 행까지 한 번에 만듦. GROUPING SETS로 여러 단위를 한 쿼리에",
               "대용량 고유 수는 근사 함수",
               ["Athena: approx_distinct(user_id)", "Redshift: APPROXIMATE COUNT(DISTINCT user_id)"],
               "자주 쓰는 집계는 뷰(CREATE VIEW)로 저장해 여럿이 같은 정의를 씀"],
        callout: { kind: "tip", text: "‘정확한 값보다 빠른 고유 사용자 수’면 근사 함수. 오차가 조금 있어도 대용량에서 훨씬 빠름" },
        changes: ["+ 지역별 주문 행 셋", "+ 지역별 합계 기둥", "+ ROLLUP 총계"],
        panel: { title: "집계 SQL", html: P_AGG },
        scene: [...ground,
          ...[["서울", 1.0, 2.2], ["부산", 3.6, 1.3], ["제주", 6.2, 0.5]].flatMap(([name, y, h], i) => [
            flat("lane" + i, 0.6, y - 0.7, 7.8, 1.4, "stream", `${name} 매출 행: 주문마다 한 행`),
            tag("lane" + i, [0.8, y, 0.1], [name]),
            ...[2.2, 3.8, 5.4].map((x, j) => ({ t: "doc", id: `d${i}${j}`, x, y: y - 0.4, w: 0.9, d: 0.8, h: 0.35, info: `${name} 주문 행` })),
            { t: "box", id: "sum" + i, x: 9.2, y: y - 0.7, w: 1.4, d: 1.4, h, mat: "m-subject", info: `${name} 합계: GROUP BY region으로 묶어 SUM` },
            link("ls" + i, [7.0, y, 0.2], [9.2, y, h * 0.6], { flow: true, lift: 0.3 }),
          ]),
          tag("gb", [9.9, 3.6, 1.35], ["GROUP BY · 지역별 SUM"], { tone: "accent" }),
          { t: "box", id: "tot", x: 12.8, y: 6.8, w: 1.6, d: 1.6, h: 3.4, mat: "m-la", info: "ROLLUP이 더해 주는 총계 행: 지역 합계를 다시 합친 값" },
          tag("tot", [13.6, 7.6, 3.45], ["ROLLUP · 총계 행 추가"]),
          ...[1.0, 3.6, 6.2].map((y, i) => link("lt" + i, [10.6, y, 0.4], [12.8, 7.6, 1.6], { kind: "ask", lift: 0.6 }))] },

      { short: "이동 평균", chapter: "technique", title: "이동 평균: 윈도 함수로 최근 7일",
        body: ["이동 평균: 최근 N개 행의 평균. 들쭉날쭉한 일별 값을 부드럽게 봄",
               "윈도 함수로 씀",
               ["AVG(SUM(amount)) OVER (ORDER BY sale_date ROWS BETWEEN 6 PRECEDING AND CURRENT ROW)", "앞의 6행 + 현재 행 = 7행", "GROUP BY sale_date로 일별 합계를 만든 뒤 그 합계 위에서 평균"],
               "창은 하루씩 밀리며 날마다 새 평균을 냄",
               "전일 대비 변화량은 LAG로 바로 앞 행과 뺌"],
        callout: { kind: "warn", text: "7일이면 6 PRECEDING. 7 PRECEDING이라 쓰면 현재 행까지 8행이 됨" },
        changes: ["+ 일별 매출 기둥 10개", "+ 7행짜리 창", "+ 7일 평균 판"],
        panel: { title: "이동 평균 SQL", html: P_MA },
        ox: { q: "최근 7일 이동 평균은 ROWS BETWEEN 7 PRECEDING AND CURRENT ROW로 쓴다", a: false, why: "현재 행도 창에 들어가므로 앞의 6행이면 됨. 7 PRECEDING은 8행 평균" },
        scene: [...ground,
          ...[1.2, 2.0, 1.4, 2.6, 1.8, 1.0, 2.2, 3.0, 1.6, 2.4].map((h, i) => ({ t: "box", id: "day" + i, x: 1.0 + i * 1.35, y: 3.0, w: 0.9, d: 0.9, h,
            mat: i === 9 ? "m-subject" : undefined, dim: i < 3, info: `${i + 1}일째 일별 매출: SUM(amount)` })),
          flat("win", 4.85, 2.6, 9.4, 1.7, "cool", "창(window): 앞의 6행 + 현재 행. 날마다 하루씩 밀림"),
          { t: "box", id: "avg", x: 4.85, y: 1.8, w: 9.4, d: 0.5, h: 2.09, mat: "m-la", info: "7일 평균: 창 안 7행의 평균. 막대들의 들쭉날쭉함이 펴짐" },
          tag("avg", [4.85, 2.05, 2.1], ["7일 평균"], { tone: "accent" }),
          tag("win", [4.85, 3.45, 0.1], ["ROWS BETWEEN 6 PRECEDING", "AND CURRENT ROW"]),
          tag("day9", [13.6, 3.45, 2.45], ["오늘 = CURRENT ROW"])] },

      { short: "피벗", chapter: "technique", title: "피벗: 행을 열로 펼치기",
        body: ["피벗: 지역처럼 행에 있는 값을 열로 펼침",
               ["긴 표: (상품, 지역, 금액)이 행마다 하나", "넓은 표: 상품 한 행에 서울 · 부산 열이 나란히"],
               "Athena: 조건부 집계로 피벗",
               ["SUM(CASE WHEN region = 'seoul' THEN amount END) AS seoul", "지역마다 이런 열을 하나씩, 그리고 GROUP BY product"],
               "Redshift: PIVOT · UNPIVOT 구문도 지원"],
        callout: { kind: "tip", text: "‘Athena에서 행을 열로’면 CASE WHEN 조건부 집계. PIVOT 구문은 Redshift 쪽 보기임" },
        changes: ["+ 긴 표: 지역이 행", "+ 넓은 표: 지역이 열"],
        panel: { title: "피벗 SQL", html: P_PIVOT },
        scene: [...ground,
          ...[0, 1, 2, 3, 4, 5].map((i) => ({ t: "slab", id: "long" + i, x: 1.0, y: 0.6 + i * 1.0, w: 2.0, d: 0.8, h: 0.12, mat: i % 2 ? "m-lb" : "m-la",
            info: i % 2 ? "부산 행: (상품, busan, 금액)" : "서울 행: (상품, seoul, 금액)" })),
          tag("long0", [2.0, 0.6, 0.2], ["긴 표 · 지역이 행"]),
          ...[0, 1, 2].flatMap((r) => [
            { t: "box", id: `ws${r}`, x: 9.0, y: 1.6 + r * 1.0, w: 1.6, d: 0.8, h: 0.3 + r * 0.2, mat: "m-la", info: "seoul 열: SUM(CASE WHEN region = 'seoul' THEN amount END)" },
            { t: "box", id: `wb${r}`, x: 11.0, y: 1.6 + r * 1.0, w: 1.6, d: 0.8, h: 0.5 - r * 0.1, mat: "m-lb", info: "busan 열: SUM(CASE WHEN region = 'busan' THEN amount END)" },
          ]),
          tag("ws0", [11.6, 1.2, 0.4], ["넓은 표 · 지역이 열", "Redshift는 PIVOT 구문도"]),
          link("pv", [3.0, 3.4, 0.2], [9.0, 3.0, 0.3], { flow: true, lift: 1.0, label: "SUM(CASE WHEN) · Athena" })] },

      { short: "SPICE", chapter: "concept", title: "Quick Sight SPICE: 원천 대신 메모리에서",
        body: ["AWS Quick Sight(옛 이름 QuickSight): BI 대시보드 서비스",
               "SPICE: 인메모리 엔진",
               ["데이터셋을 SPICE에 올려 두면 대시보드 조회는 SPICE가 처리함", "원천(Redshift)은 새로 고침 때만 쿼리를 받음", "예약 새로 고침, 증분 새로 고침 지원"],
               "직접 쿼리(Direct Query): 대시보드를 열 때마다 원천에 쿼리함. 실시간이 꼭 필요할 때만 씀"],
        callout: { kind: "tip", text: "‘대시보드를 빠르게, 원천 부하는 줄이기’면 SPICE. ‘실시간 데이터가 보여야 함’이면 직접 쿼리" },
        changes: ["+ Redshift → SPICE → 대시보드 → 점장들", "! 직접 쿼리: 열 때마다 원천 조회"],
        panel: { title: "Quick Sight 기능", html: P_QS },
        ox: { q: "Quick Sight 데이터셋을 직접 쿼리(Direct Query)로 바꾸면 원천 DB 부하가 줄어든다", a: false, why: "직접 쿼리는 대시보드를 열 때마다 원천에 쿼리해 부하가 오히려 커짐. 부하를 줄이는 쪽은 SPICE" },
        scene: [...ground,
          ...svc("rs", 0.6, 1.0, 2.0, 2.0, 2.0, "Redshift · 원천", { info: "Redshift: 매출 원천. SPICE를 쓰면 새로 고침 때만 쿼리를 받음" }),
          ...svc("spice", 6.0, 1.4, 2.2, 2.0, 1.4, "SPICE · 인메모리", { kind: "db", sub: "예약 새로 고침 · 증분", mat: "m-subject", tone: "accent", info: "SPICE: 데이터셋을 메모리에 올려 둠. 대시보드 조회는 여기서 처리" }),
          link("refresh", [1.6, 2.0, 2.1], [7.1, 2.4, 1.5], { flow: true, lift: 0.6 }),
          ...svc("dash", 11.0, 1.8, 2.0, 1.6, 1.2, "Quick Sight 대시보드", { info: "대시보드: SPICE에서 바로 읽어 빠르게 뜸" }),
          link("sd", [7.1, 2.4, 1.5], [12.0, 2.6, 1.3], { flow: true, lift: 0.6 }),
          link("dq", [12.0, 2.6, 1.3], [1.6, 2.0, 2.1], { kind: "claim", lift: 2.8, label: "직접 쿼리 · 매번 원천 조회" }),
          person("m1", 12.4, 6.4, ["점장 120명"], { mat: "p-a", info: "점장들: 같은 대시보드를 동시에 염" }),
          person("m2", 13.4, 7.2, null, { mat: "p-a" }), person("m3", 14.4, 8.0, null, { mat: "p-a" }),
          link("dm", [12.0, 2.6, 1.3], [12.6, 6.4, 1.6], { kind: "ask", lift: 0.4 })] },

      { short: "행 수준 보안", chapter: "concept", title: "행 수준 보안: 대시보드 하나, 보이는 행은 사람마다",
        body: ["행 수준 보안(RLS): 데이터셋 규칙으로 사용자 · 그룹마다 볼 수 있는 값을 정함",
               ["규칙 예: 서울 점장 → region = 서울, 부산 점장 → region = 부산", "같은 대시보드를 열어도 사람마다 다른 행이 보임"],
               "열 수준 보안(CLS): 사용자마다 보이는 컬럼을 제한",
               "Redshift 안에서도 RLS 정책과 동적 데이터 마스킹으로 행 · 값을 제한할 수 있음(Task 4.2)"],
        callout: { kind: "warn", text: "매장마다 대시보드를 복사하는 보기는 오답. 화면이 늘수록 수정 · 관리가 감당이 안 됨" },
        changes: ["+ SPICE 데이터셋 · RLS 규칙", "+ 관문: 행 수준 보안", "+ 점장 둘: 보이는 행이 다름"],
        panel: { title: "Quick Sight 기능", html: P_QS },
        ox: { q: "점장마다 자기 매장만 보게 하려면 매장 수만큼 대시보드를 복사해 각각 필터를 거는 것이 알맞다", a: false, why: "행 수준 보안 규칙 하나로 같은 대시보드에서 사람마다 다른 행을 보여줌. 복사본은 관리 부담이 큼" },
        scene: [...ground,
          ...svc("ds", 0.6, 2.4, 2.0, 2.0, 1.2, "SPICE 데이터셋", { kind: "db", info: "데이터셋: 전국 매출 행이 모두 들어 있음" }),
          ...svc("rule", 0.8, 6.4, 1.8, 1.4, 0.5, "RLS 규칙 · 사용자별 매장", { kind: "catalog", info: "규칙 데이터셋: 사용자 · 그룹마다 볼 수 있는 region 값을 적음" }),
          flat("lane", 2.8, 2.9, 7.6, 1.0, "stream", "대시보드로 가는 길: 규칙에 맞는 행만 지나감"),
          { t: "gate", id: "rls", from: [6.0, 2.9], to: [6.0, 3.9], info: "행 수준 보안: 보는 사람의 규칙에 맞는 행만 통과" },
          tag("rls", [6.0, 3.4, 1.3], ["행 수준 보안(RLS)"], { tone: "accent" }),
          link("rl", [1.7, 7.1, 0.6], [6.0, 3.9, 0.8], { kind: "ask", lift: 0.6 }),
          ...svc("dash", 10.6, 2.4, 2.0, 2.0, 1.2, "Quick Sight 대시보드", { info: "대시보드는 하나. 여는 사람에 따라 행이 다름" }),
          person("ps", 10.6, 8.4, ["서울 점장 · 서울 행만"], { mat: "p-a", info: "서울 점장: region = 서울 행만 보임" }),
          person("pb", 14.0, 7.8, ["부산 점장 · 부산 행만"], { mat: "p-b", info: "부산 점장: region = 부산 행만 보임" }),
          link("d1", [11.6, 3.4, 1.3], [10.6, 8.4, 1.6], { flow: true, lift: 0.4 }),
          link("d2", [11.6, 3.4, 1.3], [14.0, 7.8, 1.6], { flow: true, lift: 0.6 }),
          { t: "runner", kind: "packet", route: [[2.8, 3.4], [10.4, 3.4]], base: "전국 매출 행", gates: [{ at: [6.0, 3.4], label: "보는 사람 매장 행만" }], stop: "end" }] },

      { short: "Spark 노트북", chapter: "concept", title: "Athena for Apache Spark: 클러스터 없는 PySpark",
        body: ["노트북에서 PySpark 세션을 바로 시작함",
               ["클러스터 생성 · 크기 조정 · 종료가 없음", "S3 데이터를 대화형으로 탐색 · 변환"],
               "과금은 DPU 시간 단위",
               "SQL로 하기 어려운 탐색을 코드로 할 때 고름",
               "EMR 클러스터로도 가능하지만 클러스터를 관리하고 켜 둔 시간만큼 비용을 냄"],
        callout: { kind: "tip", text: "‘클러스터 관리 없이’, ‘PySpark로 대화형’이 같이 나오면 Athena for Apache Spark 노트북" },
        changes: ["+ 분석가 → 노트북 → Athena Spark → S3", "+ 흐리게: EMR 클러스터"],
        panel: { title: "Athena for Apache Spark", html: P_SPARK },
        scene: [...ground,
          person("ds", 0.8, 4.0, ["분석가"], { mat: "p-a", info: "데이터 과학자: PySpark 코드로 탐색하고 싶음" }),
          ...svc("nb", 2.8, 1.0, 1.8, 1.4, 0.5, "노트북 · PySpark", { mat: "m-doc", info: "노트북: 셀 단위로 PySpark 코드를 실행하고 결과를 바로 봄" }),
          link("pn", [0.8, 4.0, 1.6], [3.7, 1.7, 0.6], { kind: "ask", lift: 0.5 }),
          ...svc("spk", 8.0, 1.6, 2.2, 2.0, 1.4, "Athena for Apache Spark", { sub: "클러스터 없이 · DPU 시간 과금", mat: "m-subject", tone: "accent", info: "Athena for Apache Spark: 세션을 바로 시작. 쓰는 동안 DPU 시간만 과금" }),
          link("ns", [3.7, 1.7, 0.6], [9.1, 2.6, 1.5], { kind: "ask", lift: 0.6 }),
          { t: "slab", id: "lake", x: 12.0, y: 0.6, w: 3.0, d: 3.0, h: 0.14, mat: "m-subject", info: "S3 데이터 레이크" },
          tag("lake", [13.5, 2.1, 0.2], ["S3 데이터 레이크"]),
          link("sl", [13.5, 2.1, 0.2], [9.5, 2.6, 1.5], { flow: true, lift: 0.6 }),
          ...svc("emr", 6.0, 7.0, 2.4, 2.0, 1.2, "EMR 클러스터 · 상시 비용", { dim: true, info: "EMR 클러스터: 같은 일을 할 수 있지만 클러스터 관리와 켜 둔 시간 비용이 생김" })] },

      { short: "서버리스", chapter: "concept", title: "프로비저닝 vs 서버리스: 놀 때도 내느냐",
        body: ["프로비저닝(Redshift RA3 클러스터, EMR on EC2, MSK 프로비저닝)",
               ["꾸준한 고사용량에 단가가 싸고 성능이 예측 가능", "놀 때도 비용이 나감"],
               "서버리스(Athena, Redshift Serverless, EMR Serverless, Glue)",
               ["관리 없음, 쓴 만큼 과금. Redshift Serverless는 RPU 단위", "사용량이 들쭉날쭉하거나 적을 때 유리"],
               "하루 몇 시간만 분석하면 Redshift Serverless가 맞음"],
        callout: { kind: "warn", text: "예약 인스턴스는 꾸준히 켜 두는 경우의 할인임. 간헐적 사용의 정답이 아님" },
        changes: ["+ 프로비저닝: 24시간 과금 띠", "+ 서버리스: 쓴 시간만 과금"],
        panel: { title: "프로비저닝 vs 서버리스", html: P_SRV },
        ox: { q: "하루 몇 시간만 쓰는 분석 워크로드라면 Redshift 예약 인스턴스로 비용을 줄이는 것이 가장 알맞다", a: false, why: "예약 인스턴스는 상시 운영을 전제로 한 할인임. 간헐적이면 쓴 만큼 내는 Redshift Serverless" },
        scene: [...ground,
          ...svc("prov", 0.6, 1.0, 1.8, 1.8, 1.6, "Redshift 프로비저닝", { info: "프로비저닝 클러스터: 켜 두는 동안 계속 과금" }),
          { t: "slab", id: "bill", x: 2.8, y: 1.2, w: 12.0, d: 1.4, h: 0.3, mat: "m-lc", info: "과금 시간: 0시부터 24시까지 계속" },
          tag("bill", [8.8, 1.9, 0.35], ["24시간 내내 과금"], { tone: "warn" }),
          ...svc("sls", 0.6, 6.0, 1.8, 1.8, 1.6, "Redshift Serverless", { info: "Redshift Serverless: 쿼리가 도는 동안 RPU 단위로 과금" }),
          { t: "slab", id: "use1", x: 4.4, y: 6.2, w: 2.0, d: 1.4, h: 0.3, mat: "m-lb", info: "오전 보고 쿼리: 이 시간만 과금" },
          { t: "slab", id: "use2", x: 10.0, y: 6.2, w: 1.6, d: 1.4, h: 0.3, mat: "m-lb", info: "오후 분석 쿼리: 이 시간만 과금" },
          tag("use1", [5.4, 6.9, 0.35], ["쓸 때만 RPU 과금"], { tone: "good" }),
          flat("axis", 2.8, 4.5, 12.0, 0.4, "road", "하루 24시간"),
          tag("t0", [3.2, 4.7, 0.1], ["0시"]), tag("t24", [14.6, 4.7, 0.1], ["24시"])] },

      { short: "디테일 ①", chapter: "detail", title: "실전 디테일 ① 분석 SQL 함수",
        body: ["보기가 SQL로 나오면 함수 하나가 답을 가름",
               "키마다 최신 1건: ROW_NUMBER() OVER (PARTITION BY order_id ORDER BY updated_at DESC) → rn = 1",
               ["PARTITION BY: 주문마다 칸을 나눔", "ORDER BY ... DESC: 최신이 1번", "DISTINCT는 완전히 같은 행만 없애 이 경우엔 소용없음"],
               "순위 함수 차이: ROW_NUMBER는 동점에도 번호가 하나씩, RANK는 동점 뒤 번호를 건너뜀, DENSE_RANK는 안 건너뜀",
               "LAG · LEAD: 이전 · 다음 행. NTILE: N개 구간",
               "배열 · JSON: Athena는 UNNEST, json_extract · json_extract_scalar. Redshift는 SUPER 타입 + PartiQL"],
        callout: { kind: "tip", text: "‘중복 제거, 최신만’이면 ROW_NUMBER + DESC. 오름차순이면 가장 오래된 행이 남음" },
        changes: ["+ 주문 칸 둘: 상태별 행", "+ 관문: ROW_NUMBER · rn = 1", "+ 결과: 주문마다 최신 1행"],
        panel: { title: "분석 SQL 함수", html: P_D1 },
        ox: { q: "주문마다 최신 행 하나만 남기려면 ROW_NUMBER() OVER (PARTITION BY order_id ORDER BY updated_at DESC)로 번호를 매기고 1번만 고른다", a: true, why: "주문 칸마다 최신순으로 번호가 붙어 1번이 최신 행임. 행 전체가 남음" },
        scene: dedupe() },

      { short: "디테일 ②", chapter: "detail", title: "실전 디테일 ② Quick Sight 이름과 기능",
        body: ["이름 변화: QuickSight → Amazon Quick Suite의 Quick Sight(2025년 10월) → AWS Quick Sight(2026년 11월)",
               ["기능과 API는 그대로임", "문제에 어느 이름이 나와도 같은 서비스로 읽음"],
               "SPICE: 증분 새로 고침 지원. 실시간이 필요하면 직접 쿼리",
               "행 수준 보안(데이터셋 규칙), 열 수준 보안",
               "ML 인사이트(이상 탐지, 예측), 대시보드 임베딩"],
        callout: { kind: "insight", text: "옛 이름 QuickSight가 보기에 나와도 오답 신호가 아님. 같은 서비스임" },
        changes: ["+ 이름 길: 2025년 10월 · 2026년 11월", "+ 기능 넷: ML 인사이트 · 임베딩 · 직접 쿼리 · SPICE"],
        panel: { title: "Quick Sight 기능", html: P_QS },
        scene: [...ground, ...W.road("서비스 이름이 바뀐 길: 기능과 API는 그대로"),
          { t: "gate", id: "n1", from: [5.0, 5.6], to: [5.0, 6.8], info: "2025년 10월: Amazon Quick Suite 안의 Quick Sight가 됨" },
          tag("n1", [5.0, 6.2, 1.3], ["2025년 10월", "Amazon Quick Suite 안으로"]),
          { t: "gate", id: "n2", from: [10.0, 5.6], to: [10.0, 6.8], info: "2026년 11월: 이름이 AWS Quick Sight가 됨" },
          tag("n2", [10.0, 6.2, 1.3], ["2026년 11월", "AWS Quick Sight"]),
          ...svc("ml", 2.6, 1.0, 1.8, 1.6, 1.0, "ML 인사이트", { kind: "monitor", sub: "이상 탐지 · 예측", info: "ML 인사이트: 숫자가 평소와 다르면 짚어 주고(이상 탐지), 앞으로의 값을 예측" }),
          ...svc("emb", 8.8, 1.0, 1.8, 1.6, 1.0, "대시보드 임베딩", { info: "대시보드 임베딩: 사내 포털 · 고객용 앱 화면 안에 대시보드를 넣음" }),
          ...svc("dq", 3.4, 8.6, 1.8, 1.4, 1.0, "직접 쿼리 · 실시간", { kind: "query", info: "직접 쿼리(Direct Query): 열 때마다 원천에 쿼리. 실시간이 꼭 필요할 때" }),
          ...svc("sp", 9.4, 8.6, 1.8, 1.4, 1.0, "SPICE 증분 새로 고침", { kind: "db", info: "SPICE: 인메모리 엔진. 바뀐 부분만 새로 고침(증분) 가능" }),
          tag("same", [14.6, 5.8, 0.4], ["기능 · API는 그대로"], { tone: "accent" }),
          { t: "runner", kind: "packet", route: [[0.3, 6.2], [15.0, 6.2]], base: "QuickSight",
            gates: [{ at: [5.0, 6.2], label: "Quick Suite의 Quick Sight" }, { at: [10.0, 6.2], label: "AWS Quick Sight" }], stop: "end" }] },

      { short: "정리", chapter: "recap", title: "정리: 분석은 도구 하나 · 함수 하나를 고르는 일",
        body: ["도구: SQL은 Athena, 클러스터 없는 PySpark는 Athena for Apache Spark, 화면 프로필은 DataBrew, 대시보드는 Quick Sight",
               "SQL: 집계는 GROUP BY · ROLLUP, 이동 평균은 6 PRECEDING, 피벗은 CASE WHEN, 최신 1건은 ROW_NUMBER + DESC",
               "Quick Sight: 부하는 SPICE, 실시간은 직접 쿼리, 사람마다 다른 행은 행 수준 보안",
               "과금: 꾸준하면 프로비저닝, 간헐적이면 서버리스"],
        callout: { kind: "tip", text: "아래 ‘이 내용을 묻는 문제’에서 Task 3.2 문제로 바로 갈 수 있음" },
        topics: [T],
        panel: { title: "시험 직전 표 · 데이터 분석", html: P_RECAP },
        scene: mapTags("good", ["SPICE로 부하 줄임", "Redshift Serverless"], ["Athena for Apache Spark"], ["행 수준 보안"]) },

      { short: "시험 문제", chapter: "exam", title: "주문마다 최신 상태 한 행만",
        body: ["DMS CDC로 쌓인 Athena 테이블 orders_raw에는 주문 하나가 상태가 바뀔 때마다 새 행으로 들어가 있다(컬럼: order_id, status, amount, updated_at). 주문마다 가장 최근 상태의 행 전체만 남긴 테이블을 만들려 한다. 가장 알맞은 쿼리는?"],
        quiz: { options: EXAM, explain: "<p>ROW_NUMBER() OVER (PARTITION BY order_id ORDER BY updated_at DESC)로 주문마다 최신순 번호를 붙이고 rn = 1만 남김. DISTINCT는 내용이 다른 행을 못 없애고, MAX + GROUP BY는 다른 컬럼이 빠지며, 오름차순 RANK는 가장 오래된 행을 남김</p>" },
        scene: ({ opt }) => dedupe(opt ? opt.fx : { keep: "none", ask: true, gate: ["어떤 쿼리로 거를까?"], say: ["주문마다 최신 1행만?"] }) },
    ],
  });
})();
