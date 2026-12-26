/* 개요: DEA-C01은 무엇을 묻나
 * 근거: 학습서(book.html) 머리말·출제 범위·시험 직전 총정리·문제 풀이. 공식 시험 가이드 v1.2 기준.
 * 시험 사실(65문항·130분·720점·$150·비채점 15문항)은 응시 전에 AWS 시험 페이지로 다시 확인할 것. */
(() => {
  // 시험 길: 길 위 관문 셋 → 자격
  const ROUTE = [[0.3, 6.2], [14.6, 6.2]];
  const GATES = [
    { id: "g-q", x: 3.6, label: "65문항 풂", tag: ["65문항", "채점 50 · 비채점 15"], info: "문항: 65개 가운데 50개만 채점함. 비채점 15개는 어느 것인지 알려 주지 않으니 모두 성실히 풀어야 함" },
    { id: "g-t", x: 7.6, label: "130분 안에", tag: ["130분", "문항당 2분"], info: "시간: 130분. 65문항이면 문항당 2분 꼴" },
    { id: "g-s", x: 11.6, label: "합격 · 720점 이상", tag: ["720점 / 1000점", "환산 점수"], info: "합격선: 100~1000점 환산 점수에서 720점. 정답률과 정확히 대응하지 않음" },
  ];
  const gates = (n, o = {}) => GATES.slice(0, n).flatMap((g, i) => [
    { t: "gate", id: g.id, from: [g.x, 5.6], to: [g.x, 6.8], warn: o.warn && i === n - 1, info: g.info },
    W.tag(g.id, [g.x, 6.2, 1.3], g.tag, { tone: o.warn && i === n - 1 ? "warn" : "paper", info: g.info }),
  ]);
  const cert = [...W.svc("cert", 13.2, 7.3, 1.8, 1.6, 1.6, "AWS Certified", { sub: "Data Engineer – Associate", mat: "m-subject", tone: "accent", info: "합격하면 받는 자격: AWS Certified Data Engineer – Associate" })];
  const runner = (n, o = {}) => ({ t: "runner", kind: "person", route: ROUTE, base: o.base || "나 · 수험생", tone: o.tone,
    gates: GATES.slice(0, n).map((g) => ({ at: [g.x, 6.2], label: g.label })), stop: o.stop || (n === 3 ? "end" : undefined) });

  const domains = `<div class="scroll"><table><thead><tr><th>도메인</th><th class="num">비중</th><th>대표 서비스</th></tr></thead><tbody>
    <tr><td>1. 데이터 수집과 변환</td><td class="num">34%</td><td>Glue, Kinesis, DMS, Lambda, Step Functions, EMR</td></tr>
    <tr><td>2. 데이터 저장소 관리</td><td class="num">26%</td><td>S3, Redshift, DynamoDB, Lake Formation</td></tr>
    <tr><td>3. 데이터 운영과 지원</td><td class="num">22%</td><td>Athena, CloudWatch, MWAA</td></tr>
    <tr><td>4. 데이터 보안과 거버넌스</td><td class="num">18%</td><td>IAM, KMS, Lake Formation, Macie</td></tr></tbody></table></div><p>채점 문항 50개가 이 비중으로 나뉨. 도메인 1·2가 60%임</p>`;
  const tasks = (rows) => `<div class="scroll"><table><thead><tr><th>Task</th><th>무엇을 묻나</th></tr></thead><tbody>${rows.map(([t, d]) => `<tr><td class="num">${t}</td><td>${d}</td></tr>`).join("")}</tbody></table></div>`;
  const exam = `<div class="scroll"><table><tbody>
    <tr><th scope="row">문항</th><td>65개 (채점 50 · 비채점 15)</td></tr>
    <tr><th scope="row">시간</th><td>130분</td></tr>
    <tr><th scope="row">합격</th><td>1000점 만점 환산 점수 720점</td></tr>
    <tr><th scope="row">응시료</th><td>150달러</td></tr>
    <tr><th scope="row">언어</th><td>한국어로 응시 가능</td></tr></tbody></table></div><p>출처: AWS 공식 시험 가이드(DEA-C01) · 응시 전 시험 페이지로 다시 확인</p>`;
  const keywords = `<div class="scroll"><table><thead><tr><th>문제 끝의 조건</th><th>고르는 방향</th></tr></thead><tbody>
    <tr><td>운영 부담 최소 (least operational overhead)</td><td>서버리스, 관리형 서비스</td></tr>
    <tr><td>비용 최소 (most cost-effective)</td><td>S3 + Athena, 스토리지 클래스 조정, 상시 클러스터 피하기</td></tr>
    <tr><td>실시간 · 지연 최소</td><td>Kinesis Data Streams, MSK</td></tr>
    <tr><td>코드 변경 최소</td><td>기존 도구의 관리형 버전 (MWAA, MSK, EMR)</td></tr>
    <tr><td>보안 · 최소 권한</td><td>IAM 역할, KMS, Lake Formation</td></tr></tbody></table></div>`;

  const QUIZ = [
    { v: "① EC2에 오픈소스 도구를 직접 설치해 운영함", ok: false, why: "직접 설치하면 패치·확장·장애 대응을 모두 우리가 맡음. 운영 부담이 가장 큰 쪽임", go: 6, fail: "직접 운영 · 부담 큼" },
    { v: "② 서버리스·관리형 서비스를 고름", ok: true, why: "정답. ‘운영 부담 최소’는 AWS가 서버·확장·가용성을 맡는 서버리스·관리형 서비스를 뜻함" },
    { v: "③ 가장 싼 인스턴스를 예약해 둠", ok: false, why: "비용 조건(most cost-effective)에 쓰는 방향임. 운영 부담은 그대로 남음", go: 6, fail: "비용 조건과 혼동" },
    { v: "④ 온프레미스 서버를 그대로 둠", ok: false, why: "온프레미스는 운영을 전부 직접 함. 문제의 조건과 반대임", go: 6, fail: "직접 운영 · 부담 큼" },
  ];

  Course.lesson({
    id: "overview", unit: "intro", order: 1, minutes: 8,
    title: "DEA-C01은 무엇을 묻나",
    summary: "데이터가 원천에서 분석가까지 가는 길(데이터 지도), 시험 모양, 네 도메인의 비중, 문제를 읽는 법을 한 번에 훑음",
    legend: ["남색 실선 = 데이터 흐름", "회색 점선 = 실행 지시", "노란 칸 = 지금 보는 곳", "서비스·관문을 누르면 설명이 나옴"],
    foot: "시험 사실은 공식 시험 가이드(DEA-C01) 기준임. 응시 전에는 AWS 시험 페이지로 다시 확인해야 함",
    steps: [
      { short: "데이터 지도", chapter: "problem", title: "모든 문제는 이 지도 위의 한 칸에서 나옴",
        body: ["회사의 데이터는 운영 DB와 앱·기기에서 생겨 분석가에게 닿기까지 긴 길을 지남",
               ["수집: 원천에서 AWS 안으로 가져옴", "저장: S3 데이터 레이크에 모음", "변환: 정제·조인·집계함", "조회: Redshift·Athena로 분석함"],
               "DEA-C01은 이 길을 설계하고 운영하는 데이터 엔지니어의 시험임",
               "문제는 늘 ‘지도의 어느 칸에서, 어떤 조건으로, 무엇을 고르나’를 물음"],
        callout: { kind: "insight", text: "길 위의 상자 하나가 데이터 한 덩어리임. 관문 넷(수집·저장·변환·조회)을 지날 때마다 모습이 바뀜" },
        changes: ["+ 데이터 지도: 원천 → 수집 → S3 → 변환 → 조회", "+ 길 앞쪽: CloudWatch · 오케스트레이션 · 카탈로그"],
        scene: [...W.map({ flows: ["db-ingest", "app-ingest", "ingest-lake", "lake-etl", "lake-dw", "lake-query"] }), ...W.pipeGates(4), W.pipeRunner()] },

      { short: "시험 모양", chapter: "concept", title: "65문항 · 130분 · 720점",
        body: ["시험 구성",
               ["65문항 가운데 50문항만 채점함. 비채점 15문항은 어느 것인지 알 수 없음", "시간은 130분, 문항당 2분 꼴", "합격선은 1000점 만점 환산 점수 720점", "응시료 150달러, 한국어로 응시할 수 있음"],
               "문제는 거의 모두 상황을 주고 가장 알맞은 서비스나 설정을 고르게 함"],
        callout: { kind: "tip", text: "환산 점수라 정답률과 정확히 맞지 않음. 이 코스의 모의고사는 정답률 72%를 참고선, 80%를 목표선으로 봄" },
        changes: ["+ 시험 길: 65문항 → 130분 → 720점"],
        panel: { title: "시험 개요", html: exam },
        scene: [...W.ground(), ...W.road("시험 길: 65문항을 130분 안에 풀고 720점을 넘으면 합격"), ...gates(3), ...cert, runner(3)] },

      { short: "도메인 1", chapter: "concept", title: "도메인 1 · 수집과 변환 · 34%",
        body: ["가장 큰 도메인. 데이터를",
               ["어디서 어떻게 가져오고(1.1)", "어떤 엔진으로 바꾸고(1.2)", "어떤 순서로 자동 실행하며(1.3)", "그 코드를 어떻게 만들고 배포하는지(1.4) 물음"],
               "대표 서비스: Kinesis, DMS, Glue, EMR, Lambda, Step Functions"],
        callout: { kind: "insight", text: "‘스트리밍이냐 배치냐’, ‘Glue냐 EMR이냐 Lambda냐’처럼 비슷한 서비스 중 하나를 고르는 문제가 가장 많음" },
        changes: ["~ 노란 칸: 원천 · 수집 · 변환 · 오케스트레이션"],
        panel: { title: "도메인 1의 Task", html: tasks([["1.1", "데이터 수집: 스트리밍·배치, Kinesis, DMS, 트리거"], ["1.2", "변환과 처리: Glue, EMR, Lambda, 포맷 변환"], ["1.3", "파이프라인 오케스트레이션: Step Functions, MWAA, 알림"], ["1.4", "프로그래밍 개념: Lambda 설정, IaC, CI/CD, SQL"]]) },
        scene: [...W.map({ focus: ["db", "app", "ingest", "etl", "orch"], flows: ["db-ingest", "app-ingest", "ingest-lake", "lake-etl", "orch-ingest", "orch-etl"] })] },

      { short: "도메인 2", chapter: "concept", title: "도메인 2 · 저장소 관리 · 26%",
        body: ["데이터를 어디에 어떤 모양으로 둘지 물음",
               ["접근 패턴에 맞는 저장소를 고르고(2.1)", "카탈로그로 데이터를 찾을 수 있게 하고(2.2)", "수명 주기를 관리하며(2.3)", "스키마를 설계하고 바뀌는 데이터에 대응함(2.4)"],
               "대표 서비스: S3, Redshift, DynamoDB, Glue Data Catalog, Lake Formation"],
        callout: { kind: "insight", text: "‘비정기 SQL은 Athena, 정기 대시보드는 Redshift, 키로 밀리초 조회는 DynamoDB’처럼 접근 패턴이 정답을 정함" },
        changes: ["~ 노란 칸: S3 레이크 · Redshift · 카탈로그"],
        panel: { title: "도메인 2의 Task", html: tasks([["2.1", "저장소 선택: S3, Redshift, DynamoDB, 파일 형식"], ["2.2", "데이터 카탈로그: Glue Data Catalog, Crawler, 파티션"], ["2.3", "수명 주기: 스토리지 클래스, 수명 주기 규칙, TTL"], ["2.4", "데이터 모델과 스키마 진화: 분산·정렬 키, Iceberg"]]) },
        scene: [...W.map({ focus: ["lake", "dw", "catalog"], flows: ["ingest-lake", "lake-dw"] })] },

      { short: "도메인 3", chapter: "concept", title: "도메인 3 · 운영과 지원 · 22%",
        body: ["만든 파이프라인을 돌리고 지키는 일을 물음",
               ["파이프라인을 자동으로 돌리고(3.1)", "데이터를 분석하고(3.2)", "로그와 지표로 지켜보며(3.3)", "데이터 품질을 확인함(3.4)"],
               "대표 서비스: Athena, CloudWatch, MWAA, Glue Data Quality"],
        callout: { kind: "tip", text: "‘실패하면 바로 알림’은 EventBridge 규칙 → SNS, ‘누가 했나’는 CloudTrail처럼 운영 문제는 짝이 정해져 있음" },
        changes: ["~ 노란 칸: Athena · CloudWatch · 오케스트레이션 · 분석가"],
        panel: { title: "도메인 3의 Task", html: tasks([["3.1", "처리 자동화: 스케줄, 이벤트, SDK, 관리형 서비스"], ["3.2", "데이터 분석: Athena, SQL, 시각화"], ["3.3", "유지·모니터링: CloudWatch, 로그, 장애 대응"], ["3.4", "데이터 품질: 검사 규칙, 프로파일링"]]) },
        scene: [...W.map({ focus: ["query", "watch", "orch", "analyst"], flows: ["lake-query", "orch-etl"] })] },

      { short: "도메인 4", chapter: "concept", title: "도메인 4 · 보안과 거버넌스 · 18%",
        body: ["길 전체를 지키는 규칙을 물음",
               ["누구인지 확인하고(4.1)", "무엇을 할 수 있는지 정하고(4.2)", "데이터를 암호화·마스킹하고(4.3)", "기록을 남기며(4.4)", "개인정보와 공유를 관리함(4.5)"],
               "대표 서비스: IAM, KMS, Lake Formation, Macie, CloudTrail"],
        callout: { kind: "warn", text: "보기 넷이 모두 돌아가도 ‘최소 권한’을 어기는 보기는 오답임. 넓은 권한(*)이나 사람에게 키를 주는 보기를 먼저 지움" },
        changes: ["+ 관문: IAM · KMS 검사", "+ 경계: AWS 계정"],
        panel: { title: "도메인 4의 Task", html: tasks([["4.1", "인증: IAM 역할, 자격 증명, VPC 보안"], ["4.2", "권한 부여: 정책, Lake Formation 권한"], ["4.3", "암호화와 마스킹: KMS, 전송·저장 암호화"], ["4.4", "감사 로그: CloudTrail, CloudWatch Logs"], ["4.5", "개인정보와 거버넌스: Macie, 공유, 지역 규정"]]) },
        scene: [W.flat("acct", 0.15, 0.15, 15.1, 10.3, "fence", "AWS 계정: 모든 리소스를 둘러싼 경계. 계정 안에서도 역할마다 할 수 있는 일이 다름"),
          ...W.map({ focus: [], tags: false }),
          { t: "gate", id: "sec1", from: [5.5, 5.6], to: [5.5, 6.8], info: "IAM 검사: 이 역할이 S3에 써도 되는가" },
          { t: "gate", id: "sec2", from: [12.8, 5.6], to: [12.8, 6.8], info: "Lake Formation 검사: 이 분석가가 이 열을 봐도 되는가" },
          W.tag("sec1", [5.5, 6.2, 1.3], ["IAM · KMS", "누가 · 암호화"], { tone: "accent" }),
          W.tag("sec2", [12.8, 6.2, 1.3], ["Lake Formation", "행 · 열 권한"], { tone: "accent" }),
          W.tag("trail", [2.0, 9.6, 0.2], ["CloudTrail · 누가 무엇을 했나"]),
          W.pipeRunner({ upto: 4 })] },

      { short: "문제 읽는 법", chapter: "technique", title: "정답은 문제 마지막 문장의 조건이 가름",
        body: ["보기 넷이 모두 돌아가는 방법인 경우가 많음",
               "그래서 순서를 정해 둠",
               ["마지막 문장의 조건 키워드를 먼저 찾음", "조건에 맞지 않는 보기를 지움", "남은 둘 가운데 조건을 더 잘 지키는 쪽을 고름"],
               "자주 나오는 조건은 다섯 가지임 (오른쪽 아래 표)"],
        callout: { kind: "tip", text: "‘운영 부담 최소’와 ‘비용 최소’는 정답이 다름. 같은 문제가 조건만 바꿔 다시 나옴" },
        changes: ["+ 조건 키워드 다섯 가지"],
        panel: { title: "조건 키워드 → 고르는 방향", html: keywords },
        scene: [...W.map({ flows: ["db-ingest", "app-ingest", "ingest-lake", "lake-etl", "lake-dw", "lake-query"] }),
          W.tag("kw", [7.8, 2.8, 2.2], ["운영 부담 최소?", "비용 최소?", "지연 최소?"], { tone: "accent" })] },

      { short: "정리", chapter: "recap", title: "이 코스의 순서",
        body: ["개요 → 도메인 1~4 → 문제 풀이 순서로 감",
               "수업 하나 = Task 하나",
               ["문제 → 개념 → 실전 디테일 → 정리 → 시험 문제 순서로 단계가 쌓임", "단계마다 그림이 조금씩 바뀌고, 새로 생긴 것은 위에서 떨어지며 나타남"],
               "‘문제 풀이’에는 직접 만든 130문항이 있음. 수업의 정리 단계에서 그 Task를 묻는 문제로 바로 갈 수 있음",
               "시간을 재는 50문항 모의고사는 오른쪽 위 ‘요약집 · 모의고사’에 있음"],
        callout: { kind: "tip", text: "모의고사에서 연속 80% 이상이면 응시를 예약해도 좋음. 72% 밑이면 가장 낮은 도메인의 실전 디테일부터 다시 봄" },
        panel: { title: "이 코스의 순서", html: `<ol><li class="here">개요 (지금)</li><li>도메인 1 · 수집과 변환</li><li>도메인 2 · 저장소 관리</li><li>도메인 3 · 운영과 지원</li><li>도메인 4 · 보안과 거버넌스</li><li>문제 풀이 · 130문항</li></ol>` },
        scene: [...W.map({ flows: ["db-ingest", "app-ingest", "ingest-lake", "lake-etl", "lake-dw", "lake-query", "orch-ingest", "orch-etl"] }), ...W.pipeGates(4), W.pipeRunner(),
          W.tag("here", [3.0, 5.6, 2.6], ["이 코스: 수집부터"], { tone: "accent" })] },

      { short: "조건 문제", chapter: "exam", title: "조건 키워드 문제",
        body: ["문제 마지막 문장이 ‘운영 부담이 가장 적은(least operational overhead) 방법은?’이다. 가장 먼저 떠올릴 방향은?"],
        quiz: { options: QUIZ, explain: keywords },
        scene: ({ opt }) => [...W.map({ focus: ["ingest", "etl"], flows: ["db-ingest", "app-ingest", "ingest-lake", "lake-etl"] }),
          opt ? W.tag("ans", [11.4, 2.2, 2.4], opt.ok ? ["서버리스 · 관리형", "AWS가 서버·확장을 맡음"] : [opt.fail], { tone: opt.ok ? "good" : "warn" })
              : W.tag("ans", [11.4, 2.2, 2.4], ["운영 부담 최소 = ?"], { tone: "accent" })] },
    ],
  });
})();
