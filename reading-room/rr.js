/* effrtlss classics · reading room
   Shelf → contents → a paginated reader. Only the free sample of each book is on
   this site: the locked chapters are not in any file here, only their titles. */
(() => {
"use strict";
const $ = (s, el = document) => el.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const LS = {
  get(k, d) { try { const v = localStorage.getItem("rr:" + k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem("rr:" + k, JSON.stringify(v)); } catch {} }
};
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

const COLLS = [
  {key: "ev", name: "Eastern Voices Collection", note: "Classics of China, in Chinese and English"},
  {key: "mm", name: "Money, Markets & Speculation Collection", note: "Trading classics, annotated for today"},
  {key: "mh", name: "Native Voices Collection", note: "Mohican history, annotated for today"}
];
const HIDE_IN_TOC = new Set(["frontispiece", "title", "copyright", "series", "plate", "dedication", "d-title", "d-dedication"]);
const LOCK_SVG = '<svg class="lk" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';

/* ------------------------------------------------------------ data */
const cache = new Map();
const getJSON = u => cache.get(u) || (cache.set(u, fetch(u).then(r => { if (!r.ok) throw new Error(u); return r.json(); })), cache.get(u));
const getText = u => cache.get(u) || (cache.set(u, fetch(u).then(r => { if (!r.ok) throw new Error(u); return r.text(); })), cache.get(u));
const manifest = id => getJSON(`books/${id}/manifest.json`);

/* A new edition that isn't on Amazon yet sells the edition that is. */
const STANDIN = {"ddj-2": {id: "ddj-1", ed: "1st edition"}};
function buy(id) {
  const L = window.LINKS || {}, x = L[id], AUTH = window.AUTHOR_PAGE || "https://www.amazon.com/author/effrtlss";
  if (x && x.status === "live") return {href: x.url || AUTH, label: "Buy on Amazon", live: true};
  const s = STANDIN[id], y = s && L[s.id];
  if (y && y.status === "live") return {href: y.url || AUTH, label: `Buy the ${s.ed} on Amazon`, live: true, ed: s.ed};
  if (x && x.status === "review") return {label: "In review at Amazon", live: false};
  return {label: "Coming soon to Amazon", live: false};
}
const buyBtn = (id, cls = "btn solid") => {
  const b = buy(id);
  return b.live ? `<a class="${cls}" href="${esc(b.href)}" target="_blank" rel="noopener">${b.label}</a>`
                : `<span class="${cls.replace("solid", "")} ghost" aria-disabled="true">${b.label}</span>`;
};
const WEBTOON = {"zz-1": {href: "/webtoons/zhuangzi/ch01/", note: "Chapter 1, free"}};
const webtoonBtn = id => { const w = WEBTOON[id]; return w ? `<a class="btn" href="${w.href}">Read it as a webtoon<small>${w.note}</small></a>` : ""; };
const fullTitle = m => `${m.title}${m.vol ? ", " + m.vol : ""}`;

/* ------------------------------------------------------------ shelf */
let SHELF = [];
async function showShelf() {
  closeReader(true);
  $("#v-book").hidden = true; $("#v-shelf").hidden = false;
  document.title = "Reading room · effrtlss ONE";
  if (!SHELF.length) {
    try { SHELF = await getJSON("books/shelf.json"); }
    catch { $("#shelf").innerHTML = '<p class="lede">The shelf could not be loaded. Please try again in a moment.</p>'; return; }
  }
  $("#shelf").innerHTML = COLLS.map(c => {
    const bs = SHELF.filter(b => b.coll === c.key).sort((a, b) => a.seq - b.seq);
    if (!bs.length) return "";
    return `<div class="coll"><div class="coll-h"><h2>${esc(c.name)}</h2><p>${esc(c.note)}</p></div>
      <ul class="books">${bs.map(b => {
        const pos = LS.get("pos:" + b.id);
        return `<li><a class="book" href="#/b/${b.id}" aria-label="${esc(b.title + ", " + b.vol)}">
          ${pos && !b.soon ? '<span class="ribbon">Reading</span>' : ""}
          <span class="cv"><img src="${esc(b.thumb)}" alt="" loading="lazy" width="420" height="630"></span>
          <span class="bt">${esc(b.title)}<span class="bv">${esc(b.vol)}</span></span>
          ${b.soon ? '<span class="bs soon">Sample coming soon</span>' : `<span class="bs">Free sample · about ${Math.round(b.pct)}%</span>`}
        </a></li>`;
      }).join("")}</ul></div>`;
  }).join("");
}

/* ------------------------------------------------------------ book view (cover + contents) */
function flatToc(m) {
  const out = [];
  (m.toc || []).forEach(e => { out.push(e); (e.k || []).forEach(k => out.push(k)); });
  return out;
}
async function showBook(id) {
  closeReader(true);
  let m;
  try { m = await manifest(id); } catch { location.hash = "#/"; return; }
  $("#v-shelf").hidden = true;
  const v = $("#v-book"); v.hidden = false;
  document.title = `${m.title} · Reading room · effrtlss ONE`;
  const pos = LS.get("pos:" + id);
  const pct = Math.round(m.pct || 0);
  const side = `<div class="bk-side">
     <div class="bk-cover"><img src="${esc(m.cover)}" alt="Cover of ${esc(fullTitle(m))}"></div>
     <div class="bk-meta">
      <div class="bk-crumb"><a href="#/">‹ The shelf</a></div>
      <h1 style="margin-top:10px">${esc(m.title)}</h1>
      <p class="vol">${esc(m.vol)}</p>
      <p class="by">${esc(m.by)}</p>
      ${m.soon ? "" : `<div class="bk-free"><b>Free to read here: about ${pct}% of the book.</b> The front matter, ${m.cn ? "the opening chapter and a favorite passage or two" : "the opening chapter and one more"}, and a taste of the back.<div class="meter" aria-hidden="true"><i style="width:${Math.max(pct, 3)}%"></i></div></div>`}
     </div>
     <div class="bk-cta">
      ${m.soon ? "" : pos ? `<a class="btn solid" href="#/r/${id}/${encodeURIComponent(pos.part)}">Continue reading<small>${esc(pos.title || "")}</small></a><a class="btn" href="#/r/${id}/_start">Start from the beginning</a>`
                           : `<a class="btn solid" href="#/r/${id}/_start">Start reading</a>`}
      ${buyBtn(id, m.soon || pos ? "btn" : "btn")}
      ${webtoonBtn(id)}
     </div>
    </div>`;
  let body;
  if (m.soon) {
    body = `<div class="toc"><h2>Contents</h2><div class="soonbox"><b>The reading room copy is on its way.</b>The ${esc(m.title)} sample is being set for the web and will open here soon.</div></div>`;
  } else {
    body = `<div class="toc"><h2>Contents</h2><p class="lede">Chapters marked with a dot are free to read here. The dimmed ones are in the full book.</p><ol>${tocRows(m, m.toc, true)}</ol></div>`;
  }
  v.innerHTML = `<div class="wrap">${side}${body}</div>`;
  scrollTo({top: 0, behavior: "instant"});
}
function tocRows(m, list, top) {
  let html = "", run = [];
  const flush = () => {
    if (!run.length) return;
    const n = run.length, chs = run.every(e => /^ch\d/.test(e.id));
    const word = top ? (chs ? (n > 1 ? "chapters" : "chapter") : (n > 1 ? "parts" : "part")) : (n > 1 ? "passages" : "passage");
    html += run.map(e => `<li><div class="row lock">${LOCK_SVG}<span class="tt">${esc(e.t)}${e.k ? `<small>${e.k.length} passages</small>` : ""}</span></div></li>`).join("");
    html += `<li class="run-li" style="border-top:0"><div class="run"><span>${n} ${word} in the full book</span></div></li>`;
    run = [];
  };
  for (const e of list) {
    if (HIDE_IN_TOC.has(e.id)) continue;
    const kids = e.k || [];
    const kidOpen = kids.some(k => k.m !== "locked");
    const open = e.m !== "locked";
    if (!open && !kidOpen) { run.push(e); continue; }
    flush();
    const target = open ? e.id : kids.find(k => k.m !== "locked").id;
    html += `<li><a class="row" href="#/r/${m.id}/${encodeURIComponent(target)}"><span class="dot"></span><span class="tt">${esc(e.t)}${e.m === "taste" ? '<span class="tag2">A taste</span>' : ""}</span><span class="go">Read ›</span></a>`;
    if (kids.length && (kidOpen || open)) html += `<ol>${tocRows(m, kids, false)}</ol>`;
    html += "</li>";
  }
  flush();
  return html;
}

/* ------------------------------------------------------------ reader */
const R = {
  el: $("#reader"), sheet: $("#rd-sheet"), stage: $("#rd-stage"),
  m: null, seq: [], idx: 0, page: 0, nodes: [], cur: 0, size: null, busy: null, open: false
};
const prefs = Object.assign({turn: "slide", fs: 0, theme: "auto"}, LS.get("prefs3", {}));
const savePrefs = () => LS.set("prefs3", prefs);

function applyTheme() {
  const night = prefs.theme === "night" || (prefs.theme === "auto" && matchMedia("(prefers-color-scheme: dark)").matches);
  R.el.classList.toggle("night", night);
}
function computeSize() {
  const r = R.stage.getBoundingClientRect(), cs = getComputedStyle(R.stage);
  const W = Math.floor(r.width - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight));
  const H = Math.floor(r.height - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom));
  let sw, sh, px, base, spread = false;
  if (W >= 980 && H >= 560) {
    // a book lying open: two pages side by side
    spread = true; sh = Math.min(H - 48, 940);
    const pw = Math.min(Math.floor((W - 170) / 2), Math.round(sh * 0.68), 600);
    sw = pw * 2; px = pw < 480 ? 38 : 48; base = 18.5;
  } else if (W < 700) { sw = W; sh = H; px = sw < 430 ? 24 : 34; base = sw < 430 ? 17.5 : 18.5; }
  else { sh = Math.min(H - 48, 1040); sw = Math.min(W - 180, Math.round(sh * 0.7), 760); sw = Math.max(sw, Math.min(W - 40, 480)); px = sw < 640 ? 34 : 54; base = sw < 640 ? 18.5 : 19.5; }
  const pt = 46, pb = 44;
  const fs = Math.round(base * Math.pow(1.12, prefs.fs) * 10) / 10;
  const cw = (spread ? sw / 2 : sw) - 2 * px, ch = sh - pt - pb, gap = 2 * px;
  R.el.classList.toggle("spread", spread);
  const s = R.el.style;
  s.setProperty("--sw", sw + "px"); s.setProperty("--sh", sh + "px");
  s.setProperty("--pad-x", px + "px"); s.setProperty("--pad-t", pt + "px"); s.setProperty("--pad-b", pb + "px");
  s.setProperty("--cw", cw + "px"); s.setProperty("--ch", ch + "px"); s.setProperty("--gap", gap + "px"); s.setProperty("--fs", fs + "px");
  s.setProperty("--clipw", (spread ? 2 * cw + gap : cw) + "px");
  R.size = {sw, sh, cw, ch, gap, step: cw + gap, spread, n: spread ? 2 : 1};
}

function makeNode() {
  const n = document.createElement("div");
  n.className = "pg";
  n.innerHTML = '<div class="pg-head"><span class="hl"></span><span class="hr"></span></div><div class="pg-clip"><div class="pg-flow"></div></div><div class="pg-foot"><span class="fl"></span><span class="fr"></span></div>';
  n.flow = n.querySelector(".pg-flow"); n.head = n.querySelector(".hr"); n.headL = n.querySelector(".hl");
  n.foot = n.querySelector(".fr"); n.footL = n.querySelector(".fl");
  n.part = null; n.count = 1; n.page = 0;
  return n;
}
function buildSeq(m) {
  const flat = flatToc(m), pub = new Set(m.parts.map(p => p.id));
  const seq = [{kind: "cover", id: "_cover", t: fullTitle(m)}];
  let skipped = [];
  for (const e of flat) {
    if (pub.has(e.id)) {
      if (skipped.length) seq.push({kind: "gap", id: "_gap-" + e.id, t: "In the full book", skipped, next: e.t});
      skipped = [];
      seq.push({kind: "part", id: e.id, t: e.t});
    } else if (e.m === "locked" && !e.k) skipped.push(e.t);
    else if (e.m === "locked" && e.k && !e.k.some(k => pub.has(k.id))) skipped.push(e.t);
  }
  seq.push({kind: "end", id: "_end", t: "End of the free sample", skipped});
  return seq;
}
function seqHTML(item) {
  const m = R.m, b = buy(m.id);
  if (item.kind === "cover") return Promise.resolve(`<div class="rr-spacer"></div><div class="rr-cover"><img src="${esc(m.cover)}" alt="Cover of ${esc(fullTitle(m))}"></div>`);
  if (item.kind === "gap") {
    const s = item.skipped, show = s.slice(0, 6);
    return Promise.resolve(`<div class="rr-gap"><img class="thumb" src="${esc(m.thumb)}" alt=""><div class="k">Not in the free sample</div><h3>In the full book</h3>
      <ul>${show.map(t => `<li>${esc(t)}</li>`).join("")}${s.length > show.length ? `<li>and ${s.length - show.length} more</li>` : ""}</ul>
      <p class="bt">${b.ed ? `These are in the full ebook. This edition is coming soon; the ${esc(b.ed)} is on Amazon now: Buy is at the top of the page.` : b.live ? "These are in the full ebook: Buy is at the top of the page." : "These are in the full ebook, " + esc(b.label.toLowerCase()) + "."}</p>
      <a class="nx" href="#" data-act="next">Keep reading the sample: ${esc(item.next)} ›</a></div>`);
  }
  if (item.kind === "end") {
    return Promise.resolve(`<div class="rr-gap"><img class="thumb" src="${esc(m.thumb)}" alt=""><div class="k">End of the free sample</div><h3>${esc(m.title)}</h3>
      <p style="margin:0 auto 1em;max-width:22em;color:#6a6156">Thank you for reading. ${item.skipped.length ? `The full ebook goes on with ${item.skipped.length} more ${item.skipped.length > 1 ? "parts" : "part"}.` : ""} ${b.ed ? `This edition is coming soon; the ${esc(b.ed)} is on Amazon now: Buy is at the top of the page.` : b.live ? "Buy is at the top of the page." : esc(b.label) + "."}</p>
      <a class="nx" href="#/b/${m.id}" data-act="toc">‹ Contents</a><a class="nx" href="#/" data-act="shelf" style="margin-top:.4em">Back to the shelf</a></div>`);
  }
  return getText(`books/${m.id}/p/${item.id}.html`);
}
function stripIds(root) { root.querySelectorAll("[id]").forEach(e => { e.dataset.id = e.id; e.removeAttribute("id"); }); }
function measure(n) {
  const end = n.flow.querySelector(".pg-end"); if (!end) return 1;
  const er = end.getBoundingClientRect(), fr = n.flow.getBoundingClientRect();
  const col = Math.floor((er.left - fr.left + 2) / R.size.step);
  // an end marker alone at the top of a new column means that column is empty
  return Math.max(1, col > 0 && er.top - fr.top < 2 ? col : col + 1);
}
async function render(n, idx) {
  const item = R.seq[idx];
  const key = R.m.id + "|" + item.id + "|" + R.size.sw + "x" + R.size.sh + "|" + prefs.fs;
  if (n.key === key) return n;
  const html = await seqHTML(item);
  n.flow.className = "pg-flow" + (R.m.cn ? " rr-cn" : "");
  n.flow.innerHTML = html + '<span class="pg-end"></span>';
  stripIds(n.flow);
  const imgs = [...n.flow.querySelectorAll("img")].filter(i => !i.complete);
  if (imgs.length) await Promise.race([Promise.all(imgs.map(i => new Promise(r => { i.onload = i.onerror = r; }))), new Promise(r => setTimeout(r, 4000))]);
  n.key = key; n.idx = idx; n.part = item.id;
  n.head.textContent = item.kind === "cover" ? "" : item.kind === "part" ? item.t : fullTitle(R.m);
  n.headL.textContent = item.kind === "cover" ? "" : R.m.title;
  n.count = measure(n);
  return n;
}
function place(n, p) {
  const k = R.size.n;
  p = Math.max(0, Math.min(p, n.count - 1)); p -= p % k;
  n.page = p;
  n.flow.style.transform = `translate3d(${-p * R.size.step}px,0,0)`;
  const isPart = R.seq[n.idx].kind === "part";
  if (k === 2) { n.footL.textContent = isPart ? p + 1 : ""; n.foot.textContent = isPart && p + 2 <= n.count ? p + 2 : ""; }
  else { n.footL.textContent = ""; n.foot.textContent = isPart ? `${p + 1} / ${n.count}` : ""; }
  return p;
}
const curNode = () => R.nodes[R.cur], othNode = () => R.nodes[1 - R.cur];
function resetNode(n) {
  n.style.transform = ""; n.style.clipPath = ""; n.style.webkitClipPath = ""; n.style.zIndex = ""; n.style.visibility = "";
  n.classList.remove("leaf", "slide-shadow");
}
function showOnly(n) {
  R.nodes.forEach(x => { resetNode(x); x.style.visibility = x === n ? "visible" : "hidden"; x.style.zIndex = x === n ? 2 : 1; });
  R.fx.forEach(x => x.style.display = "none");
  if (R.back) { R.back.style.transform = ""; setClip(R.back, "none"); }
}

async function openReader(id, partKey) {
  let m;
  try { m = await manifest(id); } catch { location.hash = "#/"; return; }
  if (m.soon) { location.hash = "#/b/" + id; return; }
  if (!document.querySelector(`link[data-book="${id}"]`)) {
    await new Promise(res => { const l = document.createElement("link"); l.rel = "stylesheet"; l.href = `books/${id}/book.css?v=1`; l.dataset.book = id; l.onload = l.onerror = res; document.head.appendChild(l); });
  }
  const first = !R.open;
  R.m = m; R.seq = buildSeq(m);
  R.el.hidden = false; R.open = true;
  document.documentElement.classList.add("rr-open");
  applyTheme(); syncPrefsUI();
  $("#rd-title").textContent = m.title; $("#rd-sub").textContent = m.vol;
  const b = buy(id), bt = $("#rd-buy");
  if (b.live) { bt.href = b.href; bt.textContent = "Buy"; bt.classList.remove("off"); bt.removeAttribute("aria-disabled"); bt.setAttribute("aria-label", b.label); }
  else { bt.removeAttribute("href"); bt.textContent = "Soon"; bt.classList.add("off"); bt.setAttribute("aria-disabled", "true"); bt.setAttribute("aria-label", b.label); }
  if (!R.nodes.length) {
    R.nodes = [makeNode(), makeNode()];
    R.nodes.forEach(n => R.sheet.appendChild(n));
    R.shade = Object.assign(document.createElement("div"), {className: "pg-shade"});
    R.crease = Object.assign(document.createElement("div"), {className: "pg-crease"});
    R.flapwrap = Object.assign(document.createElement("div"), {className: "flapwrap"});
    R.flap = Object.assign(document.createElement("div"), {className: "flap"});
    R.flapwrap.appendChild(R.flap);
    R.back = makeNode(); R.back.classList.add("back");
    R.back.shine = Object.assign(document.createElement("div"), {className: "pg-shine"});
    R.back.appendChild(R.back.shine);
    R.flapwrap.appendChild(R.back);
    R.sheet.append(R.shade, R.crease, R.flapwrap);
    R.fx = [R.shade, R.crease, R.flapwrap];
  }
  R.nodes.forEach(n => n.key = null); R.back.key = null;
  computeSize();
  // where to start
  let idx = 0, frac = 0, anchor = "";
  const pos = LS.get("pos:" + id);
  let key = decodeURIComponent(partKey || "");
  if (key.includes("#")) [key, anchor] = key.split("#");
  if (key === "_start") idx = 0;
  else if (pos && pos.part === key) { idx = Math.max(0, R.seq.findIndex(s => s.id === key)); frac = pos.frac || 0; }
  else if (key) idx = Math.max(0, R.seq.findIndex(s => s.id === key));
  const n = curNode();
  await render(n, idx);
  R.idx = idx;
  R.page = place(n, anchor ? pageOf(n, anchor) : Math.round(frac * (n.count - 1)));
  showOnly(n);
  updateUI(); savePos(); prefetch();
  if (document.fonts && document.fonts.status !== "loaded") document.fonts.ready.then(() => relayout());
  const f = new URLSearchParams(location.search).get("fold"); // design check: a page held part-way through a curl
  if (f) (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => new Promise(r => setTimeout(r, 600))).then(() => prepare(f < 0 ? -1 : 1)).then(t => { if (t) curlAnim(t, f < 0 ? -1 : 1).set(Math.min(1, Math.abs(+f))); });
  if (first) {
    R.el.classList.remove("calm");
    if (!LS.get("seenTip")) { toast("Swipe, or tap the edges of the page to turn it"); LS.set("seenTip", 1); }
  }
}
function closeReader(silent) {
  if (!R.open) return;
  R.open = false; R.el.hidden = true; $("#rd-pop").hidden = true;
  document.documentElement.classList.remove("rr-open");
}
function pageOf(n, anchor) {
  const el = n.flow.querySelector(`[data-id="${CSS.escape(anchor)}"]`);
  if (!el) return 0;
  const x = el.getBoundingClientRect().left - n.flow.getBoundingClientRect().left;
  const p = Math.max(0, Math.floor((x + 2) / R.size.step));
  return p - p % R.size.n;
}
function savePos() {
  const n = curNode(), it = R.seq[R.idx];
  LS.set("pos:" + R.m.id, {part: it.id, frac: n.count > 1 ? R.page / (n.count - 1) : 0, title: it.kind === "part" ? it.t : it.kind === "cover" ? "The cover" : it.t, t: Date.now()});
  const h = `#/r/${R.m.id}/${encodeURIComponent(it.id)}`;
  if (location.hash !== h) history.replaceState(null, "", h);
}
function prefetch() {
  [R.idx + 1, R.idx + 2, R.idx - 1].forEach(i => { const it = R.seq[i]; if (it && it.kind === "part") getText(`books/${R.m.id}/p/${it.id}.html`).catch(() => {}); });
}
function updateUI() {
  const n = curNode(), it = R.seq[R.idx];
  const total = R.seq.length;
  const g = (R.idx + (n.count > 1 ? R.page / n.count : 0)) / total;
  $("#rd-range").value = Math.round(g * 1000);
  $("#rd-where").textContent = it.kind === "part" ? `${it.t} · ${R.page + 1} of ${n.count}` : it.t;
  $("#rd-sub").textContent = it.kind === "part" ? it.t : R.m.vol;
}

/* ---------- turning ---------- */
function hasNext() { return R.page + R.size.n <= curNode().count - 1 || R.idx < R.seq.length - 1; }
function hasPrev() { return R.page > 0 || R.idx > 0; }
async function prepare(dir) {
  const c = curNode(), o = othNode();
  let idx = R.idx, page;
  const k = R.size.n;
  if (dir > 0) { if (R.page + k <= c.count - 1) page = R.page + k; else { idx++; page = 0; } }
  else { if (R.page > 0) page = R.page - k; else { idx--; page = Infinity; } }
  if (idx < 0 || idx >= R.seq.length) return null;
  if (idx === R.idx) { o.flow.className = c.flow.className; if (o.key !== c.key) await render(o, idx); }
  else await render(o, idx);
  page = place(o, page);
  if (R.size.spread && prefs.turn === "curl") { await render(R.back, idx); R.back.count = o.count; place(R.back, page); } // measured while hidden, so take the count from its twin
  return {node: o, idx, page};
}
function commit(t) {
  R.cur = 1 - R.cur; R.idx = t.idx; R.page = t.page;
  showOnly(curNode());
  updateUI(); savePos(); prefetch();
  const k = R.seq[R.idx].kind;
  if (k === "gap" || k === "end") R.el.classList.remove("calm"); // so the Buy button shows
}
let turning = null;
async function turn(dir) {
  $("#rd-note").hidden = true;
  if (turning) { turning.finish(); await turning.done; }
  if (dir > 0 ? !hasNext() : !hasPrev()) { nudge(dir); return; }
  const t = await prepare(dir); if (!t) return;
  R.el.classList.add("calm"); $("#rd-pop").hidden = true;
  const anim = prefs.turn === "curl" ? curlAnim(t, dir) : slideAnim(t, dir);
  turning = anim;
  await anim.run(0, 1, reduced ? 1 : prefs.turn === "curl" ? 620 : 380);
  turning = null;
  commit(t);
}
function nudge(dir) {
  const n = curNode(); if (reduced) return;
  n.animate([{transform: "translateX(0)"}, {transform: `translateX(${-dir * 14}px)`}, {transform: "translateX(0)"}], {duration: 260, easing: "ease-out"});
}
const ease = t => 1 - Math.pow(1 - t, 3);
const easeIO = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
function animator(set, curve) {
  let raf = 0, resolve, from = 0, to = 1, t0 = 0, dur = 1, now = 0, guard = 0;
  const a = {
    done: null,
    set(p) { now = p; set(p); },
    run(f, tt, d) {
      from = f; to = tt; dur = Math.max(1, d * Math.abs(tt - f)); t0 = performance.now();
      a.done = new Promise(r => resolve = r);
      const step = ts => {
        const k = Math.min(1, (ts - t0) / dur);
        a.set(from + (to - from) * curve(k));
        if (k < 1) raf = requestAnimationFrame(step); else { raf = 0; clearTimeout(guard); resolve(); }
      };
      raf = requestAnimationFrame(step);
      clearTimeout(guard); guard = setTimeout(() => a.finish(), dur + 300); // if frames are paused (background tab)
      return a.done;
    },
    finish() { clearTimeout(guard); if (raf) { cancelAnimationFrame(raf); raf = 0; a.set(to); resolve && resolve(); } },
    get now() { return now; }
  };
  return a;
}
/* slide: the old page glides away while the new one glides in beside it */
function slideAnim(t, dir) {
  const c = curNode(), o = t.node, W = R.size.sw + 8;
  o.style.visibility = "visible"; o.style.zIndex = 3; c.style.zIndex = 2;
  o.classList.add("slide-shadow");
  return animator(p => {
    c.style.transform = `translate3d(${-dir * W * p}px,0,0)`;
    o.style.transform = `translate3d(${dir * W * (1 - p)}px,0,0)`;
  }, ease);
}
/* page curl and page flip: the page folds along a line, its back shows, and it turns over.
   On a phone it is one page; on a wide screen the book lies open and the page flips across the spine. */
const geo = () => R.size.spread ? {spine: R.size.sw / 2, pw: R.size.sw / 2} : {spine: 0, pw: R.size.sw};
function curlAnim(t, dir, corner) {
  const c = curNode(), o = t.node, {sw, sh, spread} = R.size;
  const rev = !spread && dir < 0;                       // a phone turning back: the earlier page unfolds over this one
  const leaf = spread || dir > 0 ? c : o, under = leaf === c ? o : c;
  [c, o].forEach(resetNode);
  under.style.visibility = "visible"; under.style.zIndex = 1;
  leaf.style.visibility = "visible"; leaf.style.zIndex = 3; leaf.classList.add("leaf");
  R.fx.forEach(x => x.style.display = "block");
  R.flap.style.display = spread ? "none" : "block";
  R.back.style.display = spread ? "block" : "none";
  const left = spread && dir < 0;                       // an open book turning back lifts the left page
  const C = corner || {x: left ? 0 : sw, y: sh * 0.97};
  const E = {x: spread ? (left ? sw : 0) : -sw, y: C.y};
  const path = q => {
    const lift = Math.sin(Math.PI * q) * sh * 0.12 * (C.y > sh / 2 ? 1 : -1);
    return {x: C.x + (E.x - C.x) * q, y: C.y - lift};
  };
  const a = animator(p => { const q = rev ? 1 - p : p; fold(leaf, constrain(path(q), C), C, dir); }, easeIO);
  Object.assign(a, {leaf, C, E, rev, qOf: P => Math.max(0, Math.min(1, (P.x - C.x) / (E.x - C.x)))});
  return a;
}
function constrain(P, C) {
  const {sh} = R.size, g = geo(), sy = C.y > sh / 2 ? sh : 0;
  let dx = P.x - g.spine, dy = P.y - sy, d = Math.hypot(dx, dy);       // the page stays fixed at the spine
  if (d > g.pw) P = {x: g.spine + dx / d * g.pw, y: sy + dy / d * g.pw};
  const R2 = Math.hypot(g.pw, sh); dx = P.x - g.spine; dy = P.y - (sh - sy); d = Math.hypot(dx, dy);
  if (d > R2) P = {x: g.spine + dx / d * R2, y: sh - sy + dy / d * R2};
  return P;
}
function clipHalf(poly, M, n, sign) {
  const side = p => sign * ((p.x - M.x) * n.x + (p.y - M.y) * n.y);
  const out = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length], sa = side(a), sb = side(b);
    if (sa >= 0) out.push(a);
    if ((sa >= 0) !== (sb >= 0)) { const k = sa / (sa - sb); out.push({x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k}); }
  }
  return out;
}
const rectOf = (x0, x1) => [{x: x0, y: 0}, {x: x1, y: 0}, {x: x1, y: R.size.sh}, {x: x0, y: R.size.sh}];
const polyCSS = pts => pts.length < 3 ? "polygon(0 0,0 0,0 0)" : `polygon(${pts.map(p => `${p.x.toFixed(1)}px ${p.y.toFixed(1)}px`).join(",")})`;
const pathCSS = polys => `path("${polys.filter(p => p.length > 2).map(p => "M" + p.map(q => `${q.x.toFixed(1)} ${q.y.toFixed(1)}`).join(" L") + " Z").join(" ")}")`;
function grad(dir, M, stops) {
  const {sw: W, sh: H} = R.size;
  const ang = Math.atan2(dir.x, -dir.y) * 180 / Math.PI;
  const Lg = Math.abs(W * dir.x) + Math.abs(H * dir.y);
  const S = {x: W / 2 - dir.x * Lg / 2, y: H / 2 - dir.y * Lg / 2};
  const s0 = (M.x - S.x) * dir.x + (M.y - S.y) * dir.y;
  return `linear-gradient(${ang.toFixed(2)}deg,${stops.map(([o, c]) => `${c} ${(s0 + o).toFixed(1)}px`).join(",")})`;
}
function setClip(el, v) { el.style.clipPath = v; el.style.webkitClipPath = v; }
function fold(leaf, P, C, dir) {
  const {sw, spread} = R.size, h = sw / 2;
  const vx = P.x - C.x, vy = P.y - C.y, len = Math.hypot(vx, vy);
  if (len < 0.5) { setClip(leaf, "none"); R.fx.forEach(x => x.style.visibility = "hidden"); return; }
  R.fx.forEach(x => x.style.visibility = "visible");
  const n = {x: vx / len, y: vy / len}, M = {x: (P.x + C.x) / 2, y: (P.y + C.y) / 2};
  const leafR = !spread ? rectOf(0, sw) : dir > 0 ? rectOf(h, sw) : rectOf(0, h);
  const V = clipHalf(leafR, M, n, 1), L = clipHalf(leafR, M, n, -1);
  // the turning page keeps what has not lifted yet; on an open book the facing page stays too
  setClip(leaf, spread ? pathCSS([dir > 0 ? rectOf(0, h) : rectOf(h, sw), V]) : polyCSS(V));
  const depth = Math.min(len / 2, 140), far = Math.max(60, len / 2);
  setClip(R.shade, polyCSS(L));
  R.shade.style.background = grad({x: -n.x, y: -n.y}, M, [[0, "rgba(0,0,0,.38)"], [Math.max(18, depth * .7), "rgba(0,0,0,.10)"], [Math.max(40, depth * 1.4), "rgba(0,0,0,0)"]]);
  setClip(R.crease, polyCSS(V));
  R.crease.style.background = grad(n, M, [[0, "rgba(0,0,0,.20)"], [Math.max(10, depth * .25), "rgba(0,0,0,0)"]]);
  // mirror the lifted part across the fold, squeezed toward the fold so it reads as a page bending over
  const q = Math.min(1, len / (spread ? sw : 2 * sw));
  const k = spread ? 1 - 0.14 * Math.sin(Math.PI * q) : 0.52;
  const d = {x: -n.y, y: n.x};
  const r11 = 2 * d.x * d.x - 1, r12 = 2 * d.x * d.y, r22 = 2 * d.y * d.y - 1;
  const s11 = 1 - (1 - k) * n.x * n.x, s12 = -(1 - k) * n.x * n.y, s22 = 1 - (1 - k) * n.y * n.y;
  const a = s11 * r11 + s12 * r12, b = s12 * r11 + s22 * r12, c = s11 * r12 + s12 * r22, e = s12 * r12 + s22 * r22;
  if (!spread) {
    const tx = M.x - (a * M.x + c * M.y), ty = M.y - (b * M.x + e * M.y);
    R.flap.style.transform = `matrix(${a},${b},${c},${e},${tx},${ty})`;
    setClip(R.flap, polyCSS(L));
    R.flap.style.backgroundImage = grad({x: -n.x, y: -n.y}, M, [[0, "rgba(0,0,0,.22)"], [Math.max(5, far * .06), "rgba(255,255,255,.65)"], [far * .35, "rgba(255,255,255,.25)"], [far * .8, "rgba(0,0,0,.06)"], [far, "rgba(0,0,0,.16)"]]);
  } else {
    // the back of the turning page is the next page, printed the right way round
    const B = R.back, mir = p => ({x: sw - p.x, y: p.y});
    setClip(B, polyCSS(L.map(mir)));
    const tx = M.x + a * (sw - M.x) - c * M.y, ty = M.y + b * (sw - M.x) - e * M.y;
    B.style.transform = `matrix(${-a},${-b},${c},${e},${tx},${ty})`;
    B.shine.style.background = grad({x: n.x, y: -n.y}, mir(M), [[0, "rgba(0,0,0,.22)"], [Math.max(6, far * .05), "rgba(255,255,255,.32)"], [far * .45, "rgba(255,255,255,0)"], [far, "rgba(0,0,0,.10)"]]);
  }
}

