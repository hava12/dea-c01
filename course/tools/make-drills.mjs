// 학습서(book/book.html)의 문제 은행 QS 를 읽어 src/drills.js 를 만든다. 문제를 고치면 book.html 을 고치고 이걸 다시 돌린다.
// 쓰는 법: node course/tools/make-drills.mjs
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const book = fs.readFileSync(path.join(root, "book", "book.html"), "utf8");
const js = [...book.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]).find((s) => s.includes("const QS"));
// 화면 코드가 DOM 을 만져도 멈추지 않게: 무엇을 읽든 부르든 같은 빈 객체를 돌려주는 대역
const any = new Proxy(function () {}, {
  get: (t, k) => (k === Symbol.toPrimitive ? () => "" : k === Symbol.iterator ? function* () {} : k === "length" ? 0 : any),
  apply: () => any, construct: () => any, set: () => true,
});
const ctx = { document: any, window: any, localStorage: any, matchMedia: () => any, addEventListener() {}, requestAnimationFrame() {}, setTimeout() {}, setInterval() {}, clearInterval() {}, clearTimeout() {}, Date, Math, JSON, console };
vm.createContext(ctx);
// 학습서 스크립트는 { … } 블록 하나라 QS 를 블록 끝에서 꺼냄
try { vm.runInContext(js.replace(/\}\s*$/, "\n;globalThis.__QS = QS;\n}"), ctx); } catch (e) { throw new Error("학습서 스크립트 실행 실패: " + e.message); }
const QS = ctx.__QS;

// 문제마다 Task: 학습서에서 그 내용을 가르치는 절을 따름 (2026-12-18 분류)
const TASK = {
  d1: ["1.1", "1.1", "1.1", "1.2", "1.2", "1.1", "1.1", "1.3", "1.2", "1.1"],
  d1h: ["1.1", "1.2", "1.2", "1.1", "1.3", "1.4", "1.2", "1.1", "1.4", "1.1"],
  d2: ["2.4", "2.3", "2.1", "2.1", "2.1", "2.2", "2.3", "2.1", "2.4", "2.1"],
  d2h: ["2.1", "2.4", "2.1", "2.3", "2.3", "2.1", "2.1", "2.2", "2.2", "2.4"],
  d3: ["3.1", "3.3", "3.3", "3.4", "3.4", "3.3", "3.2", "3.2", "3.2", "3.2"],
  d3h: ["3.3", "3.3", "3.3", "3.1", "3.3", "3.3", "3.3", "3.1", "3.1", "3.3"],
  d4: ["4.1", "4.2", "4.3", "4.3", "4.5", "4.5", "4.4", "4.2", "4.5", "4.4"],
  d4h: ["4.1", "4.2", "4.3", "4.3", "4.1", "4.3", "4.1", "4.2", "4.3", "4.1"],
  m1: ["1.1", "1.1", "1.1", "1.1", "1.1", "1.1", "1.2", "1.2", "1.3", "1.3", "1.3", "1.4", "1.4", "1.1", "1.2", "1.2", "1.1"],
  m2: ["2.4", "2.1", "2.1", "2.4", "2.1", "2.3", "2.3", "1.2", "2.1", "2.1", "2.2", "2.1", "2.2"],
  m3: ["3.1", "3.1", "3.3", "3.3", "3.3", "3.3", "3.4", "3.4", "3.2", "3.1", "3.3"],
  m4: ["4.1", "4.2", "4.1", "4.3", "4.3", "4.4", "4.5", "4.5", "4.2"],
};
for (const k of Object.keys(QS)) if (!TASK[k] || TASK[k].length !== QS[k].length) throw new Error(`분류 수가 맞지 않음: ${k} ${QS[k].length}개 / ${TASK[k] && TASK[k].length}`);

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const pack = (k) => QS[k].map(([q, o, a, why], i) => [esc(q), o.map(esc), a, esc(why), TASK[k][i]]);

