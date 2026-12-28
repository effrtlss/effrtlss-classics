/* effrtlss.one/chengyu/cards/ : flash cards for the chengyu, the same system as Explore Mohican's.
   Scheduling is FSRS (Free Spaced Repetition Scheduler, version 5, the method Anki uses by default) with its standard
   default parameters, written from the published algorithm (open-spaced-repetition, MIT licence), as on mohican.effrtlss.one.
   Progress lives in this browser's storage ("cy-srs-v1"). A card keeps s (stability, days), d (difficulty, 1 to 10),
   last (day of the last answer), due (day), ivl (days until due), n (answers) and miss (Again answers).
   Decks: every chengyu, your saved chengyu (cyx.js), one of the seventeen themes, or one book.
   Directions: characters → meaning, meaning → characters, characters → pinyin. */
(() => {
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]));
const HAN = /[\u3400-\u9fff\uf900-\ufaff]/;
const SITE = document.documentElement.dataset.site || "";
const EXT = SITE ? ' target="_blank" rel="noopener"' : "";
const BASE = window.CYX ? CYX.base : "/chengyu/";
const pageUrl = z => SITE + "/chengyu/" + encodeURIComponent([...z].filter(c => HAN.test(c)).join("")) + "/";
const store = {
  get: k => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { localStorage.setItem(k, v); } catch {} }
};

/* ---------------------------------------------------------- FSRS v5, default parameters */
const FW = [0.40255, 1.18385, 3.173, 15.69105, 7.1949, 0.5345, 1.4604, 0.0046, 1.54575, 0.1192, 1.01925, 1.9395, 0.11, 0.29605, 2.2698, 0.2315, 2.9898, 0.51655, 0.6621];
const F_DECAY = -0.5, F_FACTOR = 19 / 81, F_RETAIN = 0.9, F_MAXIVL = 36500;
const RATING = {again: 1, hard: 2, good: 3, easy: 4};
const clampD = d => Math.min(10, Math.max(1, d));
const initS = g => Math.max(FW[g - 1], 0.1);
const initD = g => clampD(FW[4] - Math.exp(FW[5] * (g - 1)) + 1);
const nextD = (d, g) => { const delta = -FW[6] * (g - 3), nd = d + delta * (10 - d) / 9; return clampD(FW[7] * initD(4) + (1 - FW[7]) * nd); };
const recallP = (t, st) => Math.pow(1 + F_FACTOR * t / st, F_DECAY);
const ivlOf = st => Math.min(F_MAXIVL, Math.max(1, Math.round(st / F_FACTOR * (Math.pow(F_RETAIN, 1 / F_DECAY) - 1))));
const recallS = (d, st, r, g) => st * (1 + Math.exp(FW[8]) * (11 - d) * Math.pow(st, -FW[9]) * (Math.exp((1 - r) * FW[10]) - 1) * (g === 2 ? FW[15] : 1) * (g === 4 ? FW[16] : 1));
const forgetS = (d, st, r) => Math.min(st, FW[11] * Math.pow(d, -FW[12]) * (Math.pow(st + 1, FW[13]) - 1) * Math.exp((1 - r) * FW[14]));
const shortS = (st, g) => st * Math.exp(FW[17] * (g - 3 + FW[18]));
// what each answer would do to a card today: {1: {s, d, ivl}, 2: ..., 3: ..., 4: ...}
function fsrsNext(c, t) {
  const out = {};
  for (const g of [1, 2, 3, 4]) {
    let ns, nd;
    if (!c) { ns = initS(g); nd = initD(g); }
    else {
      const el = Math.max(0, t - c.last); nd = nextD(c.d, g);
      if (el === 0) ns = shortS(c.s, g);
      else { const r = recallP(el, c.s); ns = g === 1 ? forgetS(c.d, c.s, r) : recallS(c.d, c.s, r, g); }
    }
    out[g] = {s: Math.max(0.1, ns), d: nd, ivl: g === 1 ? 0 : ivlOf(ns)};
  }
  out[2].ivl = Math.min(out[2].ivl, out[3].ivl);     // Hard never waits longer than Good,
  out[3].ivl = Math.max(out[3].ivl, out[2].ivl + 1); // Good waits longer than Hard,
  out[4].ivl = Math.max(out[4].ivl, out[3].ivl + 1); // and Easy longer than Good
  return out;
}