/* ---------- jumping (contents, links, slider): no animation ---------- */
async function jump(idx, page, anchor) {
  if (turning) { turning.finish(); await turning.done; turning = null; }
  idx = Math.max(0, Math.min(idx, R.seq.length - 1));
  const o = othNode();
  await render(o, idx);
  const p = place(o, anchor ? pageOf(o, anchor) : page === Infinity ? o.count - 1 : page);
  commit({node: o, idx, page: p});
}
async function relayout() {
  if (!R.open) return;
  const n = curNode(), frac = n.count > 1 ? R.page / (n.count - 1) : 0;
  computeSize();
  R.nodes.forEach(x => x.key = null); R.back.key = null;
  await render(n, R.idx);
  R.page = place(n, Math.round(frac * (n.count - 1)));
  showOnly(n); updateUI();
}

/* ---------- notes: a money note or a glossary entry opens in place ---------- */
const NOTE_SEL = "aside, .mnote, .gl, .wh, .cy, .note, .fn, .footnote, li[id^=fn], .tl";
async function noteOrJump(idx, part, frag, a) {
  let el = null;
  const cur = curNode();
  if (R.seq[R.idx].id === part) el = cur.flow.querySelector(`[data-id="${CSS.escape(frag)}"]`);
  else {
    try {
      const t = document.createElement("template");
      t.innerHTML = await getText(`books/${R.m.id}/p/${part}.html`);
      el = t.content.querySelector(`[id="${CSS.escape(frag)}"]`);
    } catch {}
  }
  const box = el && el.closest(NOTE_SEL);
  if (box && box.textContent.length < 1600) {
    const c = box.cloneNode(true);
    c.querySelectorAll("[id]").forEach(x => x.removeAttribute("id"));
    c.querySelectorAll(".mn-back, .wback").forEach(x => x.replaceWith(...x.childNodes));
    c.querySelectorAll("a[data-go]").forEach(x => x.replaceWith(...x.childNodes));
    const n = $("#rd-note");
    n.querySelector(".nb").innerHTML = "";
    const wrap = document.createElement("div");
    wrap.className = `bk-${R.m.id} rr-body${R.m.cn ? " rr-cn" : ""}`;
    wrap.appendChild(c);
    n.querySelector(".nb").appendChild(wrap);
    n.querySelector(".nh").textContent = R.seq[idx].t;
    n.hidden = false;
    return;
  }
  jump(idx, 0, frag);
}