// 모의고사 A: 도메인 1~4 의 50문항(17·13·11·9)을 비중이 고르게 섞이도록 정해 둔 순서로. 시드가 같으면 늘 같은 순서
let seed = 20261218;
const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pools = ["m1", "m2", "m3", "m4"].map((k) => shuffle(QS[k].map((_, i) => [k, i])));
const total = pools.reduce((s, p) => s + p.length, 0), used = [0, 0, 0, 0], order = [];
for (let n = 1; n <= total; n++) { // 매 순간 비중대로 나와야 할 수보다 가장 뒤처진 도메인에서 하나
  let best = -1, gap = -Infinity;
  pools.forEach((p, d) => { if (used[d] < p.length) { const g = (n * p.length) / total - used[d]; if (g > gap) { gap = g; best = d; } } });
  order.push(pools[best][used[best]++]);
}

const data = { d1: pack("d1"), d1h: pack("d1h"), d2: pack("d2"), d2h: pack("d2h"), d3: pack("d3"), d3h: pack("d3h"), d4: pack("d4"), d4h: pack("d4h"),
  mock: order.map(([k, i]) => pack(k)[i]) };
const out = `/* 문제 풀이: 학습서(book.html)의 문제 은행을 그대로 옮김 — 이 파일은 course/tools/make-drills.mjs 가 만든다. 고치지 말고 다시 만들 것
 * 항목 [문제, [보기 넷], 정답(0부터), 풀이, Task]. Task 는 학습서에서 그 내용을 가르치는 절(수업)이며, 같은 Task 의 수업 '정리' 단계와 서로 링크된다
 * 모의고사 A 는 m1~m4(17·13·11·9문항)를 비중이 고르게 섞이도록 정해 둔 순서(시드 20261218)로 늘어놓음 */
(() => {
  const NAME = { "1.1": "데이터 수집", "1.2": "데이터 변환과 처리", "1.3": "파이프라인 오케스트레이션", "1.4": "프로그래밍 개념",
    "2.1": "데이터 저장소 선택", "2.2": "데이터 카탈로그", "2.3": "데이터 수명 주기", "2.4": "데이터 모델과 스키마 진화",
    "3.1": "데이터 처리 자동화", "3.2": "데이터 분석", "3.3": "파이프라인 유지·모니터링", "3.4": "데이터 품질",
    "4.1": "인증", "4.2": "권한 부여", "4.3": "암호화와 마스킹", "4.4": "감사 로그", "4.5": "개인정보와 거버넌스" };
  const D = ${JSON.stringify(data, null, 0).replace(/\],\[/g, "],\n    [").replace(/":\[\[/g, '": [\n    [').replace(/\]\],"/g, "]],\n  \"")};
  const items = (k) => D[k].map(([q, o, a, why, t]) => ({ q, o, a, why, topic: "Task " + t + " · " + NAME[t] }));
  const sets = [
    ["q1", "1장", "수집·변환", "d1", "d1h"], ["q2", "2장", "저장소", "d2", "d2h"],
    ["q3", "3장", "운영·분석", "d3", "d3h"], ["q4", "4장", "보안·거버넌스", "d4", "d4h"],
  ];
  for (const [unit, ch, name, a, b] of sets) {
    Course.drill({ id: unit + "-a", unit, order: 1, title: ch + " 연습문제", summary: name + " 도메인의 기본 시나리오 10문항. 틀리면 다시 고르고, 맞히면 풀이와 관련 수업이 나옴" }, items(a));
    Course.drill({ id: unit + "-b", unit, order: 2, title: ch + " 심화 문제", summary: name + " 도메인에서 보기 둘이 모두 그럴듯한 함정 문항 10개" }, items(b));
  }
  Course.drill({ id: "qm-a", unit: "qm", order: 1, title: "모의고사 A", summary: "장 연습문제와 겹치지 않는 50문항. 도메인 비중(17·13·11·9)대로 섞음. 시간을 재려면 ‘책으로 보기’의 모의고사를 씀" }, items("mock"));
})();
`;
fs.writeFileSync(path.join(root, "course", "src", "drills.js"), out);
const count = Object.values(data).reduce((s, a) => s + a.length, 0) - data.mock.length + data.mock.length;
console.log(`src/drills.js · 문항 ${Object.entries(data).reduce((s, [k, a]) => s + a.length, 0)}개 (모의고사 ${data.mock.length}) · 모의고사 앞 10문항 도메인: ${order.slice(0, 10).map(([k]) => k[1]).join("")}`);