/* ---------------------------------------------------------- progress in this browser */
const SRS_KEY = "cy-srs-v1";
const today = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 86400000);
let canSave = true;
function loadSrs() {
  try { const t = localStorage.getItem(SRS_KEY); const o = t ? JSON.parse(t) : {}; return {cards: o.cards || {}, log: o.log || {}, days: o.days || {}}; }
  catch { canSave = false; return {cards: {}, log: {}, days: {}}; }
}
let srs = loadSrs();
function saveSrs() { try { localStorage.setItem(SRS_KEY, JSON.stringify(srs)); } catch { canSave = false; } }

/* ---------------------------------------------------------- decks and directions */
const DIRS = {zh: "Characters → meaning", en: "Meaning → characters", py: "Characters → pinyin"};
let D = null, E = [], BY = null;
const prac = {dir: DIRS[store.get("cy-pdir")] ? store.get("cy-pdir") : "zh", src: store.get("cy-psrc") || "all", card: null, kind: "", shown: false, again: [], cram: []};
const newPerDay = () => +(store.get("cy-newday") || 10);
const keyOf = e => prac.dir + ":" + e.zh;
const hashStr = t => { let h = 2166136261; for (const c of t) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
const ORDER_SEED = (() => { let v = store.get("cy-order-seed"); if (!v) { v = Math.random().toString(36).slice(2, 10); store.set("cy-order-seed", v); } return v; })();
const shuffleKey = e => hashStr(ORDER_SEED + ":" + e.zh);
const savedList = () => (window.CYX ? CYX.saved() : []).map(z => BY.get(z)).filter(Boolean);
function validSrc(v) {
  v = String(v || "");
  if (v === "all" || v === "saved") return v;
  if (v.startsWith("th:")) return D.themes.some(t => "th:" + t.t === v) ? v : null;
  if (v.startsWith("bk:")) return D.books.some(b => "bk:" + b.id === v) ? v : null;
  return null;
}
function deckOf(v) {
  if (v === "saved") return savedList();
  if (v.startsWith("th:")) { const t = v.slice(3); return E.filter(e => e.th.includes(t)); }
  if (v.startsWith("bk:")) { const b = v.slice(3); return E.filter(e => e.src.some(s => s.b === b)); }
  return E;
}
const bookName = b => b.t + (b.id.startsWith("ddj") ? (b.v ? ", " + b.v : "") : b.v ? ", " + b.v.replace("Volume", "Vol.") : "");
function deckTitle(v) {
  if (v === "all") return "Every chengyu";
  if (v === "saved") return "My chengyu";
  if (v.startsWith("th:")) return "Theme: " + v.slice(3);
  if (v.startsWith("bk:")) { const b = D.books.find(x => "bk:" + x.id === v); return b ? bookName(b) : v; }
  return v;
}
const deck = () => deckOf(prac.src);
function newToday() { const l = srs.log[today()] || {}; return l[prac.dir] || 0; }
function queue() {
  const d = deck(), t = today(), due = [], fresh = [];
  for (const e of d) {
    const c = srs.cards[keyOf(e)];
    if (!c) fresh.push(e); else if (c.due <= t && !prac.again.some(x => x.zh === e.zh)) due.push(e);
  }
  due.sort((a, b) => srs.cards[keyOf(a)].due - srs.cards[keyOf(b)].due);
  if (prac.src !== "saved") fresh.sort((a, b) => shuffleKey(a) - shuffleKey(b));   // saved chengyu come in the order you saved them
  return {due, fresh, room: prac.src !== "all" ? fresh.length : Math.max(0, newPerDay() - newToday()), total: d.length};
}

/* ---------------------------------------------------------- the card */
function il(e) {
  const L = e.il || {c: [...e.zh], p: e.py.split(/\s+/), g: []};
  let k = 0;
  const cols = [...e.zh].map(ch => {
    if (!HAN.test(ch)) return `<span class="ic p" aria-hidden="true"><b>${esc(ch)}</b></span><span class="lb" aria-hidden="true"></span>`;
    const i = k++;
    return `<span class="ic" data-part="${esc(ch)}" role="button" tabindex="0"><b>${esc(ch)}</b><i>${esc((L.p[i] || "").replace(/[,，]$/, ""))}</i><em>${esc((L.g[i] || "").replace(/[,，]$/, ""))}</em></span>`;
  }).join("");
  return `<div class="il big fc-il${k > 4 ? " long" : ""}" lang="zh-Hans">${cols}</div>`;
}
const natural = e => e.en || e.m;
const meanDiffers = e => e.m && e.m.replace(/[.:;]\s*$/, "") !== (e.en || "").replace(/[.:;]\s*$/, "");
const zhBig = e => `<div class="fc-zh" lang="zh-Hans">${esc(e.zh)}</div>`;
const say = e => window.CYX ? `<button type="button" class="lk say" data-say="${esc(CYX.slug(e.zh))}" aria-label="Listen to ${esc(e.zh)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4zm12.5 3a4.5 4.5 0 0 0-2.5-4v8a4.5 4.5 0 0 0 2.5-4z"/></svg>Listen</button>` : "";
const days = n => n === 0 ? "soon" : n === 1 ? "1 day" : n < 45 ? `${n} days` : n < 365 ? `${Math.round(n / 30)} mo` : `${(n / 365).toFixed(n < 3650 ? 1 : 0).replace(/\.0$/, "")} yr`;
const pl = (n, one, many) => (n === 1 ? one : many);

function nextCard() {
  const q = queue();
  const back = prac.again.findIndex(x => x.wait <= 0);
  prac.again.forEach(x => { x.wait -= 1; });
  let e = null, kind = "";
  if (back >= 0) { e = BY.get(prac.again.splice(back, 1)[0].zh); kind = "again"; }
  else if (prac.cram.length) { e = BY.get(prac.cram.shift()); kind = "extra"; }
  else if (q.due.length) { e = q.due.find(x => !prac.card || x.zh !== prac.card.zh) || q.due[0]; kind = "review"; }
  else if (q.room && q.fresh.length) { e = q.fresh[0]; kind = "new"; }
  else if (prac.again.length) { e = BY.get(prac.again.shift().zh); kind = "again"; }
  prac.card = e; prac.kind = kind; prac.shown = false;
  renderCard(q);
}
function doneSum() {
  const td = srs.days[today()];
  return td && td.n ? `<p class="fc-done">You answered <b>${td.n}</b> ${pl(td.n, "card", "cards")} today, <b>${Math.round(100 * td.ok / td.n)}%</b> right.</p>` : "";
}
function renderCard(q) {
  renderSetup(q);
  const e = prac.card, box = $("card");
  box.dataset.zh = e ? e.zh : "";
  $("studyDeck").textContent = `${deckTitle(prac.src)} · ${DIRS[prac.dir]}`;
  if (!e && prac.src === "saved" && !q.total) {
    box.innerHTML = `<p class="fc-tag">My chengyu is empty</p><p>Tap <b>☆ Save</b> on any chengyu in Explore Chengyu or on its page, and it shows up here.</p>
      <div class="fc-acts"><a class="lk ac" href="${esc(SITE)}/chengyu/"${EXT}>Go to Explore Chengyu</a></div>`;
    return;
  }
  if (!e) {
    box.innerHTML = `<p class="fc-tag">Done for today</p><p>${prac.src === "all" ? "No cards are due. Come back tomorrow, or learn a few more now." : "Every card in this deck is done until its next review day."}</p>${doneSum()}
      <div class="fc-acts">${prac.src === "all" ? `<button type="button" class="lk ac" data-p="extra">Learn 5 more</button>` : `<button type="button" class="lk ac" data-p="cram">Go through the whole deck again now</button>`}<a class="lk" href="#stats">See your stats</a><a class="lk" href="#cards">Back to decks</a></div>`;
    return;
  }
  const tag = {new: "New", review: "Review", again: "Try again", extra: "Extra practice"}[prac.kind] || "";
  const ask = prac.dir === "en" ? "Which chengyu says this?" : prac.dir === "py" ? "How do you say it?" : "What does it mean?";
  // front: only the prompt. Back: the characters turn into the word-by-word lines in the same place, then the English once.
  let html = `<p class="fc-tag">${tag}</p>`;
  if (!prac.shown) {
    html += (prac.dir === "en" ? `<p class="fc-en">${esc(natural(e))}</p>` : zhBig(e)) +
      `<p class="fc-hint">${ask}</p><div class="fc-acts"><button type="button" class="lk ac fc-show" data-p="show">Show answer</button></div>`;
  } else {
    const nx = fsrsNext(srs.cards[keyOf(e)], today());
    const en = natural(e), m = e.m || "";
    // say the English once: the meaning when it only adds to the short English, otherwise both
    const more = meanDiffers(e) && !m.toLowerCase().startsWith(en.replace(/[.:;]\s*$/, "").toLowerCase()) ? m : "";
    const lead = meanDiffers(e) && !more ? m : en;
    html += (prac.dir === "en" ? `<p class="fc-en q">${esc(en)}</p>` : "") + il(e) + `<p class="pp-tip">Tap a character to see its parts.</p>` +
      `<div class="fc-ans">${prac.dir === "en" ? "" : `<p class="fc-en">${esc(lead)}</p>`}${more ? `<p class="fc-mean">${esc(more)}</p>` : ""}
      <div class="tools">${window.CYX ? CYX.tools(e.zh, e.py) : ""}<a class="lk" href="${esc(pageUrl(e.zh))}"${EXT}>Full entry ›</a></div>
    </div>
    <div class="fc-grade">
      <button type="button" class="lk" data-p="again">Again<small>${days(0)}</small></button>
      <button type="button" class="lk" data-p="hard">Hard<small>${days(nx[2].ivl)}</small></button>
      <button type="button" class="lk ac solid" data-p="good">Good<small>${days(nx[3].ivl)}</small></button>
      <button type="button" class="lk" data-p="easy">Easy<small>${days(nx[4].ivl)}</small></button>
    </div>`;
  }
  box.innerHTML = html;
}
function grade(how) {
  const e = prac.card, k = keyOf(e), t = today();
  const old = srs.cards[k], g = RATING[how] || 3, nx = fsrsNext(old, t)[g];
  const c = Object.assign({n: 0, miss: 0}, old || {});
  if (!old && prac.src === "all") { const l = srs.log[t] = srs.log[t] || {}; l[prac.dir] = (l[prac.dir] || 0) + 1; }   // only the all-chengyu deck uses up the daily new cards
  c.n += 1;
  const dl = srs.days[t] = srs.days[t] || {n: 0, ok: 0}; dl.n += 1; if (how !== "again") dl.ok += 1;
  c.s = +nx.s.toFixed(4); c.d = +nx.d.toFixed(4); c.last = t; c.ivl = nx.ivl; c.due = t + nx.ivl;
  if (how === "again") { c.miss += 1; prac.again.push({zh: e.zh, wait: 3}); }
  srs.cards[k] = c; saveSrs(); nextCard();
}

/* ---------------------------------------------------------- the deck screen */
function renderSetup(q) {
  q = q || queue();
  document.querySelectorAll("[data-dir]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.dir === prac.dir)));
  const seg = prac.src.startsWith("th:") ? "th" : prac.src.startsWith("bk:") ? "bk" : prac.src;
  document.querySelectorAll("[data-seg]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.seg === seg)));
  $("deckRow").hidden = seg !== "th" && seg !== "bk";
  if (seg === "th") $("deckSel").innerHTML = D.themes.map(t => `<option value="th:${esc(t.t)}">${esc(t.t)} (${deckOf("th:" + t.t).length})</option>`).join("");
  if (seg === "bk") $("deckSel").innerHTML = D.books.map(b => `<option value="bk:${esc(b.id)}">${esc(bookName(b))} (${deckOf("bk:" + b.id).length})</option>`).join("");
  if (seg === "th" || seg === "bk") $("deckSel").value = prac.src;
  $("newRow").hidden = prac.src !== "all";
  $("newDay").value = String(newPerDay());
  const nNew = Math.min(q.room, q.fresh.length), nDue = q.due.length + prac.again.length;
  $("start").textContent = nDue || nNew ? `Start: ${nDue} due, ${nNew} new` : "Start: nothing due today";
  $("deckSum").textContent = `${deckTitle(prac.src)} · ${q.total} ${pl(q.total, "card", "cards")}`;
  const sm = summary(prac.dir), st = streakInfo();
  $("pSum").textContent = `${sm.learned} learned in this direction · ${st.cur ? `${st.cur}-day streak` : "no streak yet"}`;
  $("saveNote").textContent = canSave
    ? "Your progress is saved automatically in this browser on this device. No account is needed. To move it to another device or browser, save it to a file and load it there."
    : "This browser is not letting the page save anything (for example in a private window), so progress will be lost when you close it.";
}
function setSrc(v) {
  prac.src = validSrc(v) || "all"; store.set("cy-psrc", prac.src); prac.again = []; prac.cram = [];
  nextCard();
}
function setDir(d) { prac.dir = d; store.set("cy-pdir", d); prac.again = []; nextCard(); }

/* ---------------------------------------------------------- stats */
const LEARNED_IVL = 7;   // learned: the next review is a week or more away
function studyDays() {
  const d = new Set();
  for (const [k, v] of Object.entries(srs.days)) if (v && v.n) d.add(+k);
  return d;
}
function streakInfo() {
  const d = studyDays(), t = today();
  let cur = 0; const start = d.has(t) ? t : t - 1;
  while (d.has(start - cur)) cur += 1;
  let best = 0, run = 0;
  [...d].sort((a, b) => a - b).forEach((x, k, a) => { run = k && x === a[k - 1] + 1 ? run + 1 : 1; best = Math.max(best, run); });
  return {cur, best, total: d.size, today: d.has(t)};
}
function summary(dir) {
  const p = dir + ":";
  let studied = 0, learned = 0, answers = 0, missed = 0; const hard = [];
  for (const [k, c] of Object.entries(srs.cards)) {
    if (!k.startsWith(p)) continue;
    studied += 1; if ((c.ivl || 0) >= LEARNED_IVL) learned += 1;
    answers += c.n || 0; missed += c.miss || 0;
    if (c.miss > 0) hard.push({zh: k.slice(p.length), miss: c.miss, n: c.n || c.miss});
  }
  hard.sort((a, b) => b.miss - a.miss || b.miss / b.n - a.miss / a.n);
  return {studied, learned, answers, missed, correct: answers - missed, hard: hard.slice(0, 10)};
}
function deckProgress() {
  const srcs = ["all", "saved", ...D.themes.map(t => "th:" + t.t), ...D.books.map(b => "bk:" + b.id)], rows = [];
  for (const v of srcs) {
    const list = deckOf(v); if (!list.length) continue;
    let started = 0, learned = 0;
    for (const e of list) { const c = srs.cards[prac.dir + ":" + e.zh]; if (!c) continue; started += 1; if ((c.ivl || 0) >= LEARNED_IVL) learned += 1; }
    if (v !== "all" && v !== prac.src && !started) continue;
    rows.push({name: deckTitle(v), learned, total: list.length});
  }
  return rows;
}
function renderStats() {
  const q = queue(), s = summary(prac.dir), st = streakInfo(), t = today();
  const pct = (a, b) => b ? Math.round(100 * a / b) : 0;
  let inDeck = 0, dueNow = 0, tomorrow = 0;
  for (const e of deck()) { const c = srs.cards[keyOf(e)]; if (!c) continue; if ((c.ivl || 0) >= LEARNED_IVL) inDeck += 1; if (c.due <= t) dueNow += 1; if (c.due <= t + 1) tomorrow += 1; }
  const td = srs.days[t] || {n: 0, ok: 0};
  const tile = (big, small, bar) => `<div class="stat"><b>${big}</b><span>${small}</span>${bar == null ? "" : `<div class="bar"><i style="width:${bar}%"></i></div>`}</div>`;
  const newTomorrow = prac.src === "all" ? Math.min(newPerDay(), q.fresh.length) : q.fresh.length;
  $("statsBody").innerHTML = `
    <h3>This deck: ${esc(deckTitle(prac.src))}</h3>
    <div class="stats three">
      ${tile(`${inDeck} <small>/ ${q.total}</small>`, `learned (${pct(inDeck, q.total)}%)`, pct(inDeck, q.total))}
      ${tile(dueNow, pl(dueNow, "card due today", "cards due today"))}
      ${tile(tomorrow, `${pl(tomorrow, "review", "reviews")} due tomorrow if you stop now${newTomorrow ? `, plus ${newTomorrow} new` : ""}`)}
    </div>
    <h3>Progress in your decks</h3>
    <ul class="decks">${deckProgress().map(r => `<li><span>${esc(r.name)}</span><span class="n">${r.learned} of ${r.total} learned</span><div class="bar"><i style="width:${pct(r.learned, r.total)}%"></i></div></li>`).join("")}</ul>
    <h3>All your ${esc(DIRS[prac.dir])} cards</h3>
    <div class="stats four">
      ${tile(s.studied, pl(s.studied, "chengyu studied", "chengyu studied"))}
      ${tile(s.learned, "learned")}
      ${tile(`${pct(s.correct, s.answers)}%`, `answers right: ${s.correct} right, ${s.missed} Again`, pct(s.correct, s.answers))}
      ${tile(s.answers, pl(s.answers, "card answered in all", "cards answered in all"))}
    </div>
    <h3>Right answers by direction</h3>
    <div class="stats three">${Object.entries(DIRS).map(([d, name]) => { const x = summary(d);
      return x.answers ? tile(`${pct(x.correct, x.answers)}%`, `${esc(name)}: ${x.correct} of ${x.answers} right`, pct(x.correct, x.answers)) : tile("–", `${esc(name)}: no answers yet`); }).join("")}</div>
    <h3>Your study days</h3>
    <div class="stats four">
      ${tile(`${st.cur} ${pl(st.cur, "day", "days")}`, st.cur ? (st.today ? "streak, including today" : "streak: study today to keep it") : "streak: study today to start one")}
      ${tile(`${st.best} ${pl(st.best, "day", "days")}`, "longest streak")}
      ${tile(st.total, pl(st.total, "day studied", "days studied"))}
      ${tile(td.n, td.n ? `${pl(td.n, "card", "cards")} today, ${pct(td.ok, td.n)}% right` : "cards answered today")}
    </div>
    <h3>Hardest ${esc(DIRS[prac.dir])} cards</h3>
    ${s.hard.length ? `<ul class="hardl">${s.hard.map(h => { const e = BY.get(h.zh);
      return `<li><a href="${esc(pageUrl(h.zh))}"${EXT} lang="zh-Hans">${esc(h.zh)}</a><span>${e ? esc(e.py) + " · " + esc(natural(e)) : ""}</span><span class="n">missed ${h.miss} of ${h.n}</span></li>`; }).join("")}</ul>`
      : `<p class="note">No missed cards yet. The chengyu you miss most often show up here.</p>`}
    <p class="note">A chengyu counts as <b>learned</b> once its next review is a week or more away. Tapping Again shortens its next gap. Each direction keeps its own cards, so a chengyu you know by sight may still be new as Meaning → characters. Everything here is kept in this browser and goes into your progress file.</p>`;
}

/* ---------------------------------------------------------- progress file */
function saveFile() {
  const blob = new Blob([JSON.stringify({app: "effrtlss Explore Chengyu", v: 1, saved: window.CYX ? CYX.saved() : [], srs}, null, 1)], {type: "application/json"});
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `chengyu-progress-${new Date().toLocaleDateString("en-CA")}.json`;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
function loadFile(f) {
  f.text().then(t => {
    const o = JSON.parse(t); if (!o || !o.srs || typeof o.srs.cards !== "object") throw new Error("not a progress file");
    srs = {cards: o.srs.cards || {}, log: o.srs.log || {}, days: o.srs.days || {}}; saveSrs();
    if (Array.isArray(o.saved)) { try { localStorage.setItem("cy-saved", JSON.stringify(o.saved.filter(x => typeof x === "string"))); } catch {} location.reload(); return; }
    nextCard(); window.CYX && CYX.toast("Progress loaded");
  }).catch(() => window.CYX && CYX.toast("That file is not a chengyu progress file"));
}

/* ---------------------------------------------------------- views and events */
function view() {
  const h = location.hash.slice(1);
  if (h === "saved") { setSrc("saved"); history.replaceState(null, "", "#cards"); }
  const v = h === "study" || h === "stats" ? h : "cards";
  ["cards", "study", "stats"].forEach(x => { $("v-" + x).hidden = x !== v; });
  if (v === "stats") renderStats();
  if (v === "study" && !prac.card) nextCard();
  scrollTo(0, 0);
}
document.addEventListener("click", ev => {
  const t = ev.target;
  const b = t.closest("[data-p]");
  if (b && $("card").contains(b)) {
    const p = b.dataset.p;
    if (p === "show") { prac.shown = true; renderCard(queue()); }
    else if (p === "cram") { prac.cram = deck().map(x => x.zh).sort(() => Math.random() - 0.5); nextCard(); }
    else if (p === "extra") { const l = srs.log[today()] = srs.log[today()] || {}; l[prac.dir] = Math.max(0, (l[prac.dir] || 0) - 5); saveSrs(); nextCard(); }
    else grade(p);
    return;
  }
  const d = t.closest("[data-dir]"); if (d) { setDir(d.dataset.dir); return; }
  const s = t.closest("[data-seg]");
  if (s) {
    const seg = s.dataset.seg;
    if (seg === "th") setSrc(prac.src.startsWith("th:") ? prac.src : store.get("cy-last-th") || "th:" + D.themes[0].t);
    else if (seg === "bk") setSrc(prac.src.startsWith("bk:") ? prac.src : store.get("cy-last-bk") || "bk:" + D.books[0].id);
    else setSrc(seg);
    return;
  }
  if (t.closest("#saveFile")) { saveFile(); return; }
});
$("deckSel").addEventListener("change", ev => { const v = ev.target.value; store.set(v.startsWith("th:") ? "cy-last-th" : "cy-last-bk", v); setSrc(v); });
$("newDay").addEventListener("change", ev => { store.set("cy-newday", ev.target.value); nextCard(); });
$("loadFile").addEventListener("change", ev => { const f = ev.target.files[0]; if (f) loadFile(f); ev.target.value = ""; });
document.addEventListener("keydown", ev => {
  if ($("v-study").hidden || !prac.card || /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName) || document.querySelector(".wr")) return;
  if (ev.key === " " && !prac.shown) { ev.preventDefault(); prac.shown = true; renderCard(queue()); }
  else if (prac.shown && ["1", "2", "3", "4"].includes(ev.key)) grade(["again", "hard", "good", "easy"][+ev.key - 1]);
});
addEventListener("hashchange", view);
addEventListener("cy-saved", () => { if (prac.src === "saved" && !prac.shown) nextCard(); else renderSetup(); });

fetch(BASE + "chengyu.json?v=" + (document.documentElement.dataset.v || "1")).then(r => r.json()).then(d => {
  D = d; E = d.entries; BY = new Map(E.map(e => [e.zh, e]));
  prac.src = validSrc(prac.src) || "all";
  $("loading").hidden = true; $("setup").hidden = false;
  nextCard(); view();
}).catch(err => { $("loading").textContent = "The chengyu could not load. Please try again in a moment."; console.error(err); });
})();
