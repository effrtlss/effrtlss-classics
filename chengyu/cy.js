/* effrtlss.one/chengyu/ : chengyu lookup and chengyu of the week.
   Data: chengyu.json, written by build.py from the chengyu master, the finished epubs
   (interlinear lines, natural translations, the "Find a Chengyu by Meaning" themes) and related.py.
   The week's chengyu is worked out here from the date (America/Chicago, weeks start Monday),
   so nothing needs updating by hand. Checking a date: add ?date=2027-02-08 to the address. */
(() => {
"use strict";
const SITE = document.documentElement.dataset.site || "";   // "" on effrtlss.one; full origin in previews
const EXT = SITE ? ' target="_blank" rel="noopener"' : "";
const TZ = "America/Chicago";
const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]));
const HAN = /[\u3400-\u9fff\uf900-\ufaff]/;
const plain = s => String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ü/g, "u").replace(/[^a-z]/g, "");

/* ---------------------------------------------------------- the calendar */
// Lunar New Year and Mid-Autumn dates, 2026-2050 (checked against a lunar calendar library).
const CNY = {2026:"02-17",2027:"02-06",2028:"01-26",2029:"02-13",2030:"02-03",2031:"01-23",2032:"02-11",2033:"01-31",2034:"02-19",2035:"02-08",2036:"01-28",2037:"02-15",2038:"02-04",2039:"01-24",2040:"02-12",2041:"02-01",2042:"01-22",2043:"02-10",2044:"01-30",2045:"02-17",2046:"02-06",2047:"01-26",2048:"02-14",2049:"02-02",2050:"01-23"};
const MAF = {2026:"09-25",2027:"09-15",2028:"10-03",2029:"09-22",2030:"09-12",2031:"10-01",2032:"09-19",2033:"09-08",2034:"09-27",2035:"09-16",2036:"10-04",2037:"09-24",2038:"09-13",2039:"10-02",2040:"09-20",2041:"09-10",2042:"09-28",2043:"09-17",2044:"10-05",2045:"09-25",2046:"09-15",2047:"10-04",2048:"09-22",2049:"09-11",2050:"09-30"};
const LABEL = {
  newyear: "For the new year", springfest: "For Spring Festival", spring: "For spring",
  qingming: "For Qingming, the day for remembering", exams: "For exam and graduation season",
  summer: "For summer", school: "For back to school and Teachers’ Day", midautumn: "For the Mid-Autumn Festival",
  autumn: "For autumn", thanksgiving: "For Thanksgiving", winter: "For winter"
};
const DAY = 864e5;
const dn = (y, m, d) => Math.round(Date.UTC(y, m - 1, d) / DAY);
const md = (y, s) => { const [m, d] = s.split("-").map(Number); return dn(y, m, d); };
const ymd = n => { const t = new Date(n * DAY); return [t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate()]; };
const EPOCH = dn(2026, 12, 28); // a Monday: week 0

function todayN() {
  const q = new URLSearchParams(location.search).get("date");
  if (q && /^\d{4}-\d\d-\d\d$/.test(q)) { const [y, m, d] = q.split("-").map(Number); return dn(y, m, d); }
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", {timeZone: TZ, year: "numeric", month: "numeric", day: "numeric"}).formatToParts(new Date()).map(x => [x.type, x.value]));
  return dn(+p.year, +p.month, +p.day);
}

// festival and season windows for the year that holds date n: [theme, first day, last day]
function windows(y) {
  const w = [];
  if (CNY[y]) w.push(["springfest", md(y, CNY[y]) - 7, md(y, CNY[y]) + 15]);
  if (MAF[y]) w.push(["midautumn", md(y, MAF[y]) - 6, md(y, MAF[y]) + 2]);
  w.push(["qingming", dn(y, 3, 31), dn(y, 4, 7)]);
  const nov1 = dn(y, 11, 1), tg = nov1 + ((4 - new Date(nov1 * DAY).getUTCDay() + 7) % 7) + 21; // 4th Thursday
  w.push(["thanksgiving", tg - 3, tg + 3]);
  w.push(["newyear", dn(y - 1, 12, 26), dn(y, 1, 8)], ["newyear", dn(y, 12, 26), dn(y + 1, 1, 8)]);
  w.push(["school", dn(y, 8, 28), dn(y, 9, 14)], ["exams", dn(y, 5, 25), dn(y, 6, 30)]);
  return w;
}
function seasonsOf(y) {
  // [theme, first day, last day, day the rotation counts from]; January's winter carries on from November's
  return [["winter", dn(y, 1, 9), dn(y, 2, 3), dn(y - 1, 11, 7)], ["spring", dn(y, 2, 4), dn(y, 5, 24)], ["summer", dn(y, 7, 1), dn(y, 8, 27)],
          ["autumn", dn(y, 9, 15), dn(y, 11, 6)], ["winter", dn(y, 11, 7), dn(y, 12, 25)]];
}
const fnv = s => { let h = 2166136261; for (const c of s) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619) >>> 0; } return h; };
const mod = (a, b) => ((a % b) + b) % b;

