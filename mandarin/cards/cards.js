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
const pageUrl = z => (BY && BY.get(z) && BY.get(z).url) || SITE + "/chengyu/" + encodeURIComponent([...z].filter(c => HAN.test(c)).join("")) + "/";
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
// Test: show one thing, answer by writing the characters or typing the pinyin. Each pair keeps its own cards ("t:en-w:海纳百川").
const SHOW = {zh: "Characters", en: "English", py: "Pinyin", au: "Jenny’s voice"};
const ANS = {w: "Writing", p: "Pinyin"};
const okPair = (sh, an) => !(sh === "zh" && an === "w") && !(sh === "py" && an === "p");
const TESTS = {};
for (const sh in SHOW) for (const an in ANS) if (okPair(sh, an)) TESTS[`t:${sh}-${an}`] = `${SHOW[sh]} → ${ANS[an].toLowerCase()}`;
const dirName = d => DIRS[d] || (TESTS[d] ? "Test: " + TESTS[d] : d);
let D = null, E = [], BY = null;
const prac = {
  mode: store.get("cy-mode") === "test" ? "test" : "review",
  rdir: DIRS[store.get("cy-pdir")] ? store.get("cy-pdir") : "zh",
  tdir: TESTS[store.get("cy-tdir")] ? store.get("cy-tdir") : "t:en-w",
  src: store.get("cy-psrc") || "all", card: null, kind: "", shown: false, again: [], cram: []
};
prac.dir = prac.mode === "test" ? prac.tdir : prac.rdir;
const testing = () => prac.dir.startsWith("t:");
const tShow = () => prac.dir.slice(2, 4), tAns = () => prac.dir.slice(-1);
const newPerDay = () => +(store.get("cy-newday") || 10);
// settings, kept in this browser: two grading buttons, and the voice on the answer side
const opt = {
  two: () => store.get("cy-grade2") === "1",
  say: () => store.get("cy-autosay") !== "0"
};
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
  if (v === "saved") return document.documentElement.dataset.list || "My chengyu";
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
const norm = t => String(t || "").replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/[.:;]\s*$/, "").trim().toLowerCase();
const meanDiffers = e => e.m && norm(e.m) !== norm(e.en);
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
  stopTest();
  prac.card = e; prac.kind = kind; prac.shown = false; prac.suggest = null;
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
  $("studyDeck").textContent = `${deckTitle(prac.src)} · ${dirName(prac.dir)}`;
  $("studyCount").textContent = e ? sessCount(q) : "";
  if (!e && prac.src === "saved" && !q.total) {
    box.innerHTML = `<p class="fc-tag">${esc(deckTitle("saved"))} is empty</p><p>Tap <b>☆ Save</b> on any chengyu in Explore Chengyu, or on a word in a story, and it shows up here.</p>
      <div class="fc-acts"><a class="lk ac" href="${esc(SITE)}/chengyu/"${EXT}>Go to Explore Chengyu</a></div>`;
    return;
  }
  if (!e) {
    box.innerHTML = `<p class="fc-tag">Done for today</p>${wrapUp()}<p>${prac.src === "all" ? "No cards are due. Come back tomorrow, or learn a few more now." : "Every card in this deck is done until its next review day."}</p>${doneSum()}
      <div class="fc-acts">${prac.src === "all" ? `<button type="button" class="lk ac" data-p="extra">Learn 5 more</button>` : `<button type="button" class="lk ac" data-p="cram">Go through the whole deck again now</button>`}<a class="lk" href="#stats">See your stats</a><a class="lk" href="#cards">Back to decks</a></div>`;
    return;
  }
  const tag = {new: "New", review: "Review", again: "Try again", extra: "Extra practice"}[prac.kind] || "";
  const ask = prac.dir === "en" ? "Which chengyu says this?" : prac.dir === "py" ? "How do you say it?" : "What does it mean?";
  // front: only the prompt. Back: the characters turn into the word-by-word lines in the same place, then the English once.
  let html = `<p class="fc-tag">${tag}</p>`;
  if (!prac.shown && testing()) {   // the test starts when its card is on screen
    box.innerHTML = html + testFront(e);
    if ($("v-study").hidden) prac.pending = e; else { prac.pending = null; startTest(e); }
    return;
  }
  if (!prac.shown) {
    html += (prac.dir === "en" ? `<p class="fc-en">${esc(natural(e))}</p>` : zhBig(e)) +
      `<p class="fc-hint">${ask}</p>${HINT}<div class="fc-acts c"><button type="button" class="lk ac solid fc-show" data-p="show">Show answer</button></div><div class="fc-flash" aria-hidden="true"></div>`;
  } else {
    const nx = fsrsNext(srs.cards[keyOf(e)], today());
    const en = natural(e), m = e.m || "";
    // say the English once: the meaning when it only adds to the short English, otherwise both
    const more = meanDiffers(e) && !norm(m).startsWith(norm(en)) ? m : "";
    const lead = meanDiffers(e) && !more ? m : en;
    const two = opt.two(), sg = prac.suggest;
    let sug = sg ? sg.g : null;
    if (two && sug && sug !== "again") sug = "good";
    const pick = sug || "good";
    const G = {again: "Again", hard: "Hard", good: "Good", easy: "Easy"};
    const btn = (g, ivl) => `<button type="button" class="lk${g === pick ? " ac solid" : ""}" data-p="${g}">${G[g]}<small>${days(ivl)}</small></button>`;
    const enFirst = prac.dir === "en" || (testing() && tShow() === "en");
    html += (enFirst ? `<p class="fc-en q">${esc(en)}</p>` : "") + il(e) + (sg && sg.res ? sg.res : "") +
      `<div class="fc-ans">${enFirst ? "" : `<p class="fc-en">${esc(lead)}</p>`}${more ? `<p class="fc-mean">${esc(more)}</p>` : ""}${say(e)}</div>` +
      (testing() && tAns() === "p" ? "" : `<div class="fc-xpy"><button type="button" class="lnk" data-p="typepy">Type the pinyin</button></div>`) +
      `<p class="fc-sugl" id="fc-line"${sg ? "" : " hidden"}>${sg ? statusLine(sg.why, G[sug]) : ""}</p>` +
      `<div class="fc-grade${two ? " two" : ""}">${btn("again", 0)}${two ? "" : btn("hard", nx[2].ivl)}${btn("good", nx[3].ivl)}${two ? "" : btn("easy", nx[4].ivl)}</div>` +
      `<p class="fc-quiet">${window.CYX ? `<button type="button" class="lnk" data-write="${esc(e.zh)}" data-py="${esc(e.py)}">✎ Write it</button><button type="button" class="lnk save" data-save="${esc(e.zh)}" aria-pressed="${CYX.isSaved(e.zh)}">${CYX.isSaved(e.zh) ? "★ Saved" : "☆ Save"}</button>` : ""}<a class="lnk" href="${esc(pageUrl(e.zh))}"${e.url ? "" : EXT}>${e.url ? (e.rd === "Dictionary" ? "In the dictionary ›" : "In the story ›") : "Full entry ›"}</a><span>Tap a character for its parts</span></p>`;
  }
  box.innerHTML = html;
}
/* ---------------------------------------------------------- Test: show one thing, answer by writing or by pinyin */
const PLAY = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4zm12.5 3a4.5 4.5 0 0 0-2.5-4v8a4.5 4.5 0 0 0 2.5-4z"/></svg>`;
const hanOf = e => [...e.zh].filter(c => HAN.test(c));
const pysOf = e => { const L = e.il || {p: e.py.split(/\s+/)}; return hanOf(e).map((c, i) => (L.p[i] || "").replace(/[^\p{L}]/gu, "")); };
function testFront(e) {
  const sh = tShow(), an = tAns(), n = hanOf(e).length;
  const prompt = sh === "zh" ? zhBig(e) : sh === "en" ? `<p class="fc-en">${esc(natural(e))}</p>`
    : sh === "py" ? `<p class="fc-pyq">${esc(pysOf(e).join(" "))}</p>`
    : `<button type="button" class="fc-play" data-p="play" aria-label="Play the chengyu again">${PLAY}<span>Listen</span></button>`;
  const ask = an === "w" ? "Write it, one character at a time." : "Type each syllable, then tap its tone.";
  const area = an === "w"
    ? `<div class="fc-slots" aria-hidden="true">${Array.from({length: n}, (_, i) => `<span data-slot="${i}"></span>`).join("")}</div>
       <div class="wr-stage fc-stage"><svg class="wr-grid" viewBox="0 0 100 100" aria-hidden="true"><path d="M0 0L100 100M100 0L0 100M50 0V100M0 50H100"/></svg><div class="wr-hw" id="fc-hw"></div></div>`
    : pyEntry(n);
  return `${prompt}<p class="fc-hint">${ask}</p>
    ${HINT}
    ${area}<p class="wr-msg" id="fc-msg" aria-live="polite"></p>
    <div class="fc-acts c">${an === "p" ? `<button type="button" class="lk ac solid fc-show" data-p="check" hidden>Check</button>` : ""}</div>
    <p class="fc-quiet t"><button type="button" class="lnk" data-p="stuck">Show answer</button></p>
    <div class="fc-flash" aria-hidden="true"></div>`;
}
const HINT = `<p class="fc-hintrow"><button type="button" class="lk fc-hintb" data-p="hint"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5C6.5 5 2.7 9.4 1.5 12c1.2 2.6 5 7 10.5 7s9.3-4.4 10.5-7C21.3 9.4 17.5 5 12 5zm0 11.2a4.2 4.2 0 1 1 0-8.4 4.2 4.2 0 0 1 0 8.4zm0-6.4a2.2 2.2 0 1 0 0 4.4 2.2 2.2 0 0 0 0-4.4z"/></svg>Hint</button></p>`;
const pyEntry = n => `<div class="fc-syl" role="group" aria-label="Your pinyin">${Array.from({length: n}, (_, i) => `<button type="button" data-syl="${i}" aria-label="Syllable ${i + 1}"></button>`).join("")}</div>
  <div class="fc-type"><input id="fc-in" type="text" inputmode="latin" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="next" aria-label="Letters of this syllable" placeholder="letters">
  <div class="fc-tones" role="group" aria-label="Tone">${[1, 2, 3, 4, 5].map(t => `<button type="button" data-tone="${t}" aria-label="${["", "first", "second", "third", "fourth", "neutral"][t]} tone"></button>`).join("")}</div></div>`;
