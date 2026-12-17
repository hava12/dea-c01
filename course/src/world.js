/* 목차와 데이터 지도
 *
 * ── 목차 ──
 * 맨 위(ROOT) → 도메인 → 수업. 수업 파일은 lesson.unit 으로 도메인 id(d1~d4)를, lesson.order 로 plan 의 몇 번째인지를 가리킨다.
 * 아직 수업이 없는 plan 자리는 목차에 "준비 중"으로 보인다.
 *
 * ── 바닥 좌표 ──
 * 바닥판은 x 0~15.4, y 0~10.6. x 가 커지면 그림의 오른쪽 아래로, y 가 커지면 왼쪽 아래로 간다. z 는 높이(1 ≈ 사람 키의 2/3).
 * 화면에 보이는 범위는 바닥판과 그 위 높이 4 정도까지. 높이 3 을 넘는 상자는 뒤를 가리니 아껴 쓴다.
 *
 * ── 데이터 지도(W.map) ──
 * 모든 수업이 같은 지도에서 시작한다: 가운데 데이터 길(y 5.6~6.8)을 따라 데이터가 원천 → 수집 → S3 → 변환 → 조회로 흐른다.
 *   원천 x 0.4~2.3 · 수집 x 3.2~5.0 · S3 레이크 x 5.8~9.8 · 변환 x 10.3~12.5 · 조회 x 12.9~15.0 (모두 길 뒤쪽, y 0.6~5.0)
 *   길 앞쪽(y 7.2~10.2): CloudWatch(x 1.0) · 오케스트레이션(x 6.6) · 카탈로그(x 9.2) · 분석가(x 14.0)
 * 수업의 첫 단계와 정리 단계는 W.map({ focus: [...] }) 로 "지금 배우는 칸"을 노랗게 보여 준다.
 * 개념 단계는 지도에 얽매이지 않고 바닥판(W.ground) 위에 필요한 것만 크게 그린다(가까이 본 그림).
 */
"use strict";
Course.root({ title: "AWS DEA-C01", children: [
  { id: "intro", title: "개요", note: "시험 모양과 데이터 지도" },
  { id: "d1", title: "도메인 1 · 수집과 변환", note: "34% · Task 1.1~1.4",
    plan: ["1.1 데이터 수집", "1.2 데이터 변환과 처리", "1.3 파이프라인 오케스트레이션", "1.4 프로그래밍 개념"] },
  { id: "d2", title: "도메인 2 · 저장소 관리", note: "26% · Task 2.1~2.4",
    plan: ["2.1 데이터 저장소 선택", "2.2 데이터 카탈로그", "2.3 데이터 수명 주기", "2.4 데이터 모델과 스키마 진화"] },
  { id: "d3", title: "도메인 3 · 운영과 지원", note: "22% · Task 3.1~3.4",
    plan: ["3.1 데이터 처리 자동화", "3.2 데이터 분석", "3.3 파이프라인 유지·모니터링", "3.4 데이터 품질"] },
  { id: "d4", title: "도메인 4 · 보안과 거버넌스", note: "18% · Task 4.1~4.5",
    plan: ["4.1 인증", "4.2 권한 부여", "4.3 암호화와 마스킹", "4.4 감사 로그", "4.5 개인정보와 거버넌스"] },
  { title: "문제 풀이", note: "130문항 · 직접 만든 시나리오 문제", children: [
    { id: "q1", title: "1장 수집·변환" }, { id: "q2", title: "2장 저장소" },
    { id: "q3", title: "3장 운영·분석" }, { id: "q4", title: "4장 보안·거버넌스" },
    { id: "qm", title: "모의고사 A", note: "50문항 · 도메인 비중대로 섞음" },
  ] },
] });

