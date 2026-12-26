/* 전자책 넘김. 엔진의 drawScene·fitView·linkTerms·store 를 빌려 쓴다 */
(() => {
  const el = (id) => document.getElementById(id), flow = el("flow"), view = el("view"), paper = el("paper");
  const units = Course.tree.children.filter((u) => u.id), rank = (L) => units.findIndex((u) => u.id === L.unit) * 100 + L.order;
  const BOOK = Course.lessons.filter((L) => !L.past).sort((a, b) => rank(a) - rank(b));
  const SIZES = [16, 18, 20, 23, 26], THEMES = [["white", "흰색"], ["sepia", "미색"], ["dark", "어둡게"]], GAP = 128;
  const R = { ci: -1, page: 0, pages: 1, stride: 1, fs: +(store.get("bookfs") || 18), t: store.get("bookt") || "white" };
  const read = new Set(JSON.parse(store.get("bookread") || "[]"));
  // 화면 배치를 가리키는 말은 책에 맞게 바꾼다
  const fix = (s) => s.replace("(오른쪽 아래 표)", "(아래 표)").replace("오른쪽 위 ‘요약집 · 모의고사’", "목차 맨 아래 ‘요약집 · 모의고사’").replace("아래의 <b>한눈에 요약</b>", "그다음 <b>한눈에 요약</b>");

  const sumHTML = (body) => { const it = []; for (const b of body) Array.isArray(b) ? (it[it.length - 1].sub = b) : it.push({ t: b });
    return `<div class="sum"><h3>한눈에 요약</h3><ul>${it.map((x) => `<li>${x.t}${x.sub ? `<ul>${x.sub.map((s) => `<li>${s}</li>`).join("")}</ul>` : ""}</li>`).join("")}</ul></div>`; };
  function stepHTML(L, st, i) {
    const link = (st.topics || []).length ? `<a class="go" href="index.html#${L.id}/${i + 1}">이 장의 연습 문제로</a>` : "";
    let s = `<section id="s${i + 1}"><h2><small>${CHAPTER[st.chapter]}</small>${st.title}</h2>`;
    if (st.quiz) return s + st.body.map((p) => `<p>${p}</p>`).join("") + `<div data-quiz="${i}">${st.quiz.options.map((o, j) => `<button class="opt" data-pick="${j}">${o.v}</button>`).join("")}<div class="tbl" data-explain></div></div></section>`;
    s += `<figure><div class="pic" data-pic="${i}"></div></figure>`;
    if (st.case) s += `<div class="case"><b>사례</b>${st.case}</div>`;
    s += (st.story || []).map((p) => `<p>${p}</p>`).join("") + sumHTML(st.body);
    if (st.panel) s += `<div class="tbl"><h3>${st.panel.title}</h3>${st.panel.html}</div>`;
    if (st.callout && !st.callout.text.includes("바로 갈 수 있음")) s += `<div class="note" data-k="${st.callout.kind}"><strong>${CALLOUT[st.callout.kind].replace("※ ", "")}</strong>${st.callout.text}</div>`;
    if (st.ox) s += `<div class="ox" data-oxq="${i}"><strong>○× 한 문제</strong><p>${st.ox.q}</p><button class="oxb" data-ox="1" aria-label="맞다">○</button><button class="oxb" data-ox="0" aria-label="틀리다">✕</button></div>`;
    return s + link + "</section>";
  }
  const chapterHTML = (L) => `<div class="opener"><p class="part">${units.find((u) => u.id === L.unit).title}</p><h1>${L.title}</h1><p class="meta">읽는 데 약 ${L.minutes}분</p>
    <ol>${L.steps.map((s) => `<li>${s.title}</li>`).join("")}</ol></div>${L.steps.map((st, i) => stepHTML(L, st, i)).join("")}`;
  function coverHTML() {
    const p = saved(), L = p && BOOK.find((x) => x.id === p.id);
    return `<div class="opener"><p class="part">AWS Certified Data Engineer – Associate</p><h1>AWS DEA-C01 전자책</h1><p class="meta">개요와 시험 Task 17개를 처음부터 풀어 쓴 책</p>
      <p style="margin-top:26px">${L ? `<button class="go" data-ch="${L.id}" data-b="${p.b}">‘${L.title}’ 이어 읽기</button><button class="go sub" data-ch="${BOOK[0].id}">처음부터</button>` : `<button class="go" data-ch="${BOOK[0].id}">읽기 시작</button>`}</p></div>`;
  }
  const saved = () => { try { return JSON.parse(store.get("book")); } catch (e) { return null; } };

  function draw() { // 그림 칸 크기가 정해진 뒤에 그린다
    for (const d of flow.querySelectorAll("[data-pic]")) {
      const st = BOOK[R.ci].steps[d.dataset.pic];
      TS = tagScale(d.clientWidth);
      const out = drawScene(sceneOf(st), new Set(), esc(st.alt || st.title));
      d.innerHTML = out.svg.replace(/ id="dyn(box|tag|top)"/g, "").replace(/ tabindex="0" role="button" aria-label="설명 보기"/g, "");
      const v = fitView(d.firstElementChild, null);
      if (v) d.firstElementChild.setAttribute("viewBox", v.map(r1).join(" "));
    }
  }
  const pageOf = (n) => Math.max(0, Math.floor((n.getBoundingClientRect().left - flow.getBoundingClientRect().left + 2) / R.stride));
  function measure() {
    const two = innerWidth >= 1020; paper.classList.toggle("two", two);
    const w = Math.floor(view.clientWidth), h = Math.floor(view.clientHeight), gap = two ? GAP : 60;
    document.body.style.setProperty("--ph", h + "px");
    Object.assign(flow.style, { width: w + "px", height: h + "px", columnCount: two ? 2 : 1, columnGap: gap + "px" });
    R.stride = w + gap;
  }
  const count = () => { R.pages = Math.max(1, Math.ceil((flow.scrollWidth + 2) / R.stride)); };
  function show(p, still) {
    R.page = clamp(p, 0, R.pages - 1);
    flow.classList.toggle("still", !!still);
    flow.style.transform = `translateX(${-R.page * R.stride}px)`;
    const last = R.page === R.pages - 1, L = BOOK[R.ci];
    el("now").textContent = L ? L.title : "";
    el("pageno").textContent = L ? `${R.page + 1} / ${R.pages}쪽 · 책 전체 ${Math.round((R.ci + (R.page + 1) / R.pages) / BOOK.length * 100)}%` : "표지";
    el("bar").style.width = L ? ((R.page + 1) / R.pages) * 100 + "%" : "0";
    el("prev").disabled = R.ci < 0; el("next").textContent = last && L && R.ci < BOOK.length - 1 ? "다음 장" : "다음"; el("next").disabled = last && R.ci === BOOK.length - 1;
    if (L) { const b = anchor(); store.set("book", JSON.stringify({ id: L.id, b })); if (last && !read.has(L.id)) { read.add(L.id); store.set("bookread", JSON.stringify([...read])); } 
      const sec = [...flow.querySelectorAll("section")].filter((s) => pageOf(s) <= R.page).pop(); try { history.replaceState(null, "", "#" + L.id + "/" + (sec ? sec.id.slice(1) : 0)); } catch (e) {} }
  }
  const blocks = () => [...flow.querySelectorAll("h1, h2, figure, p, li, .note, .ox, .opt, tr")];
  function anchor() { const bs = blocks(); let k = 0; for (let i = 0; i < bs.length; i++) { const p = pageOf(bs[i]); if (p === R.page) return i; if (p < R.page) k = i; else break; } return k; }
  function open(ci, at) { // at: { b } 글 덩어리 · { s } 단계 · "end"
    R.ci = clamp(ci, -1, BOOK.length - 1);
    flow.innerHTML = R.ci < 0 ? coverHTML() : fix(chapterHTML(BOOK[R.ci]));
    measure();
    if (R.ci >= 0) { draw(); const re = termRe(Object.keys(allTerms())), used = new Set(); for (const n of flow.querySelectorAll("section > p, .note")) linkTerms(n, re, used); }
    count(); place(at);
  }
  function place(at) {
    const n = !at ? null : at.s ? flow.querySelector("#s" + at.s) : at.b != null ? blocks()[at.b] : null;
    show(at === "end" ? R.pages - 1 : n ? pageOf(n) : 0, true);
  }
  function relayout() { const b = R.ci >= 0 ? anchor() : 0; flow.classList.add("still"); measure(); if (R.ci >= 0) draw(); count(); place({ b }); }
  const next = () => R.page < R.pages - 1 ? show(R.page + 1) : R.ci < BOOK.length - 1 && open(R.ci + 1);
  const prev = () => R.page > 0 ? show(R.page - 1) : R.ci >= 0 && open(R.ci - 1, "end");

  // ── 서랍과 설정 ──
  let back = null;
  function close() { for (const k of ["shade", "toc", "set", "word"]) el(k).hidden = true; if (back) back.focus({ preventScroll: true }); back = null; }
  function pop(k) { back = document.activeElement; el("shade").hidden = false; el("shade").style.opacity = k === "set" ? 0 : 1; el(k).hidden = false; const f = el(k).querySelector(".cur, button"); if (f) { f.focus(); f.scrollIntoView({ block: "center" }); } }
  function toc() {
    const cur = BOOK[R.ci];
    el("toc").innerHTML = `<header><h2>목차</h2><button class="tb" data-close>닫기</button></header>${units.filter((u) => BOOK.some((L) => L.unit === u.id)).map((u) => `<h3>${u.title}</h3>` + BOOK.filter((L) => L.unit === u.id).map((L) =>
      `<button class="ch${L === cur ? " cur" : ""}${read.has(L.id) ? " done" : ""}" data-ch="${L.id}">${L.title}</button>${L === cur ? L.steps.map((s, i) => `<button class="st" data-ch="${L.id}" data-s="${i + 1}">${s.title}</button>`).join("") : ""}`).join("")).join("")}
      <h3>함께 보기</h3><a class="out" href="index.html${cur ? "#" + cur.id : ""}">입체 그림 수업 · 문제 풀이</a><a class="out" href="book.html">요약집 · 모의고사</a>`;
    pop("toc");
  }
  function settings() {
    el("set").innerHTML = `<div><span>글자</span><button data-fs="-1" aria-label="글자 작게">작게</button><button data-fs="1" aria-label="글자 크게">크게</button></div><div><span>바탕</span>${THEMES.map(([k, n]) => `<button data-t="${k}" aria-pressed="${R.t === k}">${n}</button>`).join("")}</div>`;
  }
  const look = () => { document.body.dataset.t = R.t; document.body.style.setProperty("--fs", R.fs + "px"); };

  document.addEventListener("click", (e) => {
    const t = e.target.closest("button, a"), d = t ? t.dataset : {};
    if (e.target.id === "shade" || d.close != null) return close();
    if (!t) { // 종이 양쪽 끝을 누르면 넘긴다 (글을 고르는 중이면 그대로)
      if (!paper.contains(e.target) || String(getSelection())) return;
      const r = paper.getBoundingClientRect(), x = (e.clientX - r.left) / r.width;
      return x < .2 ? prev() : x > .8 ? next() : undefined;
    }
    if (t.id === "next") return next(); if (t.id === "prev") return prev();
    if (t.id === "b-toc") return toc(); if (t.id === "b-set") { settings(); return pop("set"); }
    if (d.ch) { const at = d.s ? { s: d.s } : d.b ? { b: +d.b } : null; back = null; close(); return open(BOOK.findIndex((L) => L.id === d.ch), at); }
    if (d.fs) { R.fs = SIZES[clamp(SIZES.indexOf(R.fs) + +d.fs, 0, SIZES.length - 1)] || 18; store.set("bookfs", R.fs); look(); return relayout(); }
    if (d.t) { R.t = d.t; store.set("bookt", R.t); look(); settings(); el("set").querySelector(`[data-t="${R.t}"]`).focus(); return; }
    if (t.classList.contains("term")) { const w = allTerms()[t.textContent]; if (w) { el("word").innerHTML = termHTML(w) + '<p style="margin-top:14px"><button class="go sub" data-close>닫기</button></p>'; pop("word"); } return; }
    if (d.ox != null) {
      const box = t.closest("[data-oxq]"), o = BOOK[R.ci].steps[box.dataset.oxq].ox, v = d.ox === "1";
      box.querySelectorAll(".oxb").forEach((b) => { const bv = b.dataset.ox === "1"; b.className = "oxb" + (bv === o.a ? " ans" : b === t ? " miss" : ""); b.setAttribute("aria-pressed", b === t); });
      const old = box.querySelector(".res"); if (old) old.remove();
      box.insertAdjacentHTML("beforeend", `<p class="res"><b class="${v === o.a ? "good" : "bad"}">${v === o.a ? "맞혔어요." : "틀렸어요."}</b> ${o.why}</p>`);
      count(); return show(pageOf(box), true);
    }
    if (d.pick != null) {
      const q = t.closest("[data-quiz]"), Q = BOOK[R.ci].steps[q.dataset.quiz].quiz, o = Q.options[d.pick];
      q.querySelectorAll(".opt").forEach((b, j) => { b.className = "opt" + (b === t ? (o.ok ? " ok" : " no") : ""); b.innerHTML = Q.options[j].v + (b === t ? `<span class="why">${/^(정답|오답)/.test(o.why) ? "" : o.ok ? "정답 · " : "오답 · "}${o.why}</span>` : ""); });
      q.querySelector("[data-explain]").innerHTML = o.ok && Q.explain ? `<h3>풀이</h3>${Q.explain}` : "";
      count(); return show(pageOf(t), true);
    }
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") return close();
    if (!el("shade").hidden || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === "ArrowRight" || e.key === "PageDown") { e.preventDefault(); next(); } else if (e.key === "ArrowLeft" || e.key === "PageUp") { e.preventDefault(); prev(); }
  });
  let tx = null;
  paper.addEventListener("touchstart", (e) => { const s = e.target.closest(".scroll"); tx = e.touches.length > 1 || (s && s.scrollWidth > s.clientWidth + 2) ? null : [e.touches[0].clientX, e.touches[0].clientY]; }, { passive: true });
  paper.addEventListener("touchend", (e) => { if (!tx || String(getSelection())) return; const x = e.changedTouches[0].clientX - tx[0], y = e.changedTouches[0].clientY - tx[1]; tx = null; if (Math.abs(x) > 45 && Math.abs(x) > Math.abs(y) * 1.5) x < 0 ? next() : prev(); }, { passive: true });
  // 초점이 다른 쪽 단추로 옮겨 가면 그 쪽을 편다 (브라우저가 칸을 저절로 밀어 놓는 것도 되돌림)
  flow.addEventListener("focusin", (e) => { view.scrollLeft = 0; const p = pageOf(e.target); if (p !== R.page) show(p, true); });
  view.addEventListener("scroll", () => { view.scrollLeft = 0; view.scrollTop = 0; });
  let rt, size = ""; addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(() => { const s = innerWidth + "x" + innerHeight; if (s !== size) { size = s; relayout(); } }, 150); });

  look();
  const route = () => { const [id, s] = location.hash.slice(1).split("/"), i = BOOK.findIndex((L) => L.id === id), p = saved(); if (i < 0) return open(-1); open(i, p && p.id === id && !(+s) ? { b: p.b } : +s ? { s: +s } : null); };
  addEventListener("hashchange", route);
  route();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => relayout());
})();