// on the answer side: try the pinyin as extra practice. It hides the card's pinyin until you check, and never touches the grade.
function typePinyin() {
  const e = prac.card, box = document.querySelector(".fc-xpy"); if (!e || !box) return;
  stopTest();
  const n = hanOf(e).length;
  document.querySelector(".fc-card .fc-il").classList.add("nopy");
  if (!document.querySelector(".fc-card .fc-flash")) document.querySelector(".fc-card").insertAdjacentHTML("beforeend", `<div class="fc-flash" aria-hidden="true"></div>`);
  box.innerHTML = `${HINT}${pyEntry(n)}<p class="wr-msg" id="fc-msg" aria-live="polite"></p><div class="fc-acts c"><button type="button" class="lk ac" data-p="check" hidden>Check</button></div>`;
  const t = test = {live: true, zh: e.zh, e, an: "p", extra: true, chars: hanOf(e), hints: 0, began: false, vals: [], i: 0};
  pyStart(t); $("fc-in").focus();
}
// the one line under the answer: the suggested grade and why, then any extra pinyin practice
const lc = x => /^[A-Z][a-z]/.test(x) ? x[0].toLowerCase() + x.slice(1) : x;
function statusLine(why, g, extra) {
  const parts = [];
  if (g) parts.push(`Marked <b>${g}</b>: ${esc(lc(why))}.`);
  if (extra) parts.push(`Pinyin: ${extra}, just practice.`);
  return parts.join(" ");
}
function extraDone(t) {
  const box = document.querySelector(".fc-xpy"); if (!box) return;
  const bad = t.res.filter(x => !x).length, n = t.res.length;
  box.innerHTML = `<p class="fc-res">${t.want.map((w, i) => resSpan(t, i)).join("")}</p>`;
  const line = $("fc-line"), sg = prac.suggest, two = opt.two();
  if (line) {
    let g = sg ? sg.g : null; if (two && g && g !== "again") g = "good";
    line.innerHTML = statusLine(sg ? sg.why : "", g ? {again: "Again", hard: "Hard", good: "Good", easy: "Easy"}[g] : "", bad ? `${n - bad} of ${n} right` : `all ${n} right`);
    line.hidden = false;
  }
  document.querySelector(".fc-card .fc-il").classList.remove("nopy");
  t.live = false; test = null;
}
// a hint flashes the chengyu for about a second, with its pinyin when you answer in pinyin. Use it as often as you like.
// pinyin: letters and tone apart, so a tone is picked on a button and never typed as a number
const TV = {a: "āáǎà", e: "ēéěè", i: "īíǐì", o: "ōóǒò", u: "ūúǔù", "ü": "ǖǘǚǜ"};
function parseSyl(x) {
  let b = "", t = 5;
  for (const ch of String(x).normalize("NFC").toLowerCase()) {
    let hit = false;
    for (const [v, m] of Object.entries(TV)) { const k = m.indexOf(ch); if (k >= 0) { b += v; t = k + 1; hit = true; break; } }
    if (!hit && /[a-zü]/.test(ch)) b += ch;
  }
  return {b, t};
}
function typed(x) {   // what was typed: v or u: for ü, after j q x y it is written u
  let b = String(x).toLowerCase().replace(/u:/g, "ü").replace(/v/g, "ü").replace(/[^a-zü]/g, "");
  if (/^[jqxy]/.test(b)) b = b.replace(/ü/g, "u");
  return b;
}
function markSyl(b, t) {
  if (!(t >= 1 && t <= 4)) return b;
  let i = b.indexOf("a"); if (i < 0) i = b.indexOf("e"); if (i < 0 && b.includes("ou")) i = b.indexOf("o");
  if (i < 0) for (let k = b.length - 1; k >= 0; k--) if ("iouü".includes(b[k])) { i = k; break; }
  return i < 0 ? b : b.slice(0, i) + TV[b[i]][t - 1] + b.slice(i + 1);
}
// Fair pinyin grading. The books give citation tones; speech changes some of them, and a few characters have two readings.
// So an answer is right when it matches the book, or the spoken form, or a second reading listed here. The card then shows the book's form under it.
//   不 bù is said bú before a fourth tone; 一 yī is said yí or yì; a third tone before another third tone is said as a second tone.
//   Two readings: the characters in the chengyu Joel flagged for a check, where both readings are heard.
const ALT = {"好": ["hǎo", "hào"], "斗": ["dòu", "dǒu"], "朝": ["zhāo", "cháo"], "强": ["qiǎng", "qiáng"], "危": ["wēi", "wéi"], "期": ["qī", "qí"]};
const ALT_IN = new Set(["洁身自好", "敏而好学", "斗鸡走狗", "朝思暮想", "强词夺理", "正襟危坐", "临危不惧", "居安思危", "不期而然"]);
function pyOk(t, i, v) {
  const w = t.want[i], ch = t.chars[i];
  if (!v) return false;
  if (v.b === w.b && v.t === w.t) return true;
  if (v.b === w.b) {
    if (ch === "不" && v.t === 2) return true;
    if (ch === "一" && [2, 4].includes(v.t)) return true;
    if (w.t === 3 && v.t === 2 && t.want[i + 1] && t.want[i + 1].t === 3) return true;
  }
  if (ALT[ch] && ALT_IN.has(t.zh)) return ALT[ch].map(parseSyl).some(a => a.b === v.b && a.t === v.t);
  return false;
}
// one syllable of the result: yours, and the book's under it when yours is a spoken form or a second reading
const resSpan = (t, i) => { const v = t.vals[i], w = t.want[i], mine = v ? markSyl(v.b, v.t) : "–", book = markSyl(w.b, w.t);
  return `<span class="${t.res[i] ? "ok" : "no"}">${esc(mine)}${t.res[i] && mine !== book ? `<small>${esc(book)}</small>` : ""}</span>`; };