function weekPick(n) {
  const dow = (new Date(n * DAY).getUTCDay() + 6) % 7, mon = n - dow, thu = mon + 3;
  const wk = Math.round((mon - EPOCH) / 7), [y] = ymd(thu);
  const pickFrom = (theme, start, every = 1) => {
    const list = (DATA.seasons[theme] || []).filter(z => BY.has(z));
    if (!list.length) return null;
    const k = Math.floor((thu - start) / 7 / every), yr = ymd(start)[0] - 2026;
    return {zh: list[mod(k + yr * 3, list.length)], theme};
  };
  let p = null;
  for (const [t, a, b] of windows(y)) if (thu >= a && thu <= b && (p = pickFrom(t, a))) break;
  // the broad seasons lean on every other week, so the rest of the collection still comes round
  if (!p && wk % 2 === 0) for (const [t, a, b, from] of seasonsOf(y)) if (thu >= a && thu <= b && (p = pickFrom(t, from || a, 2))) break;
  if (!p) p = {zh: ORDER[mod(wk, ORDER.length)], theme: ""};
  return {...p, mon, sun: mon + 6};
}

/* ---------------------------------------------------------- words (same rules as wordsearch.py) */
const STOP = new Set(`a an the and or but if of to in on at by for with from as into onto than then so such that this these those there here
is are was were be been being am do does did done have has had having it its it's i me my we us our you your he him his she her they them their
what which who whom whose when where why how all any some no not nor only own same too very can will just should would could may might must
one's oneself someone something about over under again more most other also up down out off like get got make makes made way thing things
s t don't isn't`.split(/\s+/));
function stem(w) {
  w = w.toLowerCase().replace(/’/g, "'");
  if (w.endsWith("'s")) w = w.slice(0, -2);
  if (w.length > 4 && w.endsWith("ies")) return w.slice(0, -3) + "y";
  let cut = false;
  for (const suf of ["ing", "ed", "es", "s", "ly"]) {
    if (w.endsWith(suf) && w.length - suf.length >= 3 && !w.endsWith("ss")) { w = w.slice(0, -suf.length); cut = true; break; }
  }
  if (cut && w.length > 3 && w.at(-1) === w.at(-2) && !"lsfz".includes(w.at(-1))) w = w.slice(0, -1);
  if (w.length > 3 && w.endsWith("e")) w = w.slice(0, -1);
  return w;
}
const words = t => (String(t).toLowerCase().replace(/’/g, "'").match(/[a-z][a-z']*/g) || []).filter(w => !STOP.has(w) && w.length > 1);

/* ---------------------------------------------------------- data */
let DATA, BY, ORDER, BOOK = {}, BOOKPOS = {}, DF = new Map();
const PER = 10;
const st = {theme: "", book: "all", page: 0, open: new Set()};

const ref = s => `${s.bk} ${s.s}`;
const bookTitle = id => { const b = BOOK[id]; return b ? `${b.t}${b.v ? ", " + b.v : ""}` : id; };
function buy(id) {
  const L = window.LINKS || {}, A = window.AUTHOR_PAGE || "https://www.amazon.com/author/effrtlss";
  let x = L[id], note = "";
  if ((!x || x.status !== "live") && id === "ddj-2" && L["ddj-1"] && L["ddj-1"].status === "live") { x = L["ddj-1"]; note = " (1st edition)"; }
  if (x && x.status === "live") return {live: true, href: x.url || A, text: "Buy on Amazon" + note};
  return {live: false, text: x && x.status === "review" ? "In review at Amazon" : "Coming soon to Amazon"};
}
function readLink(s) {
  const rr = SITE + "/reading-room/";
  if (s.rk === "passage") return {href: `${rr}#/r/${s.b}/${s.rp}`, text: "Read this passage free"};
  if (s.rk === "chapter") return {href: `${rr}#/r/${s.b}/${s.rp}`, text: `Read chapter ${s.ch} free`};
  if (s.rk === "book") return {href: `${rr}#/b/${s.b}`, text: "See the book"};
  return null;
}
const TONE = {"praise": "praise (褒义)", "criticism": "criticism (贬义)", "neutral": "neutral (中性)", "praise/criticism": "praise or criticism (褒贬皆可)"};

// the interlinear block: character over pinyin over word gloss, one column each
function il(e, big) {
  const L = e.il || {c: [...e.zh], p: e.py.split(/\s+/), g: []};
  let k = 0;
  const cols = [...e.zh].map(ch => {
    if (!HAN.test(ch)) return `<span class="ic p" aria-hidden="true"><b>${esc(ch)}</b></span><span class="lb" aria-hidden="true"></span>`;
    const i = k++, p = L.p[i] || "", g = L.g[i] || "";
    return `<button type="button" class="ic" data-char="${esc(ch)}" data-part="${esc(ch)}" aria-label="${esc(ch)} ${esc(p)}, ${esc(g)}: see how it is built"><b>${esc(ch)}</b><i>${esc(p.replace(/[,，]$/, ""))}</i><em>${esc(g.replace(/[,，]$/, ""))}</em></button>`;
  }).join("");
  return `<div class="il${big ? " big" : ""}${k > 4 ? " long" : ""}" lang="zh-Hans">${cols}</div>`;
}
const natural = e => e.en || "";
const pageUrl = (z, full) => (full ? "https://effrtlss.one" : SITE) + "/chengyu/" + encodeURIComponent([...z].filter(c => HAN.test(c)).join("")) + "/";
const meanDiffers = e => e.m && e.m.replace(/[.:;]\s*$/, "") !== natural(e).replace(/[.:;]\s*$/, "");

/* ---------------------------------------------------------- week card */
function fmt(n) { return new Date(n * DAY).toLocaleDateString("en-US", {timeZone: "UTC", month: "short", day: "numeric"}); }
function showWeek() {
  const p = weekPick(todayN()), e = BY.get(p.zh);
  if (!e) return;
  const s = e.src[0];
  $("#wk-il").outerHTML = il(e, true).replace("<div ", '<div id="wk-il" ');
  $("#wk-when").textContent = `${fmt(p.mon)} – ${fmt(p.sun)}${p.theme ? " · " + (LABEL[p.theme] || "") : ""}`;
  $("#wk-en").textContent = natural(e);
  $("#wk-mean").textContent = meanDiffers(e) ? e.m : "";
  const x = e.ex[0];
  $("#wk-ex").innerHTML = x ? `<p class="ezh" lang="zh-Hans">${esc(x.zh)}</p><p class="epy">${esc(x.py)}</p><p class="een">${esc(x.en)}</p>` : "";
  $("#wk-ex").hidden = !x;
  $("#wk-story").textContent = s.y || "";
  $("#wk-src").innerHTML = `From <b>${esc(ref(s))}${s.st ? " · " + esc(s.st) : ""}</b> in <i>${esc(bookTitle(s.b))}</i>`;
  const r = readLink(s);
  $("#wk-tools").innerHTML = window.CYX ? CYX.tools(e.zh, e.py) : "";
  $("#wk-acts").innerHTML = `<a class="lk ac" href="${esc(pageUrl(e.zh))}"${EXT}>Full entry</a>` +
    (s.y && s.y.length > 220 ? `<button type="button" class="lk" data-more="wk-story">Whole story</button>` : "") +
    (r ? `<a class="lk" href="${esc(r.href)}"${EXT}>${esc(r.text)}</a>` : "");
}

/* ---------------------------------------------------------- rows and the full entry */
function row(e, hl, id) {
  const open = st.open.has(id + e.zh);
  const z = hl ? esc(e.zh).replace(new RegExp(`[${hl.replace(/[\]\\^-]/g, "")}]`, "g"), m => `<mark>${m}</mark>`) : esc(e.zh);
  return `<li><button type="button" class="row" data-row="${esc(id + e.zh)}" data-zh="${esc(e.zh)}" aria-expanded="${open}"><span class="z" lang="zh-Hans">${z}</span><span class="t"><b>${esc(e.py)}${window.CYX && CYX.isSaved(e.zh) ? '<span class="star" aria-label="saved">★</span>' : ""}</b><span>${esc(natural(e) || e.m)}</span></span><svg class="ch" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>${open ? card(e) : ""}</li>`;
}
function card(e) {
  const srcs = e.src.map(s => {
    const r = readLink(s), b = buy(s.b);
    return `<div class="src"><p class="h">${esc(ref(s))}${s.st ? " · " + esc(s.st) : ""}</p>
      <p class="bk">In <i>${esc(bookTitle(s.b))}</i>${s.o ? " · " + esc(s.o) : ""}</p>
      ${s.m ? `<p class="mx">${esc(s.m)}</p>` : ""}${s.y ? `<p>${esc(s.y)}</p>` : ""}${s.al ? `<p class="bk">Also in ${esc(s.al)}</p>` : ""}
      <p class="acts">${r ? `<a class="lk" href="${esc(r.href)}"${EXT}>${esc(r.text)}</a>` : ""}${b.live ? `<a class="lk" href="${esc(b.href)}" target="_blank" rel="noopener">${esc(b.text)}</a>` : `<span class="soon">${esc(b.text)}</span>`}</p></div>`;
  }).join("");
  const cs = new Set([...e.zh].filter(c => HAN.test(c)));
  const rel = DATA.entries.map(x => ({x, n: x === e ? 0 : new Set([...x.zh].filter(c => cs.has(c))).size})).filter(r => r.n)
    .sort((p, q) => q.n - p.n).slice(0, 8).map(r => r.x);
  return `<div class="card">${il(e)}
    ${window.CYX ? `<div class="tools">${CYX.tools(e.zh, e.py)}</div>` : ""}
    <p class="en">${esc(natural(e))}</p>
    ${meanDiffers(e) ? `<p class="mean">${esc(e.m)}</p>` : ""}
    ${e.tone ? `<p class="tone"><b>Tone</b> ${esc(TONE[e.tone.toLowerCase()] || e.tone)}</p>` : ""}
    ${e.ex.map(x => `<div class="ex"><p class="ezh" lang="zh-Hans">${esc(x.zh)}</p><p class="epy">${esc(x.py)}</p><p class="een">${esc(x.en)}</p></div>`).join("")}
    <h4>${e.src.length > 1 ? "Where it appears" : "Where it comes from"}</h4>${srcs}
    ${e.th.length ? `<h4>Themes</h4><div class="tags">${e.th.map(t => `<button type="button" data-theme="${esc(t)}">${esc(t)}</button>`).join("")}</div>` : ""}
    ${rel.length ? `<h4>Shares a character</h4><div class="rel">${rel.map(x => `<button type="button" data-show="${esc(x.zh)}"><span class="rz" lang="zh-Hans">${[...x.zh].map(c => cs.has(c) ? `<b>${esc(c)}</b>` : esc(c)).join("")}</span><span class="rp">${esc(x.py)}</span><span class="re">${esc(natural(x) || x.m)}</span></button>`).join("")}</div>` : ""}
    <p class="acts"><a class="lk ac" href="${esc(pageUrl(e.zh))}"${EXT}>Open its page</a><button type="button" class="lk" data-copy="${esc(e.zh)}">Copy link</button></p></div>`;
}

/* ---------------------------------------------------------- find (like Explore Mohican's Phrases page) */
const TRIES = ["never give up", "a true friend", "don't show off", "be careful", "good luck", "practice makes perfect", "too late", "stay calm", "心", "shui"];
let lastQ = "", groups = [];
function sylScore(e, pq) {
  const sy = e.sy || (e.sy = e.py.split(/\s+/).map(plain).filter(Boolean));
  let best = 0;
  for (let i = 0; i < sy.length; i++) {
    let j = i, acc = "";
    while (j < sy.length && acc.length < pq.length) acc += sy[j++];
    if (acc.length < pq.length || !acc.startsWith(pq)) continue;
    best = Math.max(best, acc === pq ? (i ? 6.5 : 7) : (i ? 5 : 6));
  }
  return best;
}
const initials = e => e.py.split(/\s+/).map(s => plain(s)[0] || "").join("");
function index(e) {
  if (e.ix) return e.ix;
  const top = new Set(words([e.en, e.m, (e.il && e.il.g || []).join(" ")].join(" ")).map(stem));
  const all = new Set([...top, ...words([e.ex.map(x => x.en).join(" "), e.src.map(s => (s.st || "") + " " + (s.m || "")).join(" ")].join(" ")).map(stem)]);
  return (e.ix = {top, all});
}
function find(q) {
  const out = [];
  q = q.trim();
  if (!q) return out;
  const han = [...q].filter(c => HAN.test(c));
  if (han.length) {
    const hq = han.join("");
    const r = DATA.entries.map(e => ({e, sc: e.zh === hq ? 9 : e.zh.includes(hq) ? (e.zh.startsWith(hq) ? 7 : 6) : han.every(c => e.zh.includes(c)) ? 4 : 0}))
      .filter(x => x.sc).sort((a, b) => b.sc - a.sc || a.e.py.localeCompare(b.e.py)).map(x => x.e);
    out.push({k: "g0", t: han.length === 1 ? `Chengyu with ${hq}` : `Chengyu with ${han.join(" and ")}`, rows: r, hl: hq});
    return out;
  }
  // pinyin
  const pq = plain(q);
  if (pq.length >= 2) {
    const r = DATA.entries.map(e => ({e, sc: plain(e.py) === pq ? 9 : (pq.length >= 3 && initials(e) === pq) ? 8 : sylScore(e, pq)}))
      .filter(x => x.sc >= 6 || (x.sc >= 5 && pq.length >= 3)).sort((a, b) => b.sc - a.sc || a.e.py.localeCompare(b.e.py)).map(x => x.e);
    if (r.length) out.push({k: "g0", t: "By pinyin", rows: r});
  }
  // English: every word, the same idea (hand-made phrase list), some of the words, related words
  const qs = [...new Set(words(q).map(stem))];
  const ql = " " + q.toLowerCase().replace(/’/g, "'").replace(/[^a-z' ]+/g, " ").replace(/\s+/g, " ") + " ";
  const sayings = Object.keys(DATA.say || {}).filter(ph => ql.includes(" " + ph + " "));
  const idea = [...new Set(sayings.flatMap(ph => DATA.say[ph]))];
  if (!qs.length && !idea.length) return out;
  const seen = new Set(out.flatMap(g => g.rows));
  const every = [], same = [], some = [];
  const rare = s => (DF.get(s) || 0) < DATA.entries.length * 0.05;
  for (const e of DATA.entries) {
    if (seen.has(e)) continue;
    const {top, all} = index(e);
    const hits = qs.filter(s => all.has(s)), hitTop = qs.filter(s => top.has(s)).length;
    const ih = idea.filter(s => top.has(s)).length;
    if (qs.length && hits.length === qs.length) every.push({e, sc: hitTop * 2 + hits.length + ih});
    else if (ih) same.push({e, sc: ih * 2 + hits.length});
    else if (hits.length && qs.length > 1 && (hits.length > 1 || rare(hits[0]))) some.push({e, sc: hits.length * 3 + hitTop});
  }
  const srt = a => a.sort((x, y) => y.sc - x.sc || x.e.py.localeCompare(y.e.py)).map(x => x.e);
  const gEvery = every.length && {k: "g1", t: qs.length > 1 ? "Every word" : "Says it", n: "Chengyu whose meaning has every word you typed.", rows: srt(every)};
  const gSame = same.length && {k: "g1", t: "Same idea", n: `Chengyu that say “${sayings.join("”, “")}” in other words, from a phrase list made for this search.`, rows: srt(same)};
  // a phrase from the list covers the whole idea, so it leads; otherwise exact words lead
  for (const g of sayings.length ? [gSame, gEvery] : [gEvery, gSame]) if (g) out.push(g);
  if (some.length) out.push({k: "g2", t: "Some of your words", n: "Chengyu that share some of the words.", rows: srt(some)});
  const rel = {}, via = [];
  for (const s of qs) for (const t of (DATA.rel[s] || [])) { if (!qs.includes(t) && !idea.includes(t)) { (rel[t] = rel[t] || []).push(s); } }
  const tgts = Object.keys(rel);
  if (tgts.length) {
    const have = new Set([...seen, ...every.map(x => x.e), ...same.map(x => x.e), ...some.map(x => x.e)]);
    const r = [];
    for (const e of DATA.entries) {
      if (have.has(e)) continue;
      const {top, all} = index(e);
      const hits = tgts.filter(t => all.has(t));
      if (hits.length) { r.push({e, sc: hits.length * 2 + tgts.filter(t => top.has(t)).length}); hits.forEach(h => via.includes(h) || via.push(h)); }
    }
    if (r.length) {
      const shown = via.slice(0, 6).map(h => `${rel[h][0]} → ${h}`).join(", ");
      out.push({k: "g3", t: "Related words", n: `Found through words close in meaning (${shown}). Not exact matches.`, rows: srt(r)});
    }
  }
  return out;
}
const SHOW = 5;
function showFind(q, opened) {
  lastQ = q.trim();
  groups = find(lastQ).map(g => ({...g, all: false}));
  if (opened) st.open.add("f" + opened);
  drawFind();
}
function drawFind() {
  const o = $("#out");
  if (!lastQ) { o.innerHTML = ""; return; }
  if (!groups.length) { o.innerHTML = `<p class="res-h" id="res-h">No chengyu for “${esc(lastQ)}”</p><p class="none">Try fewer or simpler words, one character, or pinyin without tones. You can also browse by meaning below.</p>`; return; }
  const total = new Set(groups.flatMap(g => g.rows.map(e => e.zh))).size;
  const eng = groups.filter(g => g.k !== "g0");
  const key = groups.map((g, i) => `<a href="#g-${i}" data-jump="g-${i}">${g.rows.length} ${g.k === "g1" ? (g.t === "Says it" ? "that say it" : g.t === "Same idea" ? "with the same idea" : "with every word") : g.k === "g2" ? "with some words" : g.k === "g3" ? "through related words" : (g.t === "By pinyin" ? "by pinyin" : "with the characters")}</a>`).join(" · ");
  const lead = eng.length && !groups.some(g => g.k === "g1") && groups.every(g => g.k !== "g0") ? `<p class="none">No chengyu has every word of “${esc(lastQ)}”. These come close.</p>` : "";
  o.innerHTML = `<p class="res-h" id="res-h">${total} chengyu for “${esc(lastQ)}”</p>` + lead + `<p class="key">Found: ${key}</p>` + groups.map((g, i) => {
    const rows = g.all ? g.rows : g.rows.slice(0, SHOW);
    return `<section class="grp ${g.k}" id="g-${i}"><h3>${esc(g.t)}<small>${g.rows.length}</small></h3>${g.n ? `<p class="gn">${esc(g.n)}</p>` : ""}
      <ol class="list">${rows.map(e => row(e, g.hl, "f")).join("")}</ol>
      ${g.rows.length > SHOW ? `<p class="showall"><button type="button" class="more" data-all="${i}">${g.all ? "Show fewer" : `Show all ${g.rows.length}`}</button></p>` : ""}</section>`;
  }).join("");
}

/* ---------------------------------------------------------- browse */
const first = e => plain(e.py)[0] || "";
function browseRows() {
  let r = DATA.entries;
  if (st.book !== "all") r = r.filter(e => e.src.some(s => s.b === st.book));
  if (st.theme) r = r.filter(e => e.th.includes(st.theme));
  return r.slice().sort((a, b) => plain(a.py).localeCompare(plain(b.py)) || a.zh.localeCompare(b.zh, "zh"));
}
function drawThemes() {
  const n = t => DATA.entries.filter(e => (st.book === "all" || e.src.some(s => s.b === st.book)) && (!t || e.th.includes(t))).length;
  $("#themes").innerHTML = [{t: "", lab: "All"}, ...DATA.themes.map(x => ({t: x.t, lab: x.t}))]
    .map(x => { const c = n(x.t); return c ? `<button type="button" class="lk${st.theme === x.t ? " on" : ""}" data-theme="${esc(x.t)}" aria-pressed="${st.theme === x.t}">${esc(x.lab)}<small>${c}</small></button>` : ""; }).join("");
}
const ICON = {first: "M18 6l-6 6 6 6M11 6l-6 6 6 6", prev: "M15 6l-6 6 6 6", next: "M9 6l6 6-6 6", last: "M6 6l6 6-6 6M13 6l6 6-6 6"};
const ib = (k, to, off, label) => `<button type="button" class="pb" data-goto="${to}"${off ? " disabled" : ""} aria-label="${label}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ICON[k]}"/></svg></button>`;
function drawBrowse() {
  const r = browseRows(), pages = Math.max(1, Math.ceil(r.length / PER));
  st.page = Math.max(0, Math.min(st.page, pages - 1));
  const where = [st.theme, st.book !== "all" ? bookTitle(st.book) : ""].filter(Boolean).join(" · ");
  $("#count").innerHTML = `<b>${r.length}</b> chengyu${where ? " · " + esc(where) : ""}`;
  const here = r.slice(st.page * PER, st.page * PER + PER);
  $("#list").innerHTML = here.map(e => row(e, "", "b")).join("");
  // A to Z: jump to the page where a letter starts; the letters on this page are marked
  const starts = {};
  r.forEach((e, i) => { const l = first(e); if (!(l in starts)) starts[l] = i; });
  const onPage = new Set(here.map(first));
  $("#az").innerHTML = "abcdefghjklmnopqrstwxyz".split("").map(l => l in starts
    ? `<button type="button" data-letter="${l}" class="${onPage.has(l) ? "on" : ""}" aria-label="Jump to ${l.toUpperCase()}">${l.toUpperCase()}</button>`
    : `<span aria-hidden="true">${l.toUpperCase()}</span>`).join("");
  $("#az").hidden = r.length <= PER;
  // pager: first, previous, a page picker named by the pinyin it covers, next, last
  $("#pager").hidden = pages < 2;
  if (pages > 1) {
    const opts = Array.from({length: pages}, (_, i) => {
      const a = r[i * PER], z = r[Math.min(r.length, i * PER + PER) - 1];
      return `<option value="${i}"${i === st.page ? " selected" : ""}>${i + 1} · ${esc(a.py.split(" ")[0])}–${esc(z.py.split(" ")[0])}</option>`;
    }).join("");
    // the closed picker shows just "6 / 73"; the list it opens names the pinyin on each page
    $("#pager").innerHTML = ib("first", 0, !st.page, "First page") + ib("prev", st.page - 1, !st.page, "Previous page") +
      `<label class="pgsel"><span class="pgl" aria-hidden="true">${st.page + 1} / ${pages}</span><span class="sr">Go to page</span><select id="pgsel">${opts}</select></label>` +
      ib("next", st.page + 1, st.page >= pages - 1, "Next page") + ib("last", pages - 1, st.page >= pages - 1, "Last page");
  } else $("#pager").innerHTML = "";
}

/* ---------------------------------------------------------- events */
const reduce = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
function go(el) { if (el) el.scrollIntoView({behavior: reduce() ? "auto" : "smooth", block: "start"}); }
function toast(msg) { const t = $("#toast"); t.textContent = msg; t.classList.add("on"); clearTimeout(t.tm); t.tm = setTimeout(() => t.classList.remove("on"), 2200); }
function search(q, opened) { $("#q").value = q; $("#qx").hidden = !q; showFind(q, opened); setHash(opened ? "#/c/" + encodeURIComponent(opened) : ""); }
function setHash(h) { try { history.replaceState(null, "", h || location.pathname + location.search); } catch {} }

document.addEventListener("click", ev => {
  const t = ev.target;
  const c = t.closest("[data-char]");
  if (c) { ev.preventDefault(); search(c.dataset.char); go($("#find-h")); return; }
  const sh = t.closest("[data-show]");
  if (sh) { ev.preventDefault(); search(sh.dataset.show, sh.dataset.show); go($("#find-h")); return; }
  const r = t.closest("[data-row]");
  if (r) {
    const id = r.dataset.row;
    st.open.has(id) ? st.open.delete(id) : st.open.add(id);
    const li = r.parentElement, e = BY.get(r.dataset.zh), on = st.open.has(id);
    r.setAttribute("aria-expanded", on);
    const old = li.querySelector(".card"); if (old) old.remove();
    if (on) li.insertAdjacentHTML("beforeend", card(e));
    return;
  }
  const th = t.closest("[data-theme]");
  if (th) { st.theme = th.dataset.theme; st.page = 0; drawThemes(); drawBrowse(); if (!th.closest(".themes")) go($("#br-h")); return; }
  const pg = t.closest("[data-goto]");
  if (pg) { st.page = +pg.dataset.goto; drawBrowse(); go($("#count")); return; }
  const lt = t.closest("[data-letter]");
  if (lt) { const r = browseRows(), i = r.findIndex(e => first(e) === lt.dataset.letter); if (i >= 0) { st.page = Math.floor(i / PER); drawBrowse(); go($("#count")); } return; }
  const a = t.closest("[data-all]");
  if (a) { const g = groups[+a.dataset.all]; g.all = !g.all; drawFind(); return; }
  const j = t.closest("[data-jump]");
  if (j) { ev.preventDefault(); go(document.getElementById(j.dataset.jump)); return; }
  const tr = t.closest("[data-try]");
  if (tr) { search(tr.dataset.try); return; }
  const m = t.closest("[data-more]");
  if (m) { const s = document.getElementById(m.dataset.more); s.classList.toggle("clamp"); m.textContent = s.classList.contains("clamp") ? "Whole story" : "Shorter"; return; }
  const cp = t.closest("[data-copy]");
  if (cp) {
    const url = pageUrl(cp.dataset.copy, true);
    navigator.clipboard.writeText(url).then(() => toast("Link copied"), () => toast(url));
  }
});
// Explore: run the search, let the phone keyboard close, then bring the results into view and mark them
$("#sform").addEventListener("submit", e => {
  e.preventDefault();
  const btn = $("#sform .go"); btn.classList.add("busy"); btn.textContent = "Exploring…";
  search($("#q").value); $("#q").blur();
  setTimeout(() => {
    btn.classList.remove("busy"); btn.textContent = "Explore";
    const h = $("#res-h"); if (!h) return;
    go(h); h.classList.remove("flash"); void h.offsetWidth; h.classList.add("flash");
  }, 260);
});
let tq;
$("#q").addEventListener("input", e => { $("#qx").hidden = !e.target.value; clearTimeout(tq); tq = setTimeout(() => showFind(e.target.value), 250); });
$("#qx").addEventListener("click", () => { search(""); $("#q").focus(); });
document.addEventListener("change", e => { if (e.target.id === "pgsel") { st.page = +e.target.value; drawBrowse(); go($("#count")); } });
$("#book").addEventListener("change", e => { st.book = e.target.value; st.page = 0; drawThemes(); drawBrowse(); });
addEventListener("hashchange", route);
function route() {
  const qp = new URLSearchParams(location.search);
  if (qp.get("q") && !location.hash) { const q = qp.get("q").slice(0, 120); $("#q").value = q; $("#qx").hidden = false; showFind(q); go($("#find-h")); }
  if (qp.get("theme") && DATA.themes.some(t => t.t === qp.get("theme")) && !location.hash) { st.theme = qp.get("theme"); st.page = 0; drawThemes(); drawBrowse(); go($("#br-h")); }
  if (location.hash === "#mine") { showMine(); go($("#mine")); return; }
  const m = location.hash.match(/^#\/c\/(.+)$/);
  if (!m) return;
  let z; try { z = decodeURIComponent(m[1]); } catch { return; }
  if (BY.has(z)) { $("#q").value = z; $("#qx").hidden = false; showFind(z, z); go($("#find-h")); }
}

/* ---------------------------------------------------------- saved chengyu: the strip under the search, and the list */
const CARDS = (window.CYX ? CYX.base : "/chengyu/") + "cards/";   // previews set the base to "./"
function drawMine() {
  const el = $("#mine"); if (!el || !window.CYX) return;
  const n = CYX.saved().filter(z => BY.has(z)).length;
  el.innerHTML = `<p class="mine-h"><b>My chengyu</b> <span>${n ? `${n} saved` : "Tap ☆ Save on any chengyu to keep it here. Your list stays on this device."}</span></p>
    <p class="mine-acts"><a class="lk solid" href="${esc(CARDS)}${n ? "#saved" : ""}">Flash cards</a>` +
    (n ? `<button type="button" class="lk" data-mine="show">Show my list</button><button type="button" class="lnk q" data-skritter>Copy for Skritter</button>` : "") + `</p>`;
}
function showMine() {
  const list = CYX.saved().map(z => BY.get(z)).filter(Boolean);
  $("#out").innerHTML = list.length ? `<section class="grp"><h3>My chengyu<small>${list.length}</small></h3><ol class="list">${list.map(e => row(e, "", "s:")).join("")}</ol>
    <p class="acts"><a class="lk solid" href="${esc(CARDS)}#saved">Study them as flash cards</a><button type="button" class="lnk q" data-skritter>Copy for Skritter</button></p>
    <p class="note">Tap ★ Saved on a chengyu to take it off the list. Copy for Skritter copies the list, one per line, to paste into a Skritter custom list.</p></section>`
    : `<p class="note">My chengyu is empty. Tap ☆ Save on any chengyu to add it.</p>`;
}
addEventListener("cy-saved", () => {
  drawMine();
  document.querySelectorAll(".row[data-zh]").forEach(r => {
    const b = r.querySelector(".t b"), on = CYX.isSaved(r.dataset.zh), had = b.querySelector(".star");
    if (on && !had) b.insertAdjacentHTML("beforeend", '<span class="star" aria-label="saved">★</span>');
    if (!on && had) had.remove();
  });
});
document.addEventListener("click", ev => { const m = ev.target.closest("[data-mine]"); if (m) { showMine(); go($("#out")); } });

/* ---------------------------------------------------------- start */
fetch("chengyu.json?v=" + (document.documentElement.dataset.v || "1")).then(r => r.json()).then(d => {
  DATA = d; BY = new Map(d.entries.map(e => [e.zh, e]));
  d.books.forEach((b, i) => { BOOK[b.id] = b; BOOKPOS[b.id] = i; });
  for (const e of d.entries) for (const w of index(e).all) DF.set(w, (DF.get(w) || 0) + 1);
  const seasonal = new Set(Object.values(d.seasons).flat());
  ORDER = d.entries.map(e => e.zh).filter(z => !seasonal.has(z)).sort((a, b) => fnv(a) - fnv(b) || (a < b ? -1 : 1));
  $("#find-lede").textContent = `Say what you mean in plain English, or type characters or pinyin. All ${d.count} chengyu from ${d.books.length} effrtlss classics, word by word.`;
  $("#tries").innerHTML = "Try: " + TRIES.map(t => `<button type="button" data-try="${esc(t)}"${HAN.test(t) ? ' lang="zh-Hans"' : ""}>${esc(t)}</button>`).join("");
  $("#book").innerHTML = `<option value="all">All books</option>` + d.books.map(b => `<option value="${esc(b.id)}">${esc(b.t + (b.id.startsWith("ddj") ? "" : ", " + b.v.replace("Volume", "Vol.")))}</option>`).join("");
  showWeek(); drawThemes(); drawBrowse(); drawMine(); route();
  window.CY = {weekPick, todayN, dn, ymd, find};
}).catch(err => { $("#wk-when").textContent = "The chengyu could not load. Please try again in a moment."; console.error(err); });
})();
