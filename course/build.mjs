// 코스 조립: src/00-engine.html + src/*.js + src/lessons/*.js → site/index.html (한 파일)
// 조립하기 전에 모든 수업을 Node 안에서 실제 엔진으로 돌려 본다: 단계 모양, 문제 정답 수, 모든 장면(문제는 보기마다)을 SVG 로 그려 보고
// 달리는 것의 문 자리가 길 위에 있는지까지. 문제가 있으면 조립하지 않고 멈춘다(경고는 출력만).
// 쓰는 법: node course/build.mjs          (조립 + site/book.html 복사)
//          node course/build.mjs --check  (검사만)
//          node course/build.mjs --only d2- --out p-d2   (수업 파일 이름이 d2- 로 시작하는 것만 넣어 site/p-d2/index.html 로 미리 보기.
//                                                         여럿이면 --only d2-1,d2-2. 다른 사람이 고치는 중인 파일 때문에 막히지 않게)
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const src = path.join(here, "src"), site = path.join(here, "..", "site");
const arg = (k) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const only = arg("--only") ? arg("--only").split(",") : null, outDir = arg("--out");
const lessonFiles = fs.readdirSync(path.join(src, "lessons")).filter((f) => f.endsWith(".js") && (!only || only.some((p) => f.startsWith(p)))).sort().map((f) => "lessons/" + f);
const storyFiles = lessonFiles.map((f) => f.replace("lessons/", "story/")).filter((f) => fs.existsSync(path.join(src, f)));
const order = ["world.js", "terms.js", ...lessonFiles, ...storyFiles, "drills.js"].filter((f) => fs.existsSync(path.join(src, f)));
const engine = fs.readFileSync(path.join(src, "00-engine.html"), "utf8");
const engineJS = engine.slice(engine.lastIndexOf("<script>") + 8, engine.lastIndexOf("</script>"));

// ── 검사 ──────────────────────────────────────────────────────────────
const errors = [], warns = [];
const ctx = {
  console, Math, JSON, Set, Map, Array, Object, String, Number, Error, RegExp, Infinity, NaN, isFinite, parseInt, parseFloat, TextEncoder,
  matchMedia: () => ({ matches: false }), requestAnimationFrame: () => 0, cancelAnimationFrame: () => {}, performance: { now: () => 0 },
  document: { hidden: true, getElementById: () => null, addEventListener() {}, body: { classList: { toggle() {} } } },
  localStorage: { getItem: () => null, setItem() {} }, addEventListener() {}, getComputedStyle: () => ({}), location: { hash: "" },
};
vm.createContext(ctx);
const run = (code, file) => { try { vm.runInContext(code, ctx, { filename: file }); } catch (e) { errors.push(`${file}: 실행 오류 — ${e.message}`); } };
run(engineJS + "\n;globalThis.__E = { Course, drawScene, setupAnim, CHAPTER, CALLOUT, P, VB };", "00-engine.html");
for (const f of order) run(fs.readFileSync(path.join(src, f), "utf8"), f);