let test = null;
function stopTest() { if (test) { test.live = false; if (test.w) try { test.w.cancelQuiz(); } catch {} clearTimeout(test.ft); test = null; } }
function startTest(e) {
  stopTest();
  const t = test = {live: true, zh: e.zh, e, an: tAns(), chars: hanOf(e), k: 0, slips: 0, stuck: false, hints: 0, began: false, w: null, vals: [], i: 0};
  if (tShow() === "au" && window.CYX) CYX.sayNow(CYX.slug(e.zh));
  if (t.an === "w") writeNext(t); else pyStart(t);
}
const tmsg = (t, h) => { const m = $("fc-msg"); if (m && t.live) m.innerHTML = h; };
function writeNext(t) {
  if (!t.live) return;
  if (t.k >= t.chars.length) return reveal(t);
  const i = t.k, slot = n => document.querySelector(`[data-slot="${n}"]`);
  document.querySelectorAll("[data-slot]").forEach(x => x.classList.toggle("on", +x.dataset.slot === i));
  const host = $("fc-hw"); host.innerHTML = ""; tmsg(t, `Character ${i + 1} of ${t.chars.length}`);
  const size = Math.round(host.getBoundingClientRect().width) || Math.min(300, innerWidth - 96);
  const done = () => { const x = slot(i); if (x) { x.className = "done"; x.textContent = t.chars[i]; } t.k += 1; };
  CYX.hw.load().then(() => CYX.hw.data(t.chars[i])).then(data => {
    if (!t.live || t.k !== i) return;
    const css = CYX.hw.css;
    t.w = HanziWriter.create(host, t.chars[i], {
      width: size, height: size, padding: Math.round(size * 0.1), showOutline: false, showCharacter: false,
      strokeColor: css("--ink") || "#141414", drawingColor: css("--teal") || "#1f6f6b", drawingWidth: 48, highlightColor: css("--ver") || "#b8441a",
      strokeHighlightSpeed: 1.6, charDataLoader: (c, ok) => ok(data)
    });
    t.w.quiz({
      leniency: 1.3, showHintAfterMisses: 3, markStrokeCorrectAfterMisses: 6, highlightOnComplete: true,
      onCorrectStroke: () => { t.began = true; },
      onMistake: s => { if (!t.live) return; t.began = true; t.slips += 1; if (s.mistakesOnStroke >= 3) { t.stuck = true; tmsg(t, "Follow the glowing stroke."); } else tmsg(t, "Not quite. Try that stroke again."); },
      onComplete: () => { if (!t.live) return; done(); if (t.k < t.chars.length) setTimeout(() => writeNext(t), 450); else setTimeout(() => reveal(t), 350); }
    });
  }).catch(() => { if (!t.live || t.k !== i) return; done(); writeNext(t); });   // no stroke data: skip that character
}
function pyStart(t) {
  t.want = pysOf(t.e).map(parseSyl);
  const inp = $("fc-in");
  inp.addEventListener("input", () => {
    const m = inp.value.match(/[1-5]/);
    if (m) { inp.value = inp.value.replace(/[0-9]/g, ""); pyPick(t, +m[0]); return; }
    pyDraw(t);
  });
  inp.addEventListener("keydown", ev => {
    if (ev.key !== "Enter") return; ev.preventDefault();
    const v = t.vals[t.i];
    if (v && typed(inp.value) === v.b) pyMove(t); else if (t.vals.every(Boolean) && t.vals.length === t.chars.length) pyCheck(t); else tmsg(t, "Tap a tone to finish this syllable.");
  });
  // the tone buttons keep the keyboard up
  document.querySelector(".fc-tones").addEventListener("pointerdown", ev => ev.preventDefault());
  pyDraw(t);
}
function pyMove(t) {
  const n = t.chars.length;
  let k = t.vals.findIndex((v, i) => i > t.i && !v); if (k < 0) k = [...Array(n).keys()].find(i => !t.vals[i]);
  t.i = k == null || k < 0 ? n : k;
  $("fc-in").value = t.i < n && t.vals[t.i] ? t.vals[t.i].b : "";
  pyDraw(t);
}
function pyPick(t, tone) {
  const inp = $("fc-in"), b = typed(inp.value);
  if (t.i >= t.chars.length) return;
  if (!b) { tmsg(t, "Type the letters first."); inp.focus(); return; }
  t.vals[t.i] = {b, t: tone}; t.began = true;
  pyMove(t); if (t.i < t.chars.length) inp.focus();
}
function pyDraw(t) {
  const n = t.chars.length, inp = $("fc-in"); if (!inp) return;
  document.querySelectorAll("[data-syl]").forEach(x => {
    const i = +x.dataset.syl, v = t.vals[i];
    x.textContent = v ? markSyl(v.b, v.t) : "";
    x.classList.toggle("on", i === t.i); x.classList.toggle("set", !!v);
  });
  const b = typed(inp.value) || "a";
  document.querySelectorAll("[data-tone]").forEach(x => { const tn = +x.dataset.tone; x.textContent = tn === 5 ? b : markSyl(b, tn); x.classList.toggle("empty", !typed(inp.value)); });
  const all = t.vals.filter(Boolean).length === n;
  const ck = document.querySelector('[data-p="check"]'); if (ck) ck.hidden = !all;
  document.querySelector(".fc-type").hidden = t.i >= n;
  tmsg(t, t.i < n ? `Syllable ${t.i + 1} of ${n}` : "All set. Tap Check, or tap a syllable to change it.");
}
function pyCheck(t) {
  if (t.vals.filter(Boolean).length < t.chars.length) { tmsg(t, "Fill in every syllable first."); return; }
  t.res = t.want.map((w, i) => pyOk(t, i, t.vals[i]));
  if (t.extra) extraDone(t); else reveal(t);
}
let flashT = 0;
function flash(t) {
  const f = document.querySelector(".fc-flash"), e = t ? t.e : prac.card; if (!f || !e) return;
  if (t) t.hints += 1; sess.hints += 1;
  // in a test: the characters, with pinyin when you answer in pinyin. In review: the answer to the side you see.
  const zh = `<b>${esc(hanOf(e).join(""))}</b>`, py = `<i>${esc(pysOf(e).join(" "))}</i>`;
  f.innerHTML = `<div lang="zh-Hans">${t ? zh + (t.an === "p" ? py : "") : prac.dir === "zh" ? `<p class="fc-en">${esc(natural(e))}</p>` : prac.dir === "py" ? py : zh + py}</div>`;
  f.classList.add("on"); clearTimeout(flashT); flashT = setTimeout(() => f.classList.remove("on"), 1100);
}
// the grade a test suggests. Writing: no slips Good, slips Hard, the glowing-stroke help Again. Pinyin: all right Good, one wrong Hard, more Again.
// A hint flash keeps it at Hard or below; stopping early is Again.
function suggestFrom(t, gaveUp) {
  if (gaveUp) return t.began || t.hints ? {g: "again", why: "You stopped before the end"} : null;
  let g, why, res = "";
  if (t.an === "w") {
    if (t.stuck) { g = "again"; why = "You needed the glowing stroke"; }
    else if (!t.slips) { g = "good"; why = "No slips"; }
    else { g = "hard"; why = `${t.slips} ${t.slips === 1 ? "slip" : "slips"}`; }
  } else {
    const n = t.res.length, bad = t.res.filter(x => !x).length;
    g = !bad ? "good" : bad === 1 ? "hard" : "again"; why = bad ? `${n - bad} of ${n} syllables right` : `All ${n} syllables right`;
    res = `<p class="fc-res" aria-label="Your pinyin">${t.want.map((w, i) => resSpan(t, i)).join("")}</p>`;
  }
  if (t.hints && g === "good") { g = "hard"; why += ", with a hint"; }
  return {g, why, res};
}
function reveal(t, gaveUp) {
  if (!t || !t.live || !prac.card || prac.card.zh !== t.zh) return;
  prac.suggest = suggestFrom(t, gaveUp);
  stopTest(); showAnswer();
}
function showAnswer() {
  prac.shown = true; renderCard(queue());
  if (opt.say() && window.CYX && prac.card) CYX.sayNow(CYX.slug(prac.card.zh));
}

