/* effrtlss.one/chengyu/write/ : Write chengyu. Opens on the chengyu of the week; any other can be picked.
   The calendar block below is copied from cy.js (between "Lunar New Year" and weekPick) so this page picks
   the same chengyu of the week. If that block changes in cy.js, copy it here too (REBUILD.md says so). */
(() => {
"use strict";
const TZ = "America/Chicago";
const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]));
const HAN = /[\u3400-\u9fff\uf900-\ufaff]/;
const plain = s => String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ü/g, "u").replace(/[^a-z]/g, "");
let DATA, BY, ORDER;

// Lunar New Year and Mid-Autumn dates, 2026-2050 (checked against a lunar calendar library).
const CNY = {2026:"02-17",2027:"02-06",2028:"01-26",2029:"02-13",2030:"02-03",2031:"01-23",2032:"02-11",2033:"01-31",2034:"02-19",2035:"02-08",2036:"01-28",2037:"02-15",2038:"02-04",2039:"01-24",2040:"02-12",2041:"02-01",2042:"01-22",2043:"02-10",2044:"01-30",2045:"02-17",2046:"02-06",2047:"01-26",2048:"02-14",2049:"02-02",2050:"01-23"};
const MAF = {2026:"09-25",2027:"09-15",2028:"10-03",2029:"09-22",2030:"09-12",2031:"10-01",2032:"09-19",2033:"09-08",2034:"09-27",2035:"09-16",2036:"10-04",2037:"09-24",2038:"09-13",2039:"10-02",2040:"09-20",2041:"09-10",2042:"09-28",2043:"09-17",2044:"10-05",2045:"09-25",2046:"09-15",2047:"10-04",2048:"09-22",2049:"09-11",2050:"09-30"};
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


/* ---------------------------------------------------------- the page */
const BASE = window.CYX ? CYX.base : "/chengyu/";
let week = null, cur = null;
function head(e, label) {
  $("#wHead").innerHTML = `<p class="wp-label">${esc(label)}</p>
    <p class="wp-zh" lang="zh-Hans">${[...e.zh].map(c => HAN.test(c) ? `<button type="button" data-part="${esc(c)}" aria-label="See how ${esc(c)} is built">${esc(c)}</button>` : esc(c)).join("")}</p><p class="wp-py">${esc(e.py)}</p><p class="wp-en">${esc(e.en || e.m)}</p><p class="pp-tip">Tap a character to see its parts.</p>
    <div class="tools">${window.CYX ? CYX.tools(e.zh, e.py, {write: false}) : ""}<a class="lk" href="${esc(BASE + encodeURIComponent([...e.zh].filter(c => HAN.test(c)).join("")) + "/")}">Full entry ›</a></div>`;
}
function load(z, label, scroll) {
  const e = BY.get(z); if (!e) return;
  cur = z; head(e, label); $("#wHead").dataset.zh = z;
  CYX.writeIt(e.zh, e.py, $("#wWriter"));
  drawChips();
  if (scroll) $("#wHead").scrollIntoView({behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start"});
}
function chip(z, extra) {
  const e = BY.get(z); if (!e) return "";
  return `<button type="button" class="wp-chip" data-wz="${esc(z)}" aria-pressed="${z === cur}"><b lang="zh-Hans">${esc(z)}</b>${extra ? `<small>${esc(extra)}</small>` : ""}</button>`;
}
function drawChips() {
  const mine = (window.CYX ? CYX.saved() : []).filter(z => BY.has(z) && z !== week);
  $("#wPick").innerHTML = `<p class="wp-row">${chip(week, "This week")}</p>` +
    (mine.length ? `<h3 class="wp-h">My chengyu</h3><p class="wp-row">${mine.map(z => chip(z)).join("")}</p>`
      : `<p class="note">Chengyu you save with ☆ Save show up here too.</p>`);
}
function find(q) {
  q = q.trim(); const out = $("#wRes");
  if (!q) { out.innerHTML = ""; return; }
  const p = plain(q), han = [...q].filter(c => HAN.test(c));
  const ws = q.toLowerCase().match(/[a-z']+/g) || [];
  const hits = DATA.entries.filter(e => han.length ? han.every(c => e.zh.includes(c))
    : plain(e.py).includes(p) || ws.every(w => (" " + (e.en || "") + " " + (e.m || "")).toLowerCase().includes(w))).slice(0, 12);
  out.innerHTML = hits.length ? hits.map(e => `<li><button type="button" class="wp-hit" data-wz="${esc(e.zh)}"><b lang="zh-Hans">${esc(e.zh)}</b><span>${esc(e.py)} · ${esc(e.en || e.m)}</span></button></li>`).join("")
    : `<li class="note">No chengyu for “${esc(q)}”. Try one character or pinyin without tones.</li>`;
}
document.addEventListener("click", ev => {
  const b = ev.target.closest("[data-wz]"); if (!b) return;
  const z = b.dataset.wz; load(z, z === week ? "This week’s chengyu" : "Write this one", true);
  history.replaceState(null, "", z === week ? location.pathname : "?c=" + encodeURIComponent(z));
});
$("#wForm").addEventListener("submit", ev => { ev.preventDefault(); find($("#wq").value); $("#wq").blur(); });
let tq; $("#wq").addEventListener("input", ev => { clearTimeout(tq); tq = setTimeout(() => find(ev.target.value), 250); });
addEventListener("cy-write-pick", () => { $("#wPickH").scrollIntoView({behavior: "smooth", block: "start"}); });
addEventListener("cy-saved", drawChips);

fetch(BASE + "chengyu.json?v=" + (document.documentElement.dataset.v || "1")).then(r => r.json()).then(d => {
  DATA = d; BY = new Map(d.entries.map(e => [e.zh, e]));
  const seasonal = new Set(Object.values(d.seasons).flat());
  ORDER = d.entries.map(e => e.zh).filter(z => !seasonal.has(z)).sort((a, b) => fnv(a) - fnv(b) || (a < b ? -1 : 1));
  week = weekPick(todayN()).zh;
  const ask = new URLSearchParams(location.search).get("c");
  if (ask && BY.has(ask)) load(ask, "Write this one"); else load(week, "This week’s chengyu");
}).catch(() => { $("#wHead").innerHTML = `<p class="note">The chengyu could not load just now. Try again in a moment.</p>`; });
})();