/* ---------- input ---------- */
let drag = null;
R.stage.addEventListener("pointerdown", e => {
  if (!R.open || e.button > 0 || e.target.closest(".rd-nav")) return;
  drag = {x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId, on: false, dir: 0, anim: null, tgt: null, ready: null, target: e.target};
});
R.stage.addEventListener("pointermove", e => {
  if (!drag || e.pointerId !== drag.id) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  if (!drag.on) {
    if (Math.abs(dx) < 10 || Math.abs(dx) < Math.abs(dy) * 1.2) { if (Math.abs(dy) > 14) drag = null; return; }
    if (getSelection && String(getSelection()).length) { drag = null; return; }
    const dir = dx < 0 ? 1 : -1;
    if (dir > 0 ? !hasNext() : !hasPrev()) { drag = null; return; }
    drag.on = true; drag.dir = dir;
    try { R.stage.setPointerCapture(e.pointerId); } catch {}
    R.el.classList.add("calm"); $("#rd-pop").hidden = true; $("#rd-note").hidden = true;
    if (turning) turning.finish();
    drag.ready = prepare(dir).then(t => {
      if (!drag || !t) return;
      drag.tgt = t;
      const sr = R.sheet.getBoundingClientRect(), {sw, sh, spread} = R.size;
      const top = (drag.y - sr.top) < sh / 2;
      const corner = {x: spread && dir < 0 ? 0 : sw, y: top ? sh * 0.03 : sh * 0.97};
      drag.anim = prefs.turn === "curl" ? curlAnim(t, dir, corner) : slideAnim(t, dir);
      drag.follow = prefs.turn === "curl" && (dir > 0 || spread);  // the corner follows the finger
    });
  }
  if (drag.anim) {
    const {sw} = R.size;
    if (drag.follow) {
      const C = drag.anim.C, P = constrain({x: C.x + dx * 1.15, y: C.y + dy * 0.7}, C);
      fold(drag.anim.leaf, P, C, drag.dir);
      drag.p = drag.anim.qOf(P);
    } else {
      const p = Math.max(0, Math.min(1, (drag.dir > 0 ? -dx : dx) / (sw * (prefs.turn === "curl" ? 1.3 : 1))));
      drag.anim.set(p); drag.p = p;
    }
    drag.v = dx / Math.max(1, performance.now() - drag.t);
  }
});
async function endDrag(e) {
  if (!drag || (e && e.pointerId !== drag.id)) return;
  const d = drag; drag = null;
  if (!d.on) {
    // a tap
    if (e.type === "pointercancel") return;
    const dt = performance.now() - d.t;
    if (dt > 600 || d.target.closest("a,button,input,[data-act],#rd-note")) return;
    if (!$("#rd-note").hidden) { $("#rd-note").hidden = true; return; }
    if (String(getSelection && getSelection()).length) return;
    const r = R.sheet.getBoundingClientRect(), x = (e.clientX - r.left) / r.width;
    if (e.clientX < r.left || e.clientX > r.right) { turn(e.clientX < r.left ? -1 : 1); return; }
    if (x < 0.3) turn(-1); else if (x > 0.7) turn(1); else { R.el.classList.toggle("calm"); $("#rd-pop").hidden = true; }
    return;
  }
  await d.ready;
  if (!d.anim) return;
  const p = d.p || 0, fast = Math.abs(d.v || 0) > 0.45 && Math.sign(d.v) === -d.dir;
  const go = p > 0.22 || fast;
  const a = prefs.turn === "curl" ? curlAnim(d.tgt, d.dir, d.anim.C) : d.anim;
  turning = a;
  await a.run(p, go ? 1 : 0, reduced ? 1 : prefs.turn === "curl" ? 560 : 340);
  turning = null;
  if (go) commit(d.tgt); else showOnly(curNode());
}
R.stage.addEventListener("pointerup", endDrag);
// keep iPhone Safari from bouncing the whole screen while a page is swiped
R.stage.addEventListener("touchmove", e => { if (e.touches.length === 1) e.preventDefault(); }, {passive: false});
R.stage.addEventListener("pointercancel", endDrag);