/* ---------------------------------------------------------- a session: from Start until End */
const sess = {n: 0, ok: 0, hints: 0};
function resetSess() { sess.n = 0; sess.ok = 0; sess.hints = 0; }
function sessCount(q) {
  q = q || queue();
  const left = q.due.length + Math.min(q.room, q.fresh.length) + prac.again.length + prac.cram.length;
  return prac.card ? `${sess.n + 1} of ${sess.n + Math.max(1, left)}` : "";
}
function wrapUp() {
  const n = sess.n;
  return n ? `<p class="fc-wrap">${n} ${pl(n, "card", "cards")} · ${sess.ok} right${sess.hints ? ` · ${sess.hints} ${pl(sess.hints, "hint", "hints")}` : ""}</p>` : "";
}
function endSession() {
  stopTest(); prac.card = null; prac.pending = null; prac.shown = false;
  $("studyCount").textContent = "";
  $("card").dataset.zh = "";
  $("card").innerHTML = `<p class="fc-tag">Session ended</p>${wrapUp() || `<p class="fc-wrap">No cards answered this time.</p>`}<p class="note">Any card you didn’t grade waits for next time.</p>
    <div class="fc-acts c"><a class="lk ac solid" href="#cards">Back to flash cards</a></div><p class="fc-quiet"><a class="lnk" href="#stats">See your stats</a></p>`;
  resetSess();
}