const E = ctx.__E;
if (E) {
  const { Course, drawScene, setupAnim, CHAPTER, CALLOUT, VB } = E;
  const unitIds = new Set(), plans = {};
  (function walk(n) { for (const c of n.children || []) { if (c.id) { unitIds.add(c.id); if (c.plan) plans[c.id] = c.plan; } walk(c); } })(Course.tree);
  const ids = new Set(), slots = new Set();
  const T = new Set(["ground", "flat", "line", "slab", "box", "house", "vol", "doc", "factory", "gate", "person", "link", "runner", "tag"]);
  const KINDS = new Set(["db", "warehouse", "bucket", "stream", "queue", "compute", "query", "monitor", "flow", "catalog", "lock", "net", "device", "server"]);
  const num = (v) => typeof v === "number" && isFinite(v);
  const xy = (a, n) => Array.isArray(a) && a.length === n && a.every(num);
  function checkScene(where, ents) {
    if (!Array.isArray(ents)) return errors.push(`${where}: 장면이 배열이 아님`);
    let runners = 0;
    for (const e of ents) {
      const w = `${where} [${e && e.t}${e && e.id ? "#" + e.id : ""}]`;
      if (!e || !T.has(e.t)) { errors.push(`${w}: 모르는 종류`); continue; }
      if (["ground", "flat", "slab", "box", "house", "vol", "doc", "factory"].includes(e.t)) {
        if (![e.x, e.y, e.w, e.d].every(num)) errors.push(`${w}: x·y·w·d 숫자 아님`);
        if (e.t !== "ground" && e.t !== "flat" && e.t !== "slab" && !num(e.h)) errors.push(`${w}: h 없음`);
        if (e.x < -0.6 || e.y < -0.6 || e.x + e.w > 16 || e.y + e.d > 11.2) warns.push(`${w}: 바닥판 밖 (x ${e.x}~${e.x + e.w}, y ${e.y}~${e.y + e.d})`);
        if ((e.z || 0) + (e.h || 0) > 4.2) warns.push(`${w}: 너무 높음 (${(e.z || 0) + e.h})`);
      }
      if (e.t === "gate" && !(xy(e.from, 2) && xy(e.to, 2))) errors.push(`${w}: from·to 는 [x,y]`);
      if (e.kind && ["box", "house", "factory"].includes(e.t) && !KINDS.has(e.kind)) errors.push(`${w}: kind 는 ${[...KINDS].join("·")}`);
      if (e.t === "person" && !(num(e.x) && num(e.y))) errors.push(`${w}: x·y 없음`);
      if (e.t === "line" && !(xy(e.from, 3) && xy(e.to, 3))) errors.push(`${w}: from·to 는 [x,y,z]`);
      if (e.t === "link") { if (!(xy(e.from, 3) && xy(e.to, 3))) errors.push(`${w}: from·to 는 [x,y,z]`); if (e.kind && !["own", "claim", "ask"].includes(e.kind)) errors.push(`${w}: kind 는 own·claim·ask`); }
      if (e.t === "tag") { if (!xy(e.at, 3)) errors.push(`${w}: at 은 [x,y,z]`); if (!Array.isArray(e.lines) || !e.lines.every((l) => typeof l === "string")) errors.push(`${w}: lines 는 글 배열`); else if (e.lines.some((l) => l.length > 26)) warns.push(`${w}: 이름표 줄이 김 — "${e.lines.find((l) => l.length > 26)}"`); }
      if (e.label && !(Array.isArray(e.label) && e.label.every((l) => typeof l === "string"))) errors.push(`${w}: label 은 글 배열`);
      if (e.tone && !["paper", "accent", "good", "warn"].includes(e.tone)) errors.push(`${w}: tone 은 paper·accent·good·warn`);
      if (e.t === "runner") {
        runners++;
        if (!Array.isArray(e.route) || e.route.length < 2 || !e.route.every((p) => xy(p, 2))) errors.push(`${w}: route 는 [[x,y],…]`);
        if (e.kind && !["packet", "column", "person"].includes(e.kind)) errors.push(`${w}: kind 는 packet·column·person`);
      }
    }
    if (runners > 1) errors.push(`${where}: 달리는 것(runner)은 장면마다 하나만`);
    try {
      const out = drawScene(ents, new Set(), where);
      setupAnim(out.runner, out.flows); // 문 자리가 길 위에 없으면 여기서 던진다
      const tagCount = ents.filter((e) => e.t === "tag" || (e.t === "person" && e.label) || (e.t === "link" && e.label)).length;
      if (tagCount > 12) warns.push(`${where}: 이름표가 ${tagCount}개 — 많으면 겹쳐 위로 밀림`);
    } catch (e) { errors.push(`${where}: 그리기 오류 — ${e.message}`); }
  }
  const strs = (a) => Array.isArray(a) && a.every((x) => typeof x === "string");
  for (const L of Course.lessons) {
    const where = `수업 ${L.id}`;
    if (!L.id || ids.has(L.id)) errors.push(`${where}: id 가 없거나 겹침`); ids.add(L.id);
    if (!unitIds.has(L.unit)) errors.push(`${where}: unit "${L.unit}" 이 목차에 없음`);
    if (plans[L.unit]) {
      if (!(L.order >= 1 && L.order <= plans[L.unit].length)) errors.push(`${where}: order ${L.order} 가 plan 범위 밖`);
      const k = L.unit + ":" + L.order; if (slots.has(k)) errors.push(`${where}: 같은 자리(${k})에 수업 둘`); slots.add(k);
    }
    if (!L.title || !num(L.minutes) || !Array.isArray(L.steps) || !L.steps.length) errors.push(`${where}: title·minutes·steps 확인`);
    (L.steps || []).forEach((st, i) => {
      const w = `${where} ${i + 1}단계(${st.short})`;
      if (!st.short || !st.title || !Array.isArray(st.body) || !st.body.length) errors.push(`${w}: short·title·body 확인`);
      if (st.short && st.short.length > 9) warns.push(`${w}: short 가 김 (단계 막대 단추 글)`);
      if (!(st.chapter in CHAPTER)) errors.push(`${w}: chapter "${st.chapter}" 없음 (${Object.keys(CHAPTER).join("·")})`);
      if (Array.isArray(st.body)) {
        if (!st.quiz && typeof st.body[0] !== "string") errors.push(`${w}: body 첫 줄은 글이어야 함 (배열은 앞 항목의 가. 나. 하위 항목)`);
        st.body.forEach((b) => { if (!(typeof b === "string" || strs(b))) errors.push(`${w}: body 항목은 글 또는 글 배열`); });
      }
      if (!L.past && !st.quiz && !st.story) warns.push(`${w}: 풀이 글(story)이 없음`);
      if (st.story && !strs(st.story)) errors.push(`${w}: story 는 문단(글) 배열`);
      if (st.callout && (!(st.callout.kind in CALLOUT) || typeof st.callout.text !== "string")) errors.push(`${w}: callout { kind: tip·insight·warn, text }`);
      if (st.panel && (typeof st.panel.title !== "string" || typeof st.panel.html !== "string")) errors.push(`${w}: panel { title, html }`);
      if (st.changes && !strs(st.changes)) errors.push(`${w}: changes 는 글 배열`);
      if (st.ox && (typeof st.ox.q !== "string" || typeof st.ox.a !== "boolean" || typeof st.ox.why !== "string")) errors.push(`${w}: ox { q, a: true/false, why }`);
      if (st.quiz) {
        const o = st.quiz.options || [];
        if (o.length < 2 || o.filter((x) => x.ok).length !== 1) errors.push(`${w}: 보기 중 정답(ok)은 정확히 하나`);
        o.forEach((x, j) => { if (typeof x.v !== "string" || typeof x.why !== "string") errors.push(`${w}: 보기 ${j + 1} 에 v·why 필요`); if (x.go != null && !(x.go >= 0 && x.go < L.steps.length)) errors.push(`${w}: 보기 ${j + 1} 의 go 가 단계 범위 밖`); });
        if (!L.past && !st.quiz.explain && !st.quiz.ledger) warns.push(`${w}: 문제에 풀이(explain)가 없음`);
      }
      if (L.past) return;
      if (typeof st.scene === "function") {
        checkScene(w + " 문제 전", st.scene({ pick: null, opt: null }));
        (st.quiz ? st.quiz.options : []).forEach((opt, j) => checkScene(`${w} 보기 ${j + 1}`, st.scene({ pick: j, opt })));
      } else checkScene(w, st.scene || []);
    });
  }
  // 문제 ↔ 수업 링크: 문제의 topic 을 가르치는 수업 단계(topics)가 아직 없으면 경고만
  const taught = new Set(Course.lessons.filter((L) => !L.past).flatMap((L) => L.steps.flatMap((s) => s.topics || [])));
  const orphan = {}; for (const L of Course.lessons.filter((L) => L.past)) for (const s of L.steps) if (!taught.has(s.topic)) orphan[s.topic] = (orphan[s.topic] || 0) + 1;
  if (!only) for (const [t, n] of Object.entries(orphan)) warns.push(`문제 ${n}개의 topic "${t}" 를 가르치는 수업 단계(topics)가 아직 없음`);
  console.log(`수업 ${Course.lessons.filter((L) => !L.past).length}개 · 문제 묶음 ${Course.lessons.filter((L) => L.past).length}개 · 단계 ${Course.lessons.reduce((a, L) => a + L.steps.length, 0)}개 · 용어 ${Object.keys(Course.gloss).length}개`);
}
for (const w of warns) console.log("경고 · " + w);
if (errors.length) { for (const e of errors) console.error("오류 · " + e); console.error(`\n오류 ${errors.length}개 — 조립하지 않음`); process.exit(1); }
if (process.argv.includes("--check")) process.exit(0);

