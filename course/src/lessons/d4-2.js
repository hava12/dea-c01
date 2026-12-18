/* Task 4.2 권한 부여 (도메인 4 · Skill 4.2.1~4.2.6)
 * 근거: 학습서(book.html) 4장 Task 4.2와 실전 디테일, 시험 직전 총정리 도메인 4 표, 4장 문제 해설. 2026-12 기준.
 * 그림 좌표: x 0~15.4(오른쪽 아래), y 0~10.6(왼쪽 아래). 요청은 관문(gate)을 차례로 지나며 평가받음. */
(() => {
  const T = "Task 4.2 · 권한 부여";
  const { svc, link, tag, flat, person } = W;
  const ground = W.ground();
  const gate = (id, x, y0, y1, info, warn) => ({ t: "gate", id, from: [x, y0], to: [x, y1], warn, info });
  const slab = (id, x, y, w, d, info, mat = "m-subject", o = {}) => ({ t: "slab", id, x, y, w, d, h: 0.14, mat, info, dim: o.dim });

  // ── 패널 ──────────────────────────────────────────────────────────
  const table = (head, rows) => `<div class="scroll"><table><thead><tr>${head.map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
  const list = (items) => `<ul>${items.map((x) => `<li>${x}</li>`).join("")}</ul>`;
  const pre = (s) => `<div class="scroll"><pre style="margin:0;font-size:12.5px;line-height:1.5">${s}</pre></div>`;

  const P_LEAST = table(["", "넓게 (피함)", "좁게 (최소 권한)"], [
    ["액션", "s3:*", "s3:GetObject"],
    ["리소스", "*", "arn:aws:s3:::sales-lake/curated/*"],
    ["조건", "없음", "aws:SourceVpce, aws:PrincipalTag 같은 조건 키"],
    ["정책 종류", "너무 넓은 AWS 관리형 정책", "직접 만든 고객 관리형 정책"],
  ]) + `<h4>IAM Access Analyzer</h4>${list([
    "CloudTrail 기록(실제 사용)으로 최소 권한 정책 생성",
    "미사용 권한 찾기 · 정책 검증",
    "외부에 공유된 리소스 탐지",
  ])}`;
  const P_EVAL = table(["순서", "검사", "결과"], [
    ["1", "어떤 정책에든 명시적 Deny가 있나", "있으면 바로 거부"],
    ["2", "조직의 SCP · RCP가 허용하나", "아니오면 거부"],
    ["3", "리소스 기반 정책이 허용하나", "허용하면 같은 계정에서는 여기서 허용될 수 있음"],
    ["4", "자격 증명 기반 정책이 허용하나", "아니오면 거부"],
    ["5", "권한 경계가 허용하나 (있을 때)", "아니오면 거부"],
    ["6", "세션 정책이 허용하나 (있을 때)", "아니오면 거부 · 모두 통과하면 허용"],
  ]) + "<p>아무 정책도 허용하지 않으면 기본값은 거부. 다른 계정의 리소스는 호출하는 쪽 자격 증명 정책과 리소스 쪽 리소스 정책이 둘 다 허용해야 함</p>";
  const P_CAP = table(["", "붙는 곳", "제한하는 것", "주의"], [
    ["SCP", "조직의 계정(OU)", "계정이 할 수 있는 최대치", "관리 계정에는 적용되지 않음"],
    ["RCP", "조직의 리소스(S3 등)", "리소스에 대한 접근 최대치", "-"],
    ["권한 경계", "특정 사용자 · 역할", "그 주체가 가질 수 있는 최대치", "역할 생성 위임에 씀"],
  ]) + "<p>셋 다 권한을 주지 않음. 실제 권한은 자격 증명 정책이 허용한 것 중 상한 안에 든 부분임. 개발자에게는 iam:CreateRole을 주되 iam:PermissionsBoundary 조건으로 지정한 경계를 붙인 역할만 만들게 함</p>";
  const P_ABAC = pre(`{
  "Version": "2012-10-17",
  "Statement": [{
    "Effect": "Allow",
    "Action": ["s3:GetObject"],
    "Resource": "arn:aws:s3:::sales-lake/curated/*",
    "Condition": {
      "StringEquals": { "aws:ResourceTag/team": "\${aws:PrincipalTag/team}" }
    }
  }]
}`) + table(["방식", "권한 기준", "장점", "단점"], [
    ["RBAC (역할 기반)", "직무별 역할", "이해하기 쉬움", "팀·리소스가 늘면 역할·정책이 폭증"],
    ["ABAC (속성 기반)", "사용자 태그와 리소스 태그 비교", "정책 하나로 확장, 새 리소스 자동 적용", "태그 관리 규칙이 엄격해야 함"],
    ["TBAC (태그 기반, Lake Formation)", "LF-Tag 식", "수천 개 테이블·컬럼 권한을 몇 개 태그로", "태그 체계 설계 필요"],
  ]);
  const P_AP = table(["", "버킷 정책 하나", "S3 액세스 포인트"], [
    ["정책", "모든 팀·앱의 문장이 한 정책에", "팀·앱마다 별도 접근 지점과 정책"],
    ["관리", "길어져 크기 한도에 가까워짐", "거대한 버킷 정책을 나눠 관리"],
    ["데이터", "같은 버킷", "같은 버킷 (사본 없음, 제자리 공유)"],
  ]) + "<p>퍼블릭 액세스 차단(Block Public Access)은 계정·버킷 수준에서 켬. ACL로 나누는 것은 오답 방향</p>";
  const P_LF = table(["누가", "데이터 필터", "보이는 것"], [
    ["마케팅 분석가", "열 제외: 연락처", "지점 · 이름 · 금액"],
    ["강남 지점장", "행 필터: 지점 = 강남", "강남 행만"],
    ["둘 다 필요", "셀 수준 보안: 행 필터 + 열 제한", "자기 지점 행의 허용된 열만"],
  ]) + "<p>IAM은 서비스·버킷 단위(Athena 사용, S3 읽기), Lake Formation은 테이블의 행·열 단위. Athena, Redshift Spectrum, EMR, Glue가 같은 LF 권한을 따름</p>";
  const P_TAG = table(["", "테이블마다 GRANT", "LF-Tag (TBAC)"], [
    ["권한 단위", "테이블 · 컬럼 하나씩", "태그 식 (예: domain=sales)"],
    ["새 테이블", "다시 GRANT", "태그가 맞으면 자동 적용"],
    ["상속", "없음", "데이터베이스 → 테이블 → 컬럼으로 상속"],
    ["규모", "수천 테이블이면 관리 불가", "몇 개 태그로 관리"],
  ]);
  const P_RS = table(["하려는 일", "Redshift 명령"], [
    ["열 단위 권한", "GRANT SELECT (col1, col2) ON table TO ..."],
    ["앞으로 만들 테이블에도 권한", "ALTER DEFAULT PRIVILEGES"],
    ["역할 기반(RBAC)", "CREATE ROLE, GRANT ROLE · 시스템 역할 sys:dba, sys:secadmin 등"],
    ["행 수준 보안(RLS)", "CREATE RLS POLICY → ATTACH RLS POLICY → ALTER TABLE ... ROW LEVEL SECURITY ON"],
    ["동적 데이터 마스킹", "CREATE MASKING POLICY → ATTACH MASKING POLICY (역할·사용자별, 우선순위)"],
  ]) + "<p>IAM 인증·Identity Center 연동으로 DB 사용자 비밀번호 관리 부담을 줄임</p>";
  const P_XACC = table(["계정", "하는 일"], [
    ["생산자", "데이터(S3)와 테이블을 만들고 공유"],
    ["중앙 거버넌스", "Lake Formation으로 권한을 한곳에서 관리 · 공유"],
    ["소비자", "리소스 링크를 만들어 자기 카탈로그에서 조회"],
  ]) + `${list([
    "공유 방식: 이름 기반 리소스 공유(AWS RAM 사용) 또는 LF-Tag 기반 공유",
    "데이터를 복사하지 않음 · 데이터 메시 구조의 기반",
  ])}`;
  const P_D1 = `<h4>권한 두 종류</h4>${list([
    "카탈로그 권한: CREATE_TABLE, ALTER, DROP, DESCRIBE",
    "데이터 권한: SELECT, INSERT, DELETE",
    "grantable 옵션: 받은 권한을 다른 주체에게 재위임 허용",
  ])}<h4>S3 위치</h4>${list([
    "S3 위치를 Lake Formation에 등록해야 데이터 접근을 LF가 통제함",
    "그 위치에 테이블을 만들려면 데이터 위치 권한이 필요함",
  ])}<h4>기본 설정</h4>${list([
    "IAMAllowedPrincipals 그룹에 Super 권한 → IAM 권한만으로 동작",
    "LF 권한을 실제로 적용하려면 이 기본 권한을 해제함",
    "단계적 전환은 하이브리드 접근 모드",
  ])}`;
  const P_D2 = table(["묶음", "조건 키"], [
    ["네트워크 경로", "aws:SourceIp (호출 IP), aws:SourceVpce, aws:SourceVpc"],
    ["ABAC", "aws:PrincipalTag, aws:ResourceTag, aws:RequestTag, aws:TagKeys"],
    ["그 밖", "aws:SecureTransport (TLS 여부), aws:RequestedRegion (리전 제한), aws:MultiFactorAuthPresent (MFA)"],
    ["S3 · KMS", "s3:prefix (목록 조회 범위), s3:x-amz-server-side-encryption (암호화 강제), kms:ViaService (특정 서비스를 통해서만 키 사용)"],
  ]) + pre(`"Resource": "arn:aws:s3:::home-bucket/home/\${aws:username}/*"`) + "<p>정책 변수 \${aws:username}, \${aws:PrincipalTag/team}으로 사용자별 경로를 정책 하나에 씀</p>";
  const P_RECAP = table(["문제에 이런 말이 나오면", "정답", "헷갈리는 오답"], [
    ["테이블의 행·열·셀 단위 권한", "Lake Formation 데이터 필터", "S3 버킷 정책: 파일 단위"],
    ["수천 테이블 권한을 태그로", "LF-Tag (TBAC)", "테이블마다 GRANT"],
    ["LF 권한을 줬는데 전부 보임", "IAMAllowedPrincipals 기본 권한 해제", "-"],
    ["팀 태그와 리소스 태그가 같을 때만 허용", "ABAC (aws:PrincipalTag, aws:ResourceTag)", "RBAC: 정책 폭증"],
    ["개발자에게 역할 생성 위임, 권한 상승 방지", "권한 경계", "SCP: 계정 전체에 적용"],
    ["조직 전체 리전 제한", "SCP + aws:RequestedRegion (글로벌 서비스 제외)", "계정별 IAM 정책"],
    ["최소 권한 정책 생성, 외부 공유 리소스 탐지", "IAM Access Analyzer", "-"],
    ["버킷 정책이 너무 김, 팀별로 관리", "S3 액세스 포인트", "ACL"],
  ]);

  // ── 데이터 지도 위 권한: 문제(넓고 거친 권한)와 정리(좁고 잘게) ───────────────
  const overview = (fixed) => [
    ...W.map({ only: ["lake", "etl", "dw", "query", "catalog"], focus: ["lake", "catalog", "query"], tags: false, flows: ["lake-query", "lake-dw"] }),
    tag("k-lake", [7.8, 2.8, 0.2], fixed ? ["S3 레이크 · 액세스 포인트"] : ["S3 레이크 · 버킷 정책 한도"], { tone: fixed ? "good" : "warn",
      info: fixed ? "팀·앱마다 S3 액세스 포인트와 정책을 둬 거대한 버킷 정책을 나눔" : "수십 개 팀의 문장이 버킷 정책 하나에 쌓여 크기 한도에 가까움" }),
    tag("k-cat", W.TOP("catalog"), fixed ? ["카탈로그 · LF 데이터 필터"] : ["카탈로그 · 열·행 그대로 노출"], { tone: fixed ? "good" : "warn",
      info: fixed ? "Lake Formation 데이터 필터로 열 제외·행 필터. Athena·Redshift Spectrum·EMR·Glue가 같은 권한을 따름" : "마케팅팀에 연락처 열이, 지점 관리자에게 다른 지점 행이 보임" }),
    tag("k-q", W.TOP("query"), ["Athena"], { info: "Athena: 분석가들이 레이크를 SQL로 조회함" }),
    ...[[11.4, 9.2], [12.3, 9.9], [13.2, 9.2]].map(([x, y], i) => person("ana" + i, x, y, null,
      { mat: fixed ? "p-a" : "p-ink", info: fixed ? "분석가: 팀 태그(aws:PrincipalTag)와 리소스 태그가 같을 때만 허용" : "분석가 30개 팀: 모두 S3 전체 읽기 관리형 정책" })),
    tag("k-ana", [13.6, 9.6, 1.6], fixed ? ["팀 태그 · ABAC"] : ["30개 팀 · 관리형 정책"], { tone: fixed ? "good" : "warn", side: "right",
      info: fixed ? "팀이 늘어도 정책 하나가 태그를 비교함" : "AWS 관리형 정책(S3 전체 읽기)이 붙어 필요보다 넓음. 팀마다 역할·정책을 새로 만듦" }),
    link("ask-q", [12.3, 9.9, 1.6], W.TOP("query"), { kind: "ask", lift: 0.8 }),
    flat("sub", 0.3, 7.2, 5.2, 3.2, "fence", "자회사 AWS 계정: 일부 테이블을 복사 없이 조회하길 원함"),
    ...svc("sub-h", 1.2, 8.0, 2.0, 1.6, 0.8, "자회사 계정", { info: "자회사 계정: 우리 테이블 일부를 조회해야 함" }),
    fixed ? link("share", [2.2, 8.8, 0.9], W.TOP("catalog"), { kind: "ask", lift: 0.2, tone: "good", label: "LF 공유 · 리소스 링크" })
          : link("share", [2.2, 8.8, 0.9], W.TOP("catalog"), { kind: "claim", lift: 0.2, label: "복사해서 넘겨야 하나?" }),
  ];

  // ── 시험 문제(보기마다 그림이 바뀜): 계정 B 역할 → 계정 A 버킷 ────────────────
  const EXAM = [
    { v: "① 버킷 정책의 Principal을 \"*\"로 넓힌다", ok: false, go: 2,
      why: "버킷 정책은 이미 그 역할을 허용함. 다른 계정의 리소스는 호출하는 쪽 자격 증명 정책도 허용해야 함. Principal \"*\"는 공개 위험만 키움", say: "Principal * · 공개 위험" },
    { v: "② 계정 B의 그 역할에 해당 버킷 객체의 s3:GetObject를 허용하는 자격 증명 정책을 붙인다", ok: true,
      why: "정답. 리소스 정책(계정 A)과 자격 증명 정책(계정 B)이 둘 다 허용해야 다른 계정의 리소스를 읽음" },
    { v: "③ 계정 B가 속한 조직의 SCP에 s3:GetObject Allow 문장을 추가한다", ok: false, go: 3,
      why: "SCP는 권한을 주지 않고 최대 범위만 제한함. 역할의 자격 증명 정책이 여전히 비어 있음", say: "SCP는 상한일 뿐" },
    { v: "④ 그 역할에 s3:GetObject가 들어간 권한 경계를 붙인다", ok: false, go: 3,
      why: "권한 경계도 최대치만 정함. 자격 증명 정책이 허용한 것 중 경계 안의 것만 실제 권한이 됨", say: "권한 경계는 상한일 뿐" },
  ];
  const examScene = (opt) => {
    const good = opt && opt.ok, n = opt && opt.v[0];
    return [...ground,
      flat("acc-b", 0.3, 0.3, 6.6, 10.0, "fence", "계정 B: 분석 역할이 있는 계정"),
      tag("acc-b", [0.8, 9.9, 0.1], ["계정 B"]),
      flat("acc-a", 8.0, 0.3, 7.1, 10.0, "fence", "계정 A: 보고서 버킷이 있는 계정"),
      tag("acc-a", [14.5, 9.7, 0.1], ["계정 A"]),
      ...(n === "③" ? [flat("scp", 0.7, 0.7, 5.8, 9.2, "cool", "계정 B 조직의 SCP: 계정이 할 수 있는 최대치. 권한을 주지 않음"),
        tag("scp", [5.8, 9.8, 0.1], ["조직 SCP"], { tone: "warn" })] : []),
      ...(n === "④" ? [flat("pb", 1.2, 1.4, 3.4, 3.4, "cool", "권한 경계: 역할이 가질 수 있는 최대치. 권한을 주지 않음")] : []),
      ...svc("role", 2.0, 2.4, 1.8, 1.6, 1.2, "분석 역할", { mat: "m-subject", tone: "accent", info: "계정 B의 분석 역할: 계정 A 버킷의 reports/ 객체를 읽어야 함" }),
      ...svc("idp", 0.8, 6.4, 1.8, 1.0, 0.3, good ? "자격 증명 정책 · 허용" : "자격 증명 정책 · 없음", { mat: "m-doc", tone: good ? "good" : "warn", side: "right", at: [2.6, 6.9, 0.35],
        info: good ? "역할의 자격 증명 정책: 계정 A 버킷 객체의 s3:GetObject 허용" : "역할에 계정 A 버킷을 허용하는 자격 증명 정책이 없음" }),
      link("idp-role", [1.7, 6.9, 0.4], [2.9, 3.2, 1.3], { kind: "ask", lift: 0.5 }),
      slab("bkt", 10.4, 3.2, 3.8, 4.0, "계정 A의 보고서 버킷(SSE-S3): reports/ 객체"),
      tag("bkt", [14.2, 3.6, 0.2], ["보고서 버킷 · reports/"], { side: "right", info: "계정 A의 보고서 버킷(SSE-S3)" }),
      gate("bp", 9.4, 4.4, 6.0, "계정 A의 버킷 정책: 계정 B의 분석 역할에 s3:GetObject 허용", n === "①"),
      tag("bp", [9.4, 4.4, 1.3], [n === "①" ? "버킷 정책 · Principal *" : "버킷 정책 · B 역할 허용"], { tone: n === "①" ? "warn" : "good", side: "right" }),
      good ? link("read", [2.9, 3.2, 1.3], [12.3, 5.2, 0.2], { flow: true, lift: 1.0 })
           : link("read", [2.9, 3.2, 1.3], [9.2, 5.2, 1.0], { kind: "claim", lift: 1.0, label: opt ? opt.say : "AccessDenied" }),
      ...(n === "①" ? [person("anyone", 12.8, 9.4, null, { mat: "p-b", info: "Principal \"*\": 다른 누구에게나 열릴 위험" }),
        link("any", [12.8, 9.4, 1.5], [12.3, 6.8, 0.3], { kind: "claim", lift: 0.6 })] : []),
      ...(opt ? [] : [tag("ask", [5.6, 9.8, 1.0], ["무엇이 빠졌나?"], { tone: "accent" })])];
  };

  Course.lesson({
    id: "d4-2", unit: "d4", order: 2, minutes: 30,
    title: "4.2 권한 부여",
    summary: "최소 권한으로 좁히고, 정책 평가 순서와 상한(SCP·권한 경계)을 구분하고, ABAC·액세스 포인트로 확장하며, 행·열 단위는 Lake Formation과 Redshift 권한으로 거름",
    legend: ["남색 점 = 데이터 흐름", "회색 점선 = 실행 지시", "빨간 선 = 거부·위험", "관문 = 정책 검사", "서비스·관문을 누르면 설명이 나옴"],
    foot: "근거: AWS DEA-C01 시험 가이드 Task 4.2, 학습서 4장. 2026-12 기준",
    steps: [
      { short: "문제", chapter: "problem", title: "버킷 하나, 팀 서른, 권한은 거칠게",
        body: ["데이터 레이크 하나를 30개 팀이 Athena로 조회함. 권한을 점검해 보니 문제가 겹침",
               ["분석가 역할: S3 전체 읽기 AWS 관리형 정책이 붙어 필요보다 넓음", "고객 테이블: 마케팅팀은 연락처 열을 보면 안 되고, 지점 관리자는 자기 지점 행만 봐야 함", "팀이 생길 때마다 역할·정책을 새로 만듦. 버킷 정책도 크기 한도에 가까움", "자회사 계정이 일부 테이블을 복사 없이 조회하길 원함"],
               "S3 버킷 정책·IAM 정책은 파일(객체) 단위까지만 다룸. 행·열은 따로 거름",
               "시험은 ‘최소 권한’, ‘정책 평가 순서’, ‘행·열 단위 권한’, ‘태그로 확장’을 물음"],
        callout: { kind: "insight", text: "인증(4.1)이 ‘누구인지’라면 권한 부여는 ‘무엇을 해도 되는지’임. 같은 사람도 테이블·행·열마다 볼 수 있는 것이 다름" },
        changes: ["+ 데이터 지도: 레이크 · 카탈로그 · Athena", "! 관리형 정책 · 열·행 노출 · 버킷 정책 한도", "+ 자회사 계정"],
        scene: overview(false) },

      { short: "최소 권한", chapter: "concept", title: "최소 권한: 액션·리소스·조건을 좁힘",
        body: ["최소 권한: 필요한 액션만, 필요한 리소스 ARN만, 가능하면 조건까지",
               ["액션: s3:* 대신 s3:GetObject", "리소스: 버킷 전체 대신 arn:aws:s3:::sales-lake/curated/*", "조건: aws:SourceVpce, aws:PrincipalTag 같은 조건 키"],
               "AWS 관리형 정책이 너무 넓으면 고객 관리형 정책을 직접 만듦",
               "IAM Access Analyzer",
               ["CloudTrail 기록(실제 사용)으로 최소 권한 정책 생성", "미사용 권한 찾기, 외부에 공유된 리소스 탐지, 정책 검증"],
               "명시적 Deny는 어떤 Allow보다 우선함"],
        callout: { kind: "tip", text: "‘실제 사용 기록으로 최소 권한 정책 생성’, ‘외부에 공유된 리소스 찾기’ → IAM Access Analyzer" },
        changes: ["+ 접두사 셋: raw/ · curated/ · agg/", "+ 관리형 정책(넓음) → 고객 관리형(좁음)", "+ Access Analyzer: 기록으로 정책 생성"],
        panel: { title: "넓은 정책 vs 좁힌 정책", html: P_LEAST },
        scene: [...ground,
          slab("raw", 6.2, 0.6, 2.8, 3.0, "raw/: 원본. 분석가에게 필요 없음", "m-lot"),
          slab("cur", 9.4, 0.6, 2.8, 3.0, "curated/: 분석가가 읽어야 하는 정제 데이터"),
          slab("agg", 12.6, 0.6, 2.6, 3.0, "agg/: 집계. 이 역할에는 필요 없음", "m-lot"),
          tag("raw", [7.6, 2.1, 0.2], ["raw/"]),
          tag("cur", [10.8, 2.1, 0.2], ["curated/ · 필요한 곳"], { tone: "good" }),
          tag("agg", [13.9, 2.1, 0.2], ["agg/"]),
          ...svc("role", 1.4, 4.4, 1.8, 1.6, 1.2, "분석가 역할", { mat: "m-subject", tone: "accent", info: "분석가 역할: curated/ 경로만 읽으면 됨" }),
          ...svc("wide", 1.2, 1.0, 2.0, 1.2, 0.3, "관리형 · s3:* 전체", { mat: "m-doc", tone: "warn", dim: true, info: "너무 넓은 AWS 관리형 정책: 모든 버킷·모든 액션. 떼어 냄" }),
          ...svc("narrow", 4.4, 6.8, 2.4, 1.2, 0.3, ["고객 관리형 정책", "GetObject · curated/*"], { mat: "m-doc", tone: "good", info: "직접 만든 고객 관리형 정책: s3:GetObject, Resource arn:aws:s3:::sales-lake/curated/*" }),
          link("n-role", [5.6, 7.4, 0.4], [2.3, 5.2, 1.3], { kind: "ask", lift: 0.6 }),
          link("get", [2.3, 5.2, 1.3], [10.8, 2.6, 0.2], { flow: true, lift: 1.2 }),
          link("no-raw", [2.3, 5.2, 1.3], [7.4, 3.0, 0.2], { kind: "claim", lift: 0.6 }),
          ...svc("ct", 11.6, 8.4, 1.8, 1.2, 0.3, "CloudTrail 기록", { mat: "m-doc", info: "CloudTrail 기록: 이 역할이 실제로 쓴 액션과 리소스" }),
          ...svc("aa", 8.6, 7.6, 1.8, 1.6, 1.0, "IAM Access Analyzer", { info: "IAM Access Analyzer: 실제 사용 기록으로 최소 권한 정책을 생성하고, 외부에 공유된 리소스를 찾음" }),
          link("ct-aa", [12.5, 9.0, 0.4], [9.5, 8.4, 1.1], { kind: "ask", lift: 0.5 }),
          link("aa-n", [9.5, 8.4, 1.1], [5.6, 7.4, 0.4], { kind: "ask", lift: 0.6 })] },

      { short: "평가 순서", chapter: "concept", title: "요청 하나가 지나는 정책 평가 순서",
        body: ["API 요청 하나는 차례로 검사받음",
               ["① 어떤 정책에든 명시적 Deny가 있으면 바로 거부", "② 조직의 SCP·RCP가 허용하나", "③ 리소스 기반 정책이 허용하나: 허용하면 같은 계정에서는 여기서 허용될 수 있음", "④ 자격 증명 기반 정책이 허용하나", "⑤ 권한 경계가 허용하나 (있을 때)", "⑥ 세션 정책이 허용하나 (있을 때)"],
               "아무 정책도 허용하지 않으면 기본값은 거부",
               "다른 계정의 리소스: 호출하는 쪽 자격 증명 정책과 리소스 쪽 리소스 정책이 둘 다 허용해야 함",
               "SCP·권한 경계·세션 정책은 권한을 주지 않고 최대 범위만 제한함"],
        callout: { kind: "warn", text: "명시적 Deny는 어떤 Allow보다 우선함. Allow를 더 붙여서 Deny를 이길 수 없음" },
        changes: ["+ 길 위의 관문 여섯: Deny → SCP·RCP → 리소스 → 자격 증명 → 경계 → 세션", "+ Deny 하나면 바로 거부"],
        panel: { title: "평가 순서", html: P_EVAL },
        ox: { q: "SCP에서 s3:GetObject를 허용하면 그 계정의 역할은 자격 증명 정책 없이도 S3를 읽을 수 있다", a: false, why: "SCP는 권한을 주지 않고 최대 범위만 제한함. 역할의 자격 증명 정책(또는 리소스 정책)이 허용해야 함" },
        scene: (() => {
          const Y = 5.0, GX = [1.6, 4.2, 6.8, 9.4, 12.0, 14.6];
          const names = [["① 명시적 Deny?"], ["② SCP · RCP"], ["③ 리소스 정책"], ["④ 자격 증명 정책"], ["⑤ 권한 경계"], ["⑥ 세션 정책"]];
          const infos = ["명시적 Deny: 어떤 정책에든 Deny가 있으면 여기서 바로 거부. 어떤 Allow보다 우선",
            "SCP·RCP: 조직이 정한 최대치. 허용 범위 밖이면 거부. 권한을 주지는 않음",
            "리소스 기반 정책(버킷 정책 등): 허용하면 같은 계정에서는 여기서 허용될 수 있음",
            "자격 증명 기반 정책: 사용자·역할에 붙은 정책. 다른 계정 리소스면 이것과 리소스 정책이 둘 다 허용해야 함",
            "권한 경계(있을 때): 그 주체가 가질 수 있는 최대치",
            "세션 정책(있을 때): 역할을 맡을 때 넘긴 정책. 그 세션의 최대치"];
          return [...ground,
            flat("lane", 0.2, Y - 0.6, 15.0, 1.2, "road", "API 요청이 정책 검사를 차례로 지나는 길"),
            ...GX.flatMap((x, i) => [gate("g" + i, x, Y - 0.6, Y + 0.6, infos[i], i === 0), tag("g" + i, [x, Y, 1.3], names[i], { tone: i === 0 ? "warn" : "paper", info: infos[i] })]),
            ...svc("deny", 1.2, 8.6, 2.0, 1.6, 0.8, ["거부 · 기본값도 거부"], { mat: "m-lc", tone: "warn", side: "right", at: [3.2, 10.2, 0.6], info: "거부: 명시적 Deny가 하나라도 있거나, 어떤 정책도 허용하지 않으면(기본값) 거부" }),
            link("to-deny", [1.6, Y + 0.6, 0.9], [2.2, 9.4, 0.9], { kind: "claim", lift: 0.5 }),
            { t: "runner", kind: "packet", route: [[0.4, Y], [15.2, Y]], base: "API 요청",
              gates: [{ at: [GX[0], Y], label: "Deny 없음" }, { at: [GX[1], Y], label: "SCP 범위 안" }, { at: [GX[2], Y], label: "리소스 정책 확인" },
                { at: [GX[3], Y], label: "Allow 있음" }, { at: [GX[4], Y], label: "경계 안" }, { at: [GX[5], Y], label: "허용" }], stop: "end" }];
        })() },

      { short: "권한 상한", chapter: "concept", title: "SCP·권한 경계는 상한만 정함",
        body: ["SCP: 조직의 계정 단위로 할 수 있는 최대치를 제한함. 관리 계정에는 적용되지 않음",
               "RCP(리소스 제어 정책): 조직의 리소스(S3 등)에 대한 접근 최대치를 제한함",
               "권한 경계: 특정 사용자·역할이 가질 수 있는 최대치",
               ["개발자에게 역할 생성 권한을 위임할 때 씀", "iam:CreateRole을 허용하되, iam:PermissionsBoundary 조건으로 지정한 경계를 붙인 역할만 만들게 함", "개발자가 만든 역할이 개발자보다 큰 권한(예: 관리자 권한)을 갖지 못함"],
               "실제 권한 = 자격 증명 정책이 허용한 것 중 상한 안에 든 부분"],
        callout: { kind: "tip", text: "‘개발자에게 역할 생성 위임, 권한 상승 방지’ → 권한 경계. SCP는 계정 전체에 걸려 범위가 다름" },
        changes: ["+ 경계: 조직 SCP", "+ 두 영역: 자격 증명 정책 · 권한 경계", "+ 겹친 곳 = 실제 권한"],
        panel: { title: "상한 도구 셋", html: P_CAP },
        ox: { q: "역할의 권한 경계에 s3:*를 넣으면 그 역할은 S3 전체 권한을 얻는다", a: false, why: "권한 경계는 최대치만 정함. 자격 증명 정책이 허용한 것 중 경계 안의 것만 실제 권한이 됨" },
        scene: [...ground,
          flat("scp", 0.4, 0.4, 14.6, 9.8, "fence", "SCP: 조직의 이 계정이 할 수 있는 최대치. 관리 계정에는 적용되지 않음"),
          tag("scp", [1.0, 9.6, 0.1], ["SCP · 계정의 상한"]),
          flat("idp", 1.2, 1.2, 7.4, 5.6, "region", "자격 증명 정책: 역할에 붙여 실제로 허용한 것"),
          flat("pb", 5.2, 3.6, 7.4, 5.6, "cool", "권한 경계: 이 역할이 가질 수 있는 최대치"),
          slab("eff", 5.4, 3.8, 3.0, 2.8, "실제 권한: 자격 증명 정책과 권한 경계가 겹친 부분"),
          tag("idp", [1.6, 1.6, 0.1], ["자격 증명 정책 · 허용"]),
          tag("pb", [12.2, 8.8, 0.1], ["권한 경계 · 최대치"], { tone: "accent" }),
          tag("eff", [6.9, 5.2, 0.2], ["실제 권한 = 겹친 곳"], { tone: "good" }),
          person("dev", 13.6, 2.4, ["개발자 · 경계 붙인 역할만"], { mat: "p-a", info: "개발자: iam:CreateRole은 있지만 iam:PermissionsBoundary 조건 때문에 경계를 붙인 역할만 만듦" }),
          ...svc("newrole", 10.4, 5.8, 1.6, 1.4, 1.0, "새 역할 · 경계 붙음", { mat: "m-subject", info: "개발자가 만든 Lambda 실행 역할: 지정한 권한 경계가 붙어 개발자보다 큰 권한을 갖지 못함" }),
          link("mk", [13.6, 2.4, 1.5], [11.2, 6.5, 1.1], { kind: "ask", lift: 0.6 })] },

      { short: "ABAC", chapter: "technique", title: "태그가 같으면 허용: ABAC",
        body: ["RBAC(역할 기반): 직무별 역할에 권한. 단순하지만 팀·리소스가 늘면 역할·정책이 폭증",
               "ABAC(속성 기반): 사용자 태그와 리소스 태그를 비교함",
               ["조건: aws:ResourceTag/team이 ${aws:PrincipalTag/team}과 같을 때만 허용", "사람과 리소스가 늘어도 정책 수가 늘지 않음. 새 리소스에도 태그만 맞으면 자동 적용", "태그 관리 규칙이 엄격해야 함"],
               "TBAC(태그 기반): Lake Formation LF-Tag처럼 리소스 태그로 권한"],
        callout: { kind: "tip", text: "‘팀 태그와 리소스 태그가 같을 때만 허용’, ‘팀이 늘어도 정책을 늘리지 않음’ → ABAC. RBAC는 정책 폭증" },
        changes: ["+ 사람 둘: team=sales · team=hr", "+ 정책 하나: 태그 비교", "+ 리소스 셋: 태그가 같은 것만 열림"],
        panel: { title: "ABAC 정책 예 · 세 방식 비교", html: P_ABAC },
        scene: [...ground,
          person("p-sales", 1.4, 2.6, ["team=sales"], { mat: "p-a", info: "영업 분석가: 사용자 태그 team=sales" }),
          person("p-hr", 1.4, 7.6, ["team=hr"], { mat: "p-c", info: "인사 분석가: 사용자 태그 team=hr" }),
          ...svc("pol", 4.8, 4.4, 2.2, 1.4, 0.3, ["정책 하나", "ResourceTag = PrincipalTag"], { mat: "m-doc", tone: "accent", info: "ABAC 정책 하나: aws:ResourceTag/team이 사용자의 aws:PrincipalTag/team과 같을 때만 s3:GetObject 허용" }),
          slab("r1", 10.4, 0.6, 3.6, 2.4, "sales-lake/ 데이터: 리소스 태그 team=sales"),
          slab("r2", 10.4, 4.0, 3.6, 2.4, "hr-data/ 데이터: 리소스 태그 team=hr"),
          slab("r3", 10.4, 7.4, 3.6, 2.4, "새로 만든 sales-agg/: 태그 team=sales만 붙이면 정책 수정 없이 열림"),
          tag("r1", [14.0, 1.8, 0.2], ["sales-lake · team=sales"], { side: "right" }),
          tag("r2", [14.0, 5.2, 0.2], ["hr-data · team=hr"], { side: "right" }),
          tag("r3", [14.0, 8.6, 0.2], ["새 sales-agg · team=sales"], { side: "right", tone: "good" }),
          link("s1", [1.4, 2.6, 1.6], [12.2, 1.8, 0.2], { flow: true, lift: 1.0 }),
          link("s3", [1.4, 2.6, 1.6], [12.2, 8.6, 0.2], { flow: true, lift: 1.6 }),
          link("h2", [1.4, 7.6, 1.6], [12.2, 5.2, 0.2], { flow: true, lift: 0.8 }),
          link("h1", [1.4, 7.6, 1.6], [11.0, 2.4, 0.2], { kind: "claim", lift: 2.2, label: "태그 다름 → 거부" })] },

      { short: "액세스 포인트", chapter: "technique", title: "버킷 정책이 너무 길면 액세스 포인트",
        body: ["데이터 레이크 버킷 하나를 수십 개 팀·앱이 쓰면 버킷 정책이 길어져 크기 한도에 가까워짐",
               "S3 액세스 포인트: 팀·앱마다 별도 접근 지점과 정책",
               ["하나의 거대한 버킷 정책을 나눠 관리함", "모두 같은 버킷을 가리킴. 사본 없는 제자리 공유"],
               "퍼블릭 액세스 차단(Block Public Access)은 계정·버킷 수준에서 켬"],
        callout: { kind: "warn", text: "‘버킷 정책이 너무 김, 팀별로 관리’ → S3 액세스 포인트. ACL로 나누기는 오답" },
        changes: ["+ 팀 셋 · 액세스 포인트 셋", "+ 버킷 하나 · 사본 없음", "− 거대한 버킷 정책"],
        panel: { title: "버킷 정책 하나 vs 액세스 포인트", html: P_AP },
        scene: [...ground,
          slab("bkt", 11.0, 1.4, 4.0, 8.0, "데이터 레이크 버킷 하나: 액세스 포인트 셋이 모두 이 버킷을 가리킴"),
          tag("bkt", [14.8, 1.8, 0.2], ["레이크 버킷 하나"], { side: "right" }),
          ...[["마케팅", 2.6, "AP · 마케팅 정책"], ["재무", 5.2, "AP · 재무 정책"], ["ML 앱", 7.8, "AP · ML 앱 정책"]].flatMap(([who, y, ap], i) => [
            person("t" + i, 1.2, y, [who], { mat: ["p-a", "p-c", "p-b"][i], info: `${who}: 자기 액세스 포인트로만 버킷에 들어옴` }),
            flat("ln" + i, 1.8, y - 0.5, 9.2, 1.0, "road", `${who} 전용 접근 길`),
            gate("ap" + i, 8.4, y - 0.6, y + 0.6, `S3 액세스 포인트(${who}): 이 팀·앱만의 접근 지점과 정책`),
            tag("ap" + i, [8.4, y, 1.3], [ap], { tone: "accent" }),
            link("f" + i, [8.6, y, 0.6], [12.4, y, 0.2], { flow: true, lift: 0.4 })]),
          ...svc("bp", 12.0, 9.4, 2.0, 0.9, 0.3, "버킷 정책 · 한도 근접", { mat: "m-doc", tone: "warn", dim: true, info: "예전 방식: 모든 팀의 문장이 쌓인 거대한 버킷 정책. 크기 한도에 가까움" })] },

      { short: "LF 필터", chapter: "concept", title: "행·열·셀은 Lake Formation이 거름",
        body: ["S3 버킷 정책·IAM 정책은 파일(객체) 단위임. 컬럼 단위 제어가 안 됨",
               "Lake Formation: Glue Data Catalog 리소스(데이터베이스, 테이블, 컬럼)에 SQL처럼 GRANT·REVOKE",
               "데이터 필터",
               ["행 필터: 지점 관리자는 자기 지점 행만", "열 포함·제외: 마케팅팀은 연락처 열 제외", "셀 수준 보안: 행 필터와 열 제한을 함께"],
               "분석가 역할: IAM은 서비스·버킷 단위(Athena 사용, S3 읽기), Lake Formation은 테이블의 행·열 단위",
               "Athena, Redshift Spectrum, EMR, Glue가 같은 권한을 따름"],
        callout: { kind: "warn", text: "‘부서마다 보이는 행이 달라야 함’ → Lake Formation 행 필터(또는 Redshift RLS, Quick RLS). S3 버킷 정책은 오답" },
        changes: ["+ 관문 둘: IAM(서비스·버킷) · Lake Formation(행·열)", "+ 고객 테이블: 연락처 열 차단 · 다른 지점 행 흐림"],
        panel: { title: "누구에게 어떤 필터", html: P_LF },
        ox: { q: "마케팅팀이 고객 테이블의 연락처 열만 못 보게 하려면 S3 버킷 정책에서 그 열을 거부한다", a: false, why: "버킷 정책은 객체(파일) 단위임. 열·행 단위는 Lake Formation 데이터 필터(열 제외·행 필터)" },
        scene: (() => {
          const Y = 4.4, COLS = [["지점", 1.2], ["이름", 3.2], ["연락처", 5.2], ["금액", 7.2]], ROWS = [[8.6, "강남"], [10.2, "강남"], [11.8, "부산"], [13.4, "부산"]];
          const cells = [];
          ROWS.forEach(([x, br], r) => COLS.forEach(([c, y], k) => {
            const blockCol = c === "연락처", other = br !== "강남";
            cells.push(blockCol ? flat(`c${r}${k}`, x, y, 1.5, 1.9, "hot", `연락처 열: 열 제외로 보이지 않음 (${br} 행)`)
              : slab(`c${r}${k}`, x, y, 1.5, 1.9, other ? `${br} 지점 행: 행 필터로 보이지 않음` : `${br} 지점 행의 ${c}: 보임`, other ? "m-lot" : "m-subject", { dim: other }));
          }));
          return [...ground,
            person("ana", 0.8, Y, ["마케팅 분석가 · 강남"], { mat: "p-a", info: "강남 지점 마케팅 분석가: 연락처 열 제외 + 지점 = 강남 행 필터" }),
            flat("lane", 1.4, Y - 0.6, 6.8, 1.2, "road", "Athena 조회가 지나는 길"),
            gate("iam", 3.4, Y - 0.6, Y + 0.6, "IAM: 서비스·버킷 단위. Athena 사용, S3 읽기 허용"),
            gate("lf", 6.2, Y - 0.6, Y + 0.6, "Lake Formation: 테이블의 행·열 단위. 데이터 필터(열 제외, 행 필터)"),
            tag("iam", [3.4, Y - 0.6, 1.3], ["IAM · Athena · S3 읽기"]),
            tag("lf", [6.2, Y - 0.6, 1.3], ["Lake Formation · 행·열"], { tone: "accent" }),
            ...cells,
            tag("col", [14.9, 6.1, 0.2], ["연락처 열 · 열 제외"], { tone: "warn", side: "right" }),
            tag("rows", [14.9, 1.4, 0.2], ["부산 행 · 행 필터"], { side: "right" }),
            { t: "runner", kind: "packet", route: [[1.2, Y], [8.2, Y]], base: "SELECT * 조회",
              gates: [{ at: [3.4, Y], label: "Athena · S3 OK" }, { at: [6.2, Y], label: "강남 행 · 3개 열" }], stop: "end" }];
        })() },

      { short: "LF-Tag", chapter: "technique", title: "수천 테이블은 LF-Tag로",
        body: ["LF-Tag(TBAC): 데이터베이스·테이블·컬럼에 태그를 붙이고 태그 식으로 권한",
               ["예: domain=sales 테이블은 영업 분석가에게 SELECT", "예: 민감 컬럼에 태그를 붙여 볼 수 있는 역할을 따로 정함"],
               "하위 리소스로 상속됨: 데이터베이스에 붙인 태그가 그 안의 테이블·컬럼에 적용",
               "태그로 권한을 주면 새 테이블에도 자동 적용됨",
               "수천 개 테이블·컬럼 권한을 몇 개 태그로 관리함. 태그 체계 설계가 먼저임"],
        callout: { kind: "tip", text: "‘수천 테이블 권한을 태그로’ → LF-Tag(TBAC). 테이블마다 GRANT는 오답" },
        changes: ["+ DB에 태그 domain=sales", "+ 테이블이 태그를 물려받음", "+ 새 테이블도 자동으로 열림"],
        panel: { title: "테이블마다 GRANT vs LF-Tag", html: P_TAG },
        ox: { q: "LF-Tag 식으로 권한을 주면 나중에 만든 테이블에도 태그만 맞으면 권한이 자동으로 적용된다", a: true, why: "맞음. 태그로 준 권한은 새 테이블에도 자동 적용되고, 데이터베이스의 태그는 하위 테이블·컬럼으로 상속됨" },
        scene: [...ground,
          slab("db", 0.8, 1.6, 7.0, 7.0, "데이터베이스 sales: LF-Tag domain=sales. 안의 테이블·컬럼이 태그를 물려받음", "m-doc"),
          tag("db", [0.9, 8.0, 0.2], ["DB sales · domain=sales"], { tone: "accent" }),
          ...[["t1", 1.4, 2.2, "orders"], ["t2", 4.6, 2.2, "customers"], ["t3", 1.4, 5.4, "refunds"]].map(([id, x, y, n]) =>
            ({ t: "box", id, x, y, w: 2.6, d: 2.6, h: 0.5, mat: "m-subject", info: `테이블 ${n}: DB의 domain=sales 태그를 물려받음` })),
          { t: "box", id: "t-new", x: 4.6, y: 5.4, w: 2.6, d: 2.6, h: 0.5, mat: "m-lb", info: "새로 만든 테이블: 태그가 상속돼 따로 GRANT하지 않아도 영업 분석가가 조회함" },
          tag("t-new", [5.9, 6.7, 0.6], ["새 테이블 · 자동 적용"], { tone: "good" }),
          { t: "box", id: "pii", x: 4.6, y: 2.2, w: 0.8, d: 2.6, h: 0.9, mat: "m-lc", info: "customers의 민감 컬럼: 별도 LF-Tag를 붙여 볼 수 있는 역할을 따로 정함" },
          tag("pii", [5.0, 2.2, 1.0], ["민감 컬럼 · 별도 태그"], { tone: "warn" }),
          ...svc("expr", 10.4, 2.0, 2.4, 1.4, 0.3, ["GRANT SELECT", "LF-Tag 식 · domain=sales"], { mat: "m-doc", tone: "accent", info: "LF-Tag 식으로 준 권한: domain=sales인 모든 테이블에 SELECT" }),
          person("ana", 12.6, 7.6, ["영업 분석가"], { mat: "p-a", info: "영업 분석가: 태그 식 권한 하나로 sales의 테이블을 모두 조회" }),
          link("g", [11.6, 2.7, 0.4], [7.0, 4.0, 0.3], { kind: "ask", lift: 1.0 }),
          link("q", [12.6, 7.6, 1.5], [5.9, 6.7, 0.5], { flow: true, lift: 1.2 })] },

      { short: "Redshift", chapter: "concept", title: "Redshift 안에서는 GRANT·RLS",
        body: ["사용자, 그룹, 역할(RBAC)에 GRANT로 스키마·테이블·컬럼 권한",
               ["열 단위: GRANT SELECT (col1, col2) ON table TO ...", "ALTER DEFAULT PRIVILEGES: 앞으로 만들어질 테이블에 자동으로 권한 부여", "RBAC: CREATE ROLE, GRANT ROLE. 시스템 역할(sys:dba, sys:secadmin 등)"],
               "행 수준 보안(RLS): 사용자에 따라 보이는 행을 제한함",
               ["CREATE RLS POLICY → ATTACH RLS POLICY → ALTER TABLE ... ROW LEVEL SECURITY ON"],
               "동적 데이터 마스킹: 조회 시점에 컬럼 값을 가림(4.3)",
               "IAM 인증·Identity Center 연동으로 DB 사용자 비밀번호 관리 부담을 줄임"],
        callout: { kind: "warn", text: "RLS 정책은 만들고(CREATE) 붙인(ATTACH) 뒤 테이블에서 ROW LEVEL SECURITY ON까지 해야 적용됨" },
        changes: ["+ 관문 셋: CREATE · ATTACH · RLS ON", "+ 역할 둘: 지점장 · 마케팅", "+ 새 테이블: 기본 권한"],
        panel: { title: "Redshift 권한 명령", html: P_RS },
        scene: [...ground,
          flat("lane", 0.4, 1.8, 9.8, 1.2, "road", "RLS 정책이 적용되기까지의 순서"),
          ...[[2.6, "① CREATE RLS POLICY", "행 조건을 담은 RLS 정책을 만듦"], [5.2, "② ATTACH · 역할에", "정책을 테이블과 역할·사용자에 붙임"], [7.8, "③ RLS ON", "ALTER TABLE ... ROW LEVEL SECURITY ON: 테이블에서 RLS를 켬"]].flatMap(([x, n, info], i) => [
            gate("g" + i, x, 1.8, 3.0, n + ": " + info), tag("g" + i, [x, 1.8, 1.6], [n], { tone: "accent", info })]),
          ...svc("rs", 10.8, 1.4, 3.2, 3.0, 2.0, ["Redshift", "sales.customer"], { info: "Redshift 테이블 sales.customer: RLS가 켜지면 역할마다 보이는 행이 다름" }),
          { t: "runner", kind: "packet", route: [[0.6, 2.4], [10.6, 2.4]], base: "지점 조건",
            gates: [{ at: [2.6, 2.4], label: "정책 만듦" }, { at: [5.2, 2.4], label: "역할에 붙임" }, { at: [7.8, 2.4], label: "테이블에 적용" }], stop: "end" },
          person("mgr", 8.6, 8.4, ["지점장 역할 · 자기 지점 행"], { mat: "p-a", info: "지점장 역할: RLS 정책으로 자기 지점 행만 보임" }),
          person("mkt", 12.0, 9.4, ["마케팅 역할 · 허용 열만"], { mat: "p-c", info: "마케팅 역할: GRANT SELECT (열 목록)으로 연락처를 뺀 열만 보임" }),
          link("m1", [8.6, 8.4, 1.5], [12.0, 3.4, 1.8], { kind: "ask", lift: 0.6 }),
          link("m2", [12.0, 9.4, 1.5], [12.6, 3.6, 1.6], { kind: "ask", lift: 0.6 }),
          { t: "box", id: "newt", x: 2.0, y: 6.4, w: 2.0, d: 1.6, h: 0.6, mat: "m-lb", info: "앞으로 만들 테이블: ALTER DEFAULT PRIVILEGES로 만들어지는 순간 권한이 붙음" },
          tag("newt", [3.0, 7.2, 0.7], ["새 테이블 · DEFAULT PRIVILEGES"], { tone: "good" })] },

      { short: "교차 계정", chapter: "concept", title: "다른 계정에는 복사 없이 공유",
        body: ["Lake Formation 교차 계정 공유: 다른 계정에 테이블·데이터베이스를 공유함. 데이터를 복사하지 않음",
               ["이름 기반 리소스 공유(AWS RAM 사용) 또는 LF-Tag 기반 공유", "받는 계정은 리소스 링크를 만들어 자기 카탈로그에서 씀"],
               "데이터 메시 구조(생산자 계정 ↔ 중앙 거버넌스 ↔ 소비자 계정)의 기반",
               "정책으로 다른 계정 리소스에 접근할 때는 호출하는 쪽 자격 증명 정책과 리소스 정책이 둘 다 허용해야 함"],
        callout: { kind: "tip", text: "‘복사 없이 다른 계정에 테이블 공유’ → Lake Formation 교차 계정 공유 + 리소스 링크" },
        changes: ["+ 계정 셋: 생산자 · 중앙 거버넌스 · 소비자", "+ AWS RAM 공유 → 리소스 링크", "+ 데이터는 생산자 S3에 그대로"],
        panel: { title: "데이터 메시의 세 계정", html: P_XACC },
        scene: [...ground,
          flat("prod", 0.3, 0.3, 4.6, 10.0, "fence", "생산자 계정: 데이터(S3)와 테이블을 만듦"),
          flat("gov", 5.4, 0.3, 4.4, 10.0, "fence", "중앙 거버넌스 계정: Lake Formation으로 권한을 한곳에서 관리"),
          flat("cons", 10.3, 0.3, 4.8, 10.0, "fence", "소비자 계정: 리소스 링크로 공유받은 테이블을 조회"),
          tag("prod", [0.8, 9.8, 0.1], ["생산자"]),
          tag("gov", [5.9, 9.8, 0.1], ["중앙 거버넌스"]),
          tag("cons", [10.8, 9.8, 0.1], ["소비자"]),
          slab("s3", 1.0, 1.0, 3.2, 3.2, "생산자의 S3 데이터: 복사하지 않고 그대로 둠"),
          tag("s3", [2.6, 2.6, 0.2], ["S3 데이터 · 복사 없음"]),
          ...svc("cat", 1.4, 6.0, 2.4, 1.4, 0.4, "테이블 · 카탈로그", { mat: "m-doc", info: "생산자의 Glue Data Catalog 테이블" }),
          ...svc("lf", 6.6, 4.4, 2.0, 2.0, 1.4, "Lake Formation", { mat: "m-subject", tone: "accent", info: "중앙 거버넌스의 Lake Formation: 권한을 한곳에서 정하고 다른 계정에 공유" }),
          link("reg", [2.6, 6.7, 0.5], [7.6, 5.4, 1.5], { kind: "ask", lift: 0.7 }),
          ...svc("rl", 11.0, 5.8, 2.2, 1.4, 0.4, ["리소스 링크", "AWS RAM으로 받음"], { mat: "m-doc", tone: "good", info: "소비자 계정의 리소스 링크: 공유받은 테이블을 자기 카탈로그에서 가리킴" }),
          link("ram", [7.6, 5.4, 1.5], [12.1, 6.5, 0.5], { kind: "ask", lift: 0.8 }),
          ...svc("ath", 11.6, 1.4, 1.8, 1.4, 0.8, "Athena", { info: "소비자 계정의 Athena: 리소스 링크로 조회" }),
          link("rd", [12.5, 2.1, 0.9], [2.6, 2.6, 0.2], { flow: true, lift: 1.6 })] },

      { short: "디테일 ①", chapter: "detail", title: "실전 디테일 ① Lake Formation 세부",
        body: ["권한 두 종류",
               ["카탈로그 권한: CREATE_TABLE, ALTER, DROP, DESCRIBE", "데이터 권한: SELECT, INSERT, DELETE", "grantable 옵션으로 재위임 허용"],
               "S3 위치를 Lake Formation에 등록해야 데이터 접근을 LF가 통제함. 그 위치에 테이블을 만들려면 데이터 위치 권한이 필요함",
               "기본 설정은 IAMAllowedPrincipals 그룹에 Super 권한이 있어 IAM 권한만으로 동작함",
               ["LF 권한을 실제로 적용하려면 이 기본 권한을 해제함", "단계적 전환은 하이브리드 접근 모드"],
               "LF-Tag는 하위 리소스로 상속됨"],
        callout: { kind: "warn", text: "‘LF로 일부 열만 줬는데 모든 열이 보임’ → IAMAllowedPrincipals 기본 권한이 남아 있음. 해제가 답" },
        changes: ["+ 위 길: IAMAllowedPrincipals · Super → 모든 열", "+ 아래 길: LF 권한 → 허용 열만", "+ S3 위치 등록"],
        panel: { title: "Lake Formation 세부", html: P_D1 },
        ox: { q: "Lake Formation에서 일부 열만 SELECT를 줬는데 모든 열이 보이면 IAMAllowedPrincipals의 기본 Super 권한을 의심한다", a: true, why: "맞음. 기본 설정은 IAM 권한만으로 동작함. 이 기본 권한을 해제해야 LF 권한이 실제로 적용됨" },
        scene: [...ground,
          person("ana", 0.8, 5.0, ["분석가 · 열 3개"], { mat: "p-a", info: "분석가: LF로 고객 테이블의 열 3개만 SELECT를 받음" }),
          flat("la", 1.4, 2.0, 8.6, 1.2, "road", "IAM 권한만으로 들어오는 길: 기본 설정이면 열려 있음"),
          flat("lb", 1.4, 6.8, 8.6, 1.2, "road", "Lake Formation 권한을 거치는 길"),
          link("pa", [0.8, 5.0, 1.5], [1.8, 2.6, 0.2], { kind: "ask", lift: 0.4 }),
          link("pb", [0.8, 5.0, 1.5], [1.8, 7.4, 0.2], { kind: "ask", lift: 0.4 }),
          gate("super", 5.6, 2.0, 3.2, "IAMAllowedPrincipals · Super: 기본 설정. IAM 권한만으로 모든 열이 열림. 해제해야 LF 권한이 적용됨", true),
          gate("lfp", 5.6, 6.8, 8.0, "Lake Formation 권한: 열 3개 SELECT. 이 길만 남아야 함"),
          tag("super", [5.6, 2.0, 1.6], ["IAMAllowedPrincipals", "Super 권한 · 기본값"], { tone: "warn" }),
          tag("lfp", [5.6, 6.8, 1.3], ["LF 권한 · 열 3개"], { tone: "good" }),
          slab("tbl", 10.6, 1.4, 4.4, 7.2, "고객 테이블: S3 위치가 Lake Formation에 등록되어 있어야 LF가 데이터 접근을 통제함"),
          tag("tbl", [14.8, 4.2, 0.2], ["S3 위치 · LF에 등록"], { side: "right" }),
          { t: "runner", kind: "packet", route: [[1.6, 2.6], [11.4, 2.6]], base: "SELECT", tone: "warn",
            gates: [{ at: [5.6, 2.6], label: "IAM만으로 통과 · 모든 열" }], stop: "end" },
          ...svc("fix", 6.4, 9.0, 2.6, 1.0, 0.3, "기본 권한 해제 · 하이브리드 모드", { mat: "m-doc", tone: "good", info: "해결: IAMAllowedPrincipals의 기본 Super 권한을 해제. 단계적으로 옮기려면 하이브리드 접근 모드" }),
          link("fix-g", [7.7, 9.5, 0.4], [5.8, 3.0, 1.0], { kind: "ask", lift: 1.4 })] },

      { short: "디테일 ②", chapter: "detail", title: "실전 디테일 ② 조건 키 · 정책 변수",
        body: ["자주 나오는 조건 키",
               ["네트워크 경로: aws:SourceIp, aws:SourceVpce, aws:SourceVpc", "ABAC: aws:PrincipalTag, aws:ResourceTag, aws:RequestTag, aws:TagKeys", "그 밖: aws:SecureTransport, aws:RequestedRegion, aws:MultiFactorAuthPresent", "S3·KMS: s3:prefix, s3:x-amz-server-side-encryption, kms:ViaService"],
               "정책 변수: ${aws:username}, ${aws:PrincipalTag/team}으로 사용자별 경로를 정책 하나에 씀",
               "조직 전체 리전 제한은 SCP + aws:RequestedRegion. 글로벌 서비스는 빼고 씀(4.5)",
               "IAM Access Analyzer로 미사용 권한을 찾아 정책을 다시 좁힘"],
        callout: { kind: "tip", text: "‘사용자마다 자기 폴더만’ → 정책 변수 ${aws:username}. 사용자마다 정책을 따로 만들지 않음" },
        changes: ["+ 버킷의 home/ 폴더 셋", "+ 정책 하나: home/${aws:username}/*", "+ 사용자 셋이 자기 폴더로만"],
        panel: { title: "조건 키 · 정책 변수", html: P_D2 },
        scene: [...ground,
          ...svc("pol", 1.0, 8.4, 2.8, 1.4, 0.3, ["정책 하나", "home/${aws:username}/*"], { mat: "m-doc", tone: "accent", info: "정책 변수 ${aws:username}: 요청한 사용자 이름이 경로에 들어가 사용자마다 자기 폴더만 허용" }),
          slab("bkt", 9.6, 0.6, 5.4, 9.4, "home-bucket: 사용자별 폴더가 있는 버킷", "m-lot"),
          tag("bkt", [9.6, 10.0, 0.2], ["home-bucket"]),
          ...[["kim", 1.4], ["lee", 4.6], ["park", 7.8]].flatMap(([u, y], i) => [
            slab("h" + i, 10.4, y, 3.8, 1.8, `home/${u}/: ${u}만 읽고 씀`),
            tag("h" + i, [14.2, y + 0.9, 0.2], [`home/${u}/`], { side: "right" }),
            person("u" + i, 7.8, y + 0.9, [u], { mat: ["p-a", "p-c", "p-b"][i], info: `${u}: 같은 정책이지만 경로가 home/${u}/로 바뀜` }),
            link("l" + i, [7.8, y + 0.9, 1.5], [12.3, y + 0.9, 0.2], { flow: true, lift: 0.6 })]),
          link("p-u", [2.4, 9.1, 0.4], [7.8, 8.7, 1.2], { kind: "ask", lift: 0.6 })] },

      { short: "정리", chapter: "recap", title: "정리: 좁히고, 상한을 알고, 잘게 거름",
        body: ["최소 권한: 액션·리소스 ARN·조건. 기록으로 정책을 만들고 외부 공유를 찾는 건 IAM Access Analyzer",
               "평가: 명시적 Deny 우선, 기본값은 거부. 다른 계정은 자격 증명 정책과 리소스 정책이 둘 다 허용",
               "상한: SCP(계정)·RCP(리소스)·권한 경계(주체)는 권한을 주지 않음. 역할 생성 위임은 권한 경계",
               "확장: ABAC(태그 비교), S3 액세스 포인트(팀별 정책), LF-Tag(수천 테이블)",
               "행·열: Lake Formation 데이터 필터, Redshift는 GRANT(열)·RLS(행). LF가 안 먹으면 IAMAllowedPrincipals 해제"],
        callout: { kind: "tip", text: "아래 ‘이 내용을 묻는 문제’에서 Task 4.2 문제로 바로 갈 수 있음" },
        topics: [T],
        panel: { title: "시험 직전 표 · 권한 부여", html: P_RECAP },
        scene: overview(true) },

      { short: "시험 문제", chapter: "exam", title: "버킷 정책은 허용했는데",
        body: ["계정 B의 분석 역할이 계정 A의 보고서 버킷(SSE-S3)에서 reports/ 객체를 읽어야 한다. 계정 A의 버킷 정책은 이미 계정 B의 그 역할에 s3:GetObject를 허용한다. 그런데 계정 B에서 읽으면 AccessDenied가 난다. 가장 알맞은 조치는?"],
        quiz: { options: EXAM, explain: "<p>다른 계정의 리소스는 리소스 쪽 리소스 정책(계정 A의 버킷 정책)과 호출하는 쪽 자격 증명 정책(계정 B의 역할 정책)이 둘 다 허용해야 함. SCP·권한 경계는 상한만 정하고 권한을 주지 않음. Principal \"*\"는 버킷을 넓게 열 뿐 빠진 자격 증명 정책을 채우지 못함</p>" },
        scene: ({ opt }) => examScene(opt) },
    ],
  });
})();