function grade(how) {
  const e = prac.card, k = keyOf(e), t = today();
  const old = srs.cards[k], g = RATING[how] || 3, nx = fsrsNext(old, t)[g];
  const c = Object.assign({n: 0, miss: 0}, old || {});
  if (!old && prac.src === "all") { const l = srs.log[t] = srs.log[t] || {}; l[prac.dir] = (l[prac.dir] || 0) + 1; }   // only the all-chengyu deck uses up the daily new cards
  c.n += 1;
  const dl = srs.days[t] = srs.days[t] || {n: 0, ok: 0}; dl.n += 1; if (how !== "again") dl.ok += 1;
  sess.n += 1; if (how !== "again") sess.ok += 1;
  c.s = +nx.s.toFixed(4); c.d = +nx.d.toFixed(4); c.last = t; c.ivl = nx.ivl; c.due = t + nx.ivl;
  if (how === "again") { c.miss += 1; prac.again.push({zh: e.zh, wait: 3}); }
  srs.cards[k] = c; saveSrs(); nextCard();
}

/* ---------------------------------------------------------- the deck screen */
function renderSetup(q) {
  q = q || queue();
  document.querySelectorAll("[data-mode]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.mode === prac.mode)));
  document.querySelectorAll("[data-dir]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.dir === prac.rdir)));
  const ts = prac.tdir.slice(2, 4), ta = prac.tdir.slice(-1);
  document.querySelectorAll("[data-show]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.show === ts)));
  document.querySelectorAll("[data-ans]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.ans === ta)));
  $("revBox").hidden = prac.mode === "test"; $("testBox").hidden = prac.mode !== "test"; $("ansRow").hidden = prac.mode !== "test";
  const seg = prac.src.startsWith("th:") ? "th" : prac.src.startsWith("bk:") ? "bk" : prac.src;
  document.querySelectorAll("[data-seg]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.seg === seg)));
  $("deckRow").hidden = seg !== "th" && seg !== "bk";
  if (seg === "th") $("deckSel").innerHTML = D.themes.map(t => `<option value="th:${esc(t.t)}">${esc(t.t)} (${deckOf("th:" + t.t).length})</option>`).join("");
  if (seg === "bk") $("deckSel").innerHTML = D.books.map(b => `<option value="bk:${esc(b.id)}">${esc(bookName(b))} (${deckOf("bk:" + b.id).length})</option>`).join("");
  if (seg === "th" || seg === "bk") $("deckSel").value = prac.src;
  $("newRow").hidden = prac.src !== "all";
  $("newDay").value = String(newPerDay());
  const nNew = Math.min(q.room, q.fresh.length), nDue = q.due.length + prac.again.length;
  $("start").textContent = nDue || nNew ? "Start: " + [nDue && `${nDue} due`, nNew && `${nNew} new`].filter(Boolean).join(" · ") : "Start: nothing due today";
  $("deckSum").textContent = `${testing() ? TESTS[prac.dir] : DIRS[prac.dir]} · ${deckTitle(prac.src)} (${q.total})${prac.src === "all" ? ` · ${newPerDay()} new a day` : ""}`;
  document.querySelectorAll("[data-g2]").forEach(b => b.setAttribute("aria-pressed", String((b.dataset.g2 === "1") === opt.two())));
  $("optSay").checked = opt.say();
  const sm = summary(prac.dir), st = streakInfo();
  $("pSum").textContent = `${sm.learned} learned this way · ${st.cur ? `${st.cur}-day streak` : "no streak yet"}`;
  $("saveNote").textContent = canSave
    ? "Your progress is kept automatically in this browser on this device, with no account. Save it to a file now and then as a backup, or to move it to another device, and use Restore there."
    : "This browser is not letting the page save anything (for example in a private window), so progress will be lost when you close it.";
}
function setSrc(v) {
  prac.src = validSrc(v) || "all"; store.set("cy-psrc", prac.src); prac.again = []; prac.cram = [];
  nextCard();
}
function setDir(d) { prac.rdir = d; store.set("cy-pdir", d); setMode("review"); }
function setTest(sh, an) { if (!okPair(sh, an)) return; prac.tdir = `t:${sh}-${an}`; store.set("cy-tdir", prac.tdir); setMode("test"); }
function setMode(m) {
  prac.mode = m === "test" ? "test" : "review"; store.set("cy-mode", prac.mode);
  prac.dir = prac.mode === "test" ? prac.tdir : prac.rdir; prac.again = []; prac.card = null; nextCard();
}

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
    <h3>All your cards · ${esc(dirName(prac.dir))}</h3>
    <div class="stats four">
      ${tile(s.studied, pl(s.studied, "chengyu studied", "chengyu studied"))}
      ${tile(s.learned, "learned")}
      ${tile(`${pct(s.correct, s.answers)}%`, `answers right: ${s.correct} right, ${s.missed} Again`, pct(s.correct, s.answers))}
      ${tile(s.answers, pl(s.answers, "card answered in all", "cards answered in all"))}
    </div>
    <h3>Right answers, by way of study</h3>
    <div class="stats three">${Object.entries(Object.assign({}, DIRS, TESTS)).filter(([d]) => DIRS[d] || summary(d).answers).map(([d]) => [d, dirName(d)]).map(([d, name]) => { const x = summary(d);
      return x.answers ? tile(`${pct(x.correct, x.answers)}%`, `${esc(name)}: ${x.correct} of ${x.answers} right`, pct(x.correct, x.answers)) : tile("–", `${esc(name)}: no answers yet`); }).join("")}</div>
    <h3>Your study days</h3>
    <div class="stats four">
      ${tile(`${st.cur} ${pl(st.cur, "day", "days")}`, st.cur ? (st.today ? "streak, including today" : "streak: study today to keep it") : "streak: study today to start one")}
      ${tile(`${st.best} ${pl(st.best, "day", "days")}`, "longest streak")}
      ${tile(st.total, pl(st.total, "day studied", "days studied"))}
      ${tile(td.n, td.n ? `${pl(td.n, "card", "cards")} today, ${pct(td.ok, td.n)}% right` : "cards answered today")}
    </div>
    <h3>Hardest cards · ${esc(dirName(prac.dir))}</h3>
    ${s.hard.length ? `<ul class="hardl">${s.hard.map(h => { const e = BY.get(h.zh);
      return `<li><a href="${esc(pageUrl(h.zh))}"${EXT} lang="zh-Hans">${esc(h.zh)}</a><span>${e ? esc(e.py) + " · " + esc(natural(e)) : ""}</span><span class="n">missed ${h.miss} of ${h.n}</span></li>`; }).join("")}</ul>`
      : `<p class="note">No missed cards yet. The chengyu you miss most often show up here.</p>`}
    <p class="note">A chengyu counts as <b>learned</b> once its next review is a week or more away. Tapping Again shortens its next gap. Each direction keeps its own cards, so a chengyu you know by sight may still be new as Meaning → characters. Everything here is kept in this browser and goes into your progress file.</p>`;
}

/* ---------------------------------------------------------- progress file */
function saveFile() {
  const setup = {}; SETUP_KEYS.forEach(k => { const v = store.get(k); if (v != null) setup[k] = v; });
  const blob = new Blob([JSON.stringify({app: "effrtlss Explore Chengyu", v: 2, saved: window.CYX ? CYX.saved() : [], setup, srs}, null, 1)], {type: "application/json"});
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `chengyu-progress-${new Date().toLocaleDateString("en-CA")}.json`;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
const SETUP_KEYS = ["cy-mode", "cy-pdir", "cy-tdir", "cy-psrc", "cy-newday", "cy-grade2", "cy-autosay", "cy-last-th", "cy-last-bk"];
// Restore adds a file to what this device has: for each card the newer answer wins, days and lists are joined, nothing is thrown away
function loadFile(f) {
  f.text().then(t => {
    const o = JSON.parse(t); if (!o || !o.srs || typeof o.srs.cards !== "object") throw new Error("not a progress file");
    let added = 0;
    for (const [k, c] of Object.entries(o.srs.cards || {})) {
      if (!c || typeof c !== "object" || !isFinite(c.due) || !isFinite(c.last)) continue;
      const m = srs.cards[k];
      if (!m || c.last > m.last || (c.last === m.last && (c.n || 0) > (m.n || 0))) { srs.cards[k] = c; added += 1; }
    }
    for (const [d, l] of Object.entries(o.srs.log || {})) { const m = srs.log[d] = srs.log[d] || {}; for (const [x, n] of Object.entries(l || {})) m[x] = Math.max(m[x] || 0, +n || 0); }
    for (const [d, v] of Object.entries(o.srs.days || {})) { const m = srs.days[d]; if (v && (!m || (v.n || 0) > (m.n || 0))) srs.days[d] = {n: +v.n || 0, ok: +v.ok || 0}; }
    saveSrs();
    if (o.setup && typeof o.setup === "object") for (const k of SETUP_KEYS) if (typeof o.setup[k] === "string" && store.get(k) == null) store.set(k, o.setup[k]);
    const have = window.CYX ? CYX.saved() : [];
    const more = Array.isArray(o.saved) ? o.saved.filter(x => typeof x === "string" && !have.includes(x)) : [];
    if (more.length) { try { localStorage.setItem("cy-saved", JSON.stringify(have.concat(more))); } catch {} }
    try { sessionStorage.setItem("cy-restored", `Restored: ${added} ${pl(added, "card", "cards")} updated, ${more.length} saved ${pl(more.length, "chengyu", "chengyu")} added`); } catch {}
    location.reload();
  }).catch(() => window.CYX && CYX.toast("That file is not a chengyu progress file"));
}
try { const r = sessionStorage.getItem("cy-restored"); if (r) { sessionStorage.removeItem("cy-restored"); setTimeout(() => window.CYX && CYX.toast(r, 4000), 300); } } catch {}

/* ---------------------------------------------------------- views and events */
function view() {
  const h = location.hash.slice(1);
  if (h === "saved") { setSrc("saved"); history.replaceState(null, "", "#cards"); }
  const v = h === "study" || h === "stats" ? h : "cards";
  ["cards", "study", "stats"].forEach(x => { $("v-" + x).hidden = x !== v; });
  if (v === "stats") renderStats();
  if (v === "study" && !prac.card) nextCard();
  else if (v === "study" && prac.pending && !prac.shown) { const e = prac.pending; prac.pending = null; startTest(e); }
  scrollTo(0, 0);
}
document.addEventListener("click", ev => {
  const t = ev.target;
  const b = t.closest("[data-p]");
  if (b && $("card").contains(b)) {
    const p = b.dataset.p;
    if (p === "show") showAnswer();
    else if (p === "stuck") { if (test) reveal(test, true); else showAnswer(); }
    else if (p === "hint") flash(test);   // as often as you like
    else if (p === "typepy") typePinyin();
    else if (p === "check") { if (test) pyCheck(test); }
    else if (p === "play") { if (window.CYX && prac.card) CYX.sayNow(CYX.slug(prac.card.zh)); }
    else if (p === "cram") { prac.cram = deck().map(x => x.zh).sort(() => Math.random() - 0.5); nextCard(); }
    else if (p === "extra") { const l = srs.log[today()] = srs.log[today()] || {}; l[prac.dir] = Math.max(0, (l[prac.dir] || 0) - 5); saveSrs(); nextCard(); }
    else grade(p);
    return;
  }
  const sy = t.closest("[data-syl]"); if (sy && test) { test.i = +sy.dataset.syl; $("fc-in").value = test.vals[test.i] ? test.vals[test.i].b : ""; pyDraw(test); $("fc-in").focus(); return; }
  const tn = t.closest("[data-tone]"); if (tn && test) { pyPick(test, +tn.dataset.tone); return; }
  const d = t.closest("[data-dir]"); if (d) { setDir(d.dataset.dir); return; }
  const md = t.closest("[data-mode]"); if (md) { setMode(md.dataset.mode); return; }
  // a test pairs what is shown with how you answer; a pick that cannot pair moves the other one
  const ts = prac.tdir.slice(2, 4), ta = prac.tdir.slice(-1);
  const sh = t.closest("[data-show]"); if (sh) { const s2 = sh.dataset.show; setTest(s2, okPair(s2, ta) ? ta : (ta === "w" ? "p" : "w")); return; }
  const an = t.closest("[data-ans]"); if (an) { const a2 = an.dataset.ans; setTest(okPair(ts, a2) ? ts : "en", a2); return; }
  const s = t.closest("[data-seg]");
  if (s) {
    const seg = s.dataset.seg;
    if (seg === "th") setSrc(prac.src.startsWith("th:") ? prac.src : store.get("cy-last-th") || "th:" + D.themes[0].t);
    else if (seg === "bk") setSrc(prac.src.startsWith("bk:") ? prac.src : store.get("cy-last-bk") || "bk:" + D.books[0].id);
    else setSrc(seg);
    return;
  }
  if (t.closest("[data-end]")) { endSession(); return; }
  if (t.closest("#start")) { resetSess(); stopTest(); prac.card = null; prac.pending = null; prac.shown = false; prac.dir = prac.mode === "test" ? prac.tdir : prac.rdir; return; }   // Start: a fresh card, as set on this page
  if (t.closest("#saveFile")) { saveFile(); return; }
  const c = t.closest("#chg"); if (c) { const box = $("setupBox"); box.hidden = !box.hidden; c.setAttribute("aria-expanded", String(!box.hidden)); c.textContent = box.hidden ? "Change setup" : "Hide setup"; return; }
  const g2 = t.closest("[data-g2]"); if (g2) { store.set("cy-grade2", g2.dataset.g2); renderSetup(); if (prac.shown) renderCard(queue()); return; }
});
$("deckSel").addEventListener("change", ev => { const v = ev.target.value; store.set(v.startsWith("th:") ? "cy-last-th" : "cy-last-bk", v); setSrc(v); });
$("newDay").addEventListener("change", ev => { store.set("cy-newday", ev.target.value); nextCard(); });
$("optSay").addEventListener("change", ev => store.set("cy-autosay", ev.target.checked ? "1" : "0"));
$("loadFile").addEventListener("change", ev => { const f = ev.target.files[0]; if (f) loadFile(f); ev.target.value = ""; });
document.addEventListener("keydown", ev => {
  if ($("v-study").hidden || !prac.card || /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName) || document.querySelector(".wr")) return;
  if (ev.key === " " && !prac.shown) { ev.preventDefault(); if (test) reveal(test, true); else showAnswer(); }
  else if (prac.shown && opt.two() && ["1", "2"].includes(ev.key)) grade(ev.key === "1" ? "again" : "good");
  else if (prac.shown && !opt.two() && ["1", "2", "3", "4"].includes(ev.key)) grade(["again", "hard", "good", "easy"][+ev.key - 1]);
});
addEventListener("hashchange", view);
addEventListener("cy-saved", () => { if (prac.src === "saved" && !prac.shown) nextCard(); else renderSetup(); });

// saved words from the readers (data-words: their words.json) join the saved deck; the other decks stay chengyu only
const WORDS = document.documentElement.dataset.words;
// words saved from the readers' dictionary (data-dict: its dict.json) join it too, as cards made from the entry
const DICT = document.documentElement.dataset.dict, READER = document.documentElement.dataset.reader || "../index.html";
function fromDict() {
  let sv = []; try { sv = JSON.parse(localStorage.getItem("cy-saved") || "[]"); } catch {}
  const need = sv.filter(z => !BY.has(z));
  if (!DICT || !need.length) return null;
  return fetch(DICT).then(r => r.json()).then(dj => {
    const want = new Set(need), lvName = n => n === 0 ? "Starter" : n === 7 ? "HSK 7–9" : n > 0 ? "HSK " + n : "";
    for (const [zh, , py, lv, en] of dj.w) if (want.has(zh)) {
      const cs = [...zh], ps = py.split(/\s+/);
      BY.set(zh, {zh, py, il: {c: cs, p: cs.map((c, i) => ps[i] || ""), g: cs.map(() => "")}, en: en.join("; "), m: "", th: [], src: [],
        url: READER + "#dict/" + encodeURIComponent(zh), rd: "Dictionary", ...(lvName(lv) ? {lv: lvName(lv)} : {})});
    }
  }).catch(() => {});
}
Promise.all([fetch(BASE + "chengyu.json?v=" + (document.documentElement.dataset.v || "1")).then(r => r.json()),
  WORDS ? fetch(WORDS).then(r => r.json()).catch(() => []) : []]).then(([d, w]) => {
  D = d; E = d.entries; BY = new Map(E.map(e => [e.zh, e]));
  for (const x of w) if (x && x.zh && !BY.has(x.zh)) BY.set(x.zh, x);
  return fromDict();
}).then(() => {
  prac.src = validSrc(prac.src) || "all";
  $("loading").hidden = true; $("setup").hidden = false;
  if (store.get("cy-mode") == null && store.get("cy-pdir") == null && store.get("cy-psrc") == null) $("chg").click();   // first visit: show the choices once
  nextCard(); view();
}).catch(err => { $("loading").textContent = "The chengyu could not load. Please try again in a moment."; console.error(err); });
})();