// ── 조립 ──────────────────────────────────────────────────────────────
let html = engine.replace(/\s*$/, "\n");
for (const f of order) html += `<script>\n${fs.readFileSync(path.join(src, f), "utf8").replace(/\s*$/, "")}\n</script>\n`;
html += "<script>Course.start();</script>\n</body>\n</html>\n";
const dest = outDir ? path.join(site, outDir) : site;
fs.mkdirSync(dest, { recursive: true });
fs.writeFileSync(path.join(dest, "index.html"), html);
fs.copyFileSync(path.join(here, "..", "book", "book.html"), path.join(dest, "book.html"));
// 전자책: 같은 원고를 ebook.html 껍데기에 넣는다. 그림 색과 모양은 엔진 스타일에서 떼어 온다
const cut = (a, b) => { const i = engine.indexOf(a), j = engine.indexOf(b, i); if (i < 0 || j < 0) throw new Error("엔진 스타일에서 못 찾음: " + a); return engine.slice(i, j); };
let ebook = fs.readFileSync(path.join(src, "ebook.html"), "utf8")
  .replace("/*ENGINE_ROOT*/", () => cut(":root {", "\nbody {")).replace("/*ENGINE_SVG*/", () => cut("/* 입체 그림 재질", "/* 장부·표 */"));
ebook += `<script>\n${engineJS}\n</script>\n`;
for (const f of [...order.filter((f) => f !== "drills.js"), "ebook.js"]) ebook += `<script>\n${fs.readFileSync(path.join(src, f), "utf8").replace(/\s*$/, "")}\n</script>\n`;
fs.writeFileSync(path.join(dest, "ebook.html"), ebook + "</body>\n</html>\n");
console.log(`${path.relative(path.join(here, ".."), dest)}/index.html ${(Buffer.byteLength(html) / 1024).toFixed(0)}KB · book.html 복사`);