const W = (() => {
  const GW = 15.4, GD = 10.6;
  const ground = () => [{ t: "ground", x: 0, y: 0, w: GW, d: GD }];
  const road = (info) => [
    { t: "flat", x: 0, y: 5.6, w: GW, d: 1.2, cls: "road", info: info || "데이터가 흐르는 길: 원천에서 수집·저장·변환을 거쳐 조회까지 이어짐" },
    { t: "line", from: [0, 6.2, 0], to: [GW, 6.2, 0], cls: "lane" },
  ];

  /* 서비스 하나 = 모양 + 이름표.
   * svc(id, x, y, w, d, h, 이름, { sub, kind, mat, tone, info, dim, bg, z, tag: false, at, side })
   *   kind 모양: db 원통 · warehouse 디스크 더미 · bucket S3 통 · stream 차선 · queue 메시지 줄 · compute 톱니 · query 돋보기
   *              · monitor 막대 · flow 흐름도 · catalog 카드 묶음 · lock 방패 · net 양방향 화살표 · device 화면 · server 슬롯
   *   kind 를 안 주면 이름·sub 로 짐작한다(예: "Lambda" → compute, "S3" → bucket, "… 역할" → lock). 못 짐작하면 factory: true → compute,
   *   house: true → device, 아니면 무늬 없는 서비스 상자. 모양은 모두 (x,y,w,d,h) 안에 들어가므로 자리를 다시 잡을 필요는 없다.
   *   이름이 배열이면 여러 줄. sub 를 주면 둘째 줄. tone: accent(남색) · good(초록) · warn(빨강) · paper(흰색, 기본) */
  const GUESS = [ // 위에서부터 처음 맞는 것. 역할·권한처럼 '무엇에 대한 보안'인 이름이 서비스 이름보다 먼저 걸리게 둔다
    ["lock", /IAM|KMS|Secrets|Macie|GuardDuty|STS|Identity Center|IdP|Okta|SAML|SSO|Cognito|Lake Formation|Clean Rooms|권한|역할|프로파일|정책|암호|키 관리/],
    ["net", /엔드포인트|Endpoint|NAT|게이트웨이|Gateway|VPC|PrivateLink|Direct Connect|Elastic IP/],
    ["monitor", /CloudWatch|CloudTrail|Config\b|알람|모니터|지표|감사/],
    ["catalog", /Catalog|카탈로그|DataZone|Unified Studio/],
    ["flow", /Step Functions|MWAA|Airflow|오케스트레이션|워크플로|DAG/],
    ["queue", /SQS|SNS|EventBridge|DLQ|대기열|큐\b|토픽/],
    ["stream", /Kinesis|Firehose|MSK|Kafka|Flink|스트림|Stream/],
    ["warehouse", /Redshift|웨어하우스/],
    ["db", /RDS|Aurora|DynamoDB|DocumentDB|Neptune|Keyspaces|ElastiCache|MemoryDB|MySQL|PostgreSQL|Oracle|SQL Server|MongoDB|\bDB\b|데이터베이스/],
    ["bucket", /\bS3\b|버킷|Glacier/],
    ["query", /Athena|QuickSight|Quick\b|OpenSearch|대시보드|조회/],
    ["compute", /Glue|EMR|Spark|Lambda|Batch|ECS|EKS|EC2|DMS|DataSync|AppFlow|DataBrew|SageMaker|변환|작업|Job/],
    ["server", /온프레미스|On-prem|SaaS|Salesforce|Transfer Family|SFTP|FTP|NFS|SMB|서버|외부 API|\bAPI\b/],
    ["device", /앱|IoT|기기|센서|모바일|웹|매장|POS|클라이언트|Snowball|Snow\b/],
  ];
  const guess = (text) => (GUESS.find(([, rx]) => rx.test(text)) || [])[0];
  const LIFT = { monitor: 0.6 }; // 윗면 위로 솟는 무늬가 있으면 이름표를 그만큼 올림
  const svc = (id, x, y, w, d, h, name, o = {}) => {
    const kind = o.kind || guess([].concat(name, o.sub || []).join(" ")) || (o.factory ? "compute" : o.house ? "device" : undefined);
    const ent = { t: "box", id, x, y, w, d, h, info: o.info, dim: o.dim, bg: o.bg, mat: o.mat || (kind === "device" ? "m-house" : kind === "catalog" ? "m-doc" : "m-civic") };
    if (kind) ent.kind = kind;
    if (o.z) ent.z = o.z;
    const out = [ent];
    const lines = Array.isArray(name) ? name : o.sub ? [name, o.sub] : [name];
    if (o.tag !== false) out.push({ t: "tag", id, at: o.at || [x + w / 2, y + d / 2, (o.z || 0) + h + (LIFT[kind] || 0.05)], lines, tone: o.tone, info: o.info, dim: o.dim, side: o.side });
    return out;
  };
  const person = (id, x, y, label, o = {}) => ({ t: "person", id, x, y, mat: o.mat || "p-ink", label: label && (Array.isArray(label) ? label : [label]), tone: o.tone, info: o.info, dim: o.dim });
  // 화살표: kind own 데이터 흐름(남색 실선) · ask 실행 지시(회색 점선) · claim 실패·위험(빨강 점선). flow: 점이 흐름
  const link = (id, from, to, o = {}) => ({ t: "link", id, from, to, kind: o.kind || "own", flow: o.flow, lift: o.lift, label: o.label && (Array.isArray(o.label) ? o.label : [o.label]), tone: o.tone, info: o.info, dim: o.dim });
  const tag = (id, at, lines, o = {}) => ({ t: "tag", id, at, lines: Array.isArray(lines) ? lines : [lines], tone: o.tone, side: o.side, info: o.info, dim: o.dim });
  const flat = (id, x, y, w, d, cls, info, o = {}) => ({ t: "flat", id, x, y, w, d, cls, info, dim: o.dim });

  /* 데이터 지도의 자리들. 수업에서 W.SPOT.lake.x 처럼 좌표를 빌려 써도 된다 */
  const SPOT = {
    db:     { x: 0.4, y: 0.9, w: 1.8, d: 1.7, h: 1.5, kind: "db", short: "운영 DB", name: "운영 DB", sub: "RDS · Aurora", info: "원천 ①: 주문·회원 같은 운영 데이터베이스. 변경분(CDC)을 DMS로 가져옴" },
    app:    { x: 0.4, y: 3.3, w: 1.8, d: 1.5, h: 0.8, kind: "device", short: "앱 · IoT", name: "앱 · IoT", sub: "클릭·센서 이벤트", info: "원천 ②: 앱과 기기가 쉬지 않고 만드는 이벤트. 스트리밍으로 가져옴" },
    ingest: { x: 3.2, y: 1.3, w: 1.8, d: 2.8, h: 1.0, kind: "stream", short: "수집", name: "수집", sub: "Kinesis · DMS · AppFlow", info: "수집: 원천의 데이터를 AWS 안으로 가져오는 단계 (도메인 1 · Task 1.1)" },
    lake:   { x: 5.8, y: 0.6, w: 4.0, d: 4.4, h: 0.14, short: "S3 레이크", name: "S3 데이터 레이크", sub: "Raw → 정제 → 집계", info: "저장: 모든 데이터가 모이는 S3. 원본을 그대로 두고 정제·집계 결과를 다시 쌓음 (도메인 2)" },
    etl:    { x: 10.3, y: 1.0, w: 2.2, d: 2.4, h: 1.0, kind: "compute", short: "변환", name: "변환", sub: "Glue · EMR", info: "변환: Spark 같은 엔진으로 데이터를 정제·조인·집계하는 단계 (도메인 1 · Task 1.2)" },
    dw:     { x: 13.0, y: 0.8, w: 1.9, d: 1.9, h: 2.1, kind: "warehouse", short: "Redshift", name: "Redshift", sub: "데이터 웨어하우스", info: "조회 ①: 정기 대시보드와 반복 조인을 맡는 데이터 웨어하우스 (도메인 2·3)" },
    query:  { x: 13.0, y: 3.3, w: 1.6, d: 1.3, h: 0.8, kind: "query", short: "Athena", name: "Athena", sub: "S3를 SQL로 바로", info: "조회 ②: S3의 파일을 서버 없이 SQL로 바로 조회. 읽은 양만큼 과금 (도메인 3)" },
    watch:  { x: 1.0, y: 7.6, w: 1.7, d: 1.4, h: 1.0, kind: "monitor", short: "CloudWatch", name: "CloudWatch", sub: "로그 · 지표 · 알람", info: "운영: 모든 단계의 로그·지표를 모아 알람을 울림 (도메인 3 · Task 3.3)" },
    orch:   { x: 6.4, y: 7.4, w: 1.6, d: 1.5, h: 1.2, kind: "flow", short: "오케스트레이션", name: "오케스트레이션", sub: "Step Functions · MWAA", info: "오케스트레이션: 수집·변환 작업을 정해진 순서로 실행하고 실패를 처리 (도메인 1 · Task 1.3)" },
    catalog:{ x: 9.2, y: 7.6, w: 1.8, d: 1.3, h: 0.55, kind: "catalog", short: "카탈로그", name: "Glue Data Catalog", sub: "테이블 · 스키마 목록", info: "카탈로그: S3 파일이 어떤 테이블·컬럼인지 적은 목록. Athena·Redshift·EMR이 함께 씀 (도메인 2 · Task 2.2)" },
  };
  const ANALYST = { x: 14.0, y: 8.6 };

  /* 데이터 지도 전체. o: { focus: [자리 이름…], dim: 초점 밖을 흐리게(기본 true), only: [보일 자리…], flows: 흐름 화살표, tags: false 면 이름표 없음 } */
  function map(o = {}) {
    const focus = new Set(o.focus || []), dimOthers = o.dim !== false && focus.size > 0;
    const keys = o.only || Object.keys(SPOT);
    const out = [...ground(), ...road()];
    for (const k of keys) {
      const s = SPOT[k], on = focus.has(k), dim = dimOthers && !on;
      if (k === "lake") {
        out.push({ t: "slab", id: "map-lake", x: s.x, y: s.y, w: s.w, d: s.d, h: s.h, mat: on ? "m-subject" : "m-lake", info: s.info, dim });
        if (o.tags !== false && (!dimOthers || on || o.allTags)) out.push(tag("map-lake", [s.x + s.w / 2, s.y + s.d / 2, 0.2], on ? [s.name, s.sub] : [s.short], { tone: on ? "accent" : "paper", info: s.info, dim }));
        continue;
      }
      out.push(...svc("map-" + k, s.x, s.y, s.w, s.d, s.h, on ? [s.name, s.sub] : [s.short], { kind: s.kind, info: s.info, dim,
        mat: on ? "m-subject" : undefined, tone: on ? "accent" : "paper", tag: o.tags !== false && !!(!dimOthers || on || o.allTags) }));
    }
    if (!o.only || o.only.includes("analyst")) out.push(person("map-analyst", ANALYST.x, ANALYST.y, o.tags !== false && (!dimOthers || focus.has("analyst")) ? ["분석가"] : null,
      { mat: focus.has("analyst") ? "p-a" : "p-ink", dim: dimOthers && !focus.has("analyst"), info: "활용: 대시보드·분석·머신러닝으로 데이터를 쓰는 사람" }));
    if (o.flows) out.push(...mapFlows(o.flows === true ? null : o.flows));
    return out;
  }
  // 지도 위 데이터 흐름(남색)과 실행 지시(회색 점선). which: 보일 화살표 이름 배열 (없으면 모두)
  const TOP = (k, dz = 0.1) => { const s = SPOT[k]; return [s.x + s.w / 2, s.y + s.d / 2, s.h + dz]; };
  const FLOWS = {
    "db-ingest": () => link("f-db", TOP("db"), TOP("ingest"), { flow: true, lift: 1.0 }),
    "app-ingest": () => link("f-app", TOP("app"), TOP("ingest"), { flow: true, lift: 1.0 }),
    "ingest-lake": () => link("f-in", TOP("ingest"), [6.8, 2.6, 0.2], { flow: true, lift: 1.0 }),
    "lake-etl": () => link("f-etl", [8.8, 2.0, 0.2], TOP("etl"), { flow: true, lift: 1.0 }),
    "etl-lake": () => link("f-back", [10.6, 3.3, 0.9], [8.6, 4.0, 0.2], { lift: 0.8 }),
    "lake-dw": () => link("f-dw", [9.2, 1.2, 0.2], TOP("dw"), { flow: true, lift: 1.6 }),
    "lake-query": () => link("f-q", [9.4, 4.2, 0.2], TOP("query"), { flow: true, lift: 1.2 }),
    "orch-ingest": () => link("c-in", TOP("orch"), TOP("ingest"), { kind: "ask", lift: 0.8 }),
    "orch-etl": () => link("c-etl", TOP("orch"), TOP("etl"), { kind: "ask", lift: 0.8 }),
  };
  const mapFlows = (which) => (which || Object.keys(FLOWS)).map((k) => FLOWS[k]());

  /* 지도 길을 따라 걷는 데이터 꾸러미. 문(gates)을 지날 때마다 이름표가 바뀐다.
   * pipeRunner({ upto: 0~4, base, stop }) — upto 는 지날 문 수 (수집·저장·변환·조회) */
  const PIPE_GATES = [
    { x: 3.0, label: "수집됨" }, { x: 5.6, label: "S3에 저장됨" }, { x: 10.1, label: "변환됨 · Parquet" }, { x: 12.7, label: "조회·분석" },
  ];
  const pipeGates = (n, o = {}) => PIPE_GATES.slice(0, n).map((g, i) => ({ t: "gate", id: "pg" + i, from: [g.x, 5.6], to: [g.x, 6.8], warn: o.warn === i }));
  const pipeRunner = (o = {}) => {
    const n = o.upto ?? 4;
    return { t: "runner", kind: "packet", route: [[0.3, 6.2], [15.0, 6.2]], base: o.base || "원천 데이터",
      gates: PIPE_GATES.slice(0, n).map((g) => ({ at: [g.x, 6.2], label: g.label })), stop: o.stop || (n === 4 ? "end" : undefined), tone: o.tone };
  };

  return { ground, road, svc, person, link, tag, flat, map, mapFlows, SPOT, TOP, pipeGates, pipeRunner, PIPE_GATES };
})();