R.el.addEventListener("click", e => {
  if (!e.target.closest("#rd-note") && !$("#rd-note").hidden) { $("#rd-note").hidden = true; if (!e.target.closest("a")) return; }
  const a = e.target.closest("a[data-go]");
  if (a && R.open) {
    e.preventDefault();
    const [part, frag] = a.dataset.go.split("#");
    const idx = R.seq.findIndex(s => s.id === part);
    if (idx < 0) return;
    if (frag) noteOrJump(idx, part, frag, a); else jump(idx, 0, "");
    return;
  }
  const act = e.target.closest("[data-act]");
  if (!act) return;
  const k = act.dataset.act;
  if (k === "close" || k === "toc") { e.preventDefault(); location.hash = "#/b/" + R.m.id; }
  else if (k === "shelf") { e.preventDefault(); location.hash = "#/"; }
  else if (k === "next") { e.preventDefault(); turn(1); }
  else if (k === "note-x") $("#rd-note").hidden = true;
  else if (k === "prev") turn(-1);
  else if (k === "prefs") { const p = $("#rd-pop"); p.hidden = !p.hidden; act.setAttribute("aria-expanded", String(!p.hidden)); }
});
document.addEventListener("keydown", e => {
  if (!R.open || e.target.matches("input,textarea")) return;
  if (["ArrowRight", "PageDown", " "].includes(e.key)) { e.preventDefault(); turn(1); }
  else if (["ArrowLeft", "PageUp"].includes(e.key)) { e.preventDefault(); turn(-1); }
  else if (e.key === "Escape") { if (!$("#rd-pop").hidden) $("#rd-pop").hidden = true; else location.hash = "#/b/" + R.m.id; }
});
let wheelT = 0;
R.stage.addEventListener("wheel", e => {
  if (!R.open) return;
  const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
  if (Math.abs(d) < 24) return;
  e.preventDefault();
  const now = performance.now(); if (now - wheelT < 450) return; wheelT = now;
  turn(d > 0 ? 1 : -1);
}, {passive: false});
$("#rd-range").addEventListener("change", e => {
  const g = e.target.value / 1000 * R.seq.length;
  const idx = Math.min(R.seq.length - 1, Math.floor(g));
  jump(idx, 0).then(() => { const n = curNode(); const p = place(n, Math.floor((g - idx) * n.count)); R.page = p; updateUI(); savePos(); });
});
$("#rd-pop").addEventListener("click", e => {
  const b = e.target.closest("button[data-v]"); if (!b) return;
  const k = b.parentElement.dataset.pref, v = b.dataset.v;
  if (k === "turn") { prefs.turn = v; toast(v === "curl" ? "Page flip: swipe slowly and the page follows your finger" : "Slide: pages glide side to side"); }
  if (k === "fs") { prefs.fs = v === "0" ? 0 : Math.max(-2, Math.min(4, prefs.fs + Number(v))); relayout(); }
  if (k === "theme") { prefs.theme = v; applyTheme(); }
  savePrefs(); syncPrefsUI();
});
function syncPrefsUI() {
  document.querySelectorAll("#rd-pop .seg").forEach(s => s.querySelectorAll("button").forEach(b => {
    const k = s.dataset.pref;
    b.setAttribute("aria-pressed", String(k === "fs" ? (b.dataset.v === "0" && prefs.fs === 0) : prefs[k] === b.dataset.v));
  }));
}
let toastT;
function toast(msg) { const t = $("#rd-toast"); t.textContent = msg; t.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("on"), 2600); }
let rsT;
addEventListener("resize", () => { clearTimeout(rsT); rsT = setTimeout(relayout, 180); });
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", applyTheme);

/* ------------------------------------------------------------ routing */
function route() {
  const h = location.hash.replace(/^#\/?/, "");
  const [kind, id, ...rest] = h.split("/");
  if (kind === "b" && id) showBook(id);
  else if (kind === "r" && id) {
    if (R.open && R.m && R.m.id === id) {
      const key = decodeURIComponent(rest.join("/") || ""), [part, frag] = key.split("#");
      if (R.seq[R.idx] && R.seq[R.idx].id === part) return;
      const idx = R.seq.findIndex(s => s.id === part); if (idx >= 0) jump(idx, 0, frag || "");
      return;
    }
    openReader(id, rest.join("/"));
  }
  else showShelf();
}
addEventListener("hashchange", route);
route();
})();
