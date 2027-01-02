/* effrtlss / korean · reader-ko.js
   The page: Hangul course, stories, Word Inspector, dictionary, Write and Cards. Built on the effrtlss / mandarin
   reader's design and controls; Korean parts (blocks, sound changes, endings, Hanja) are new. */
"use strict";
const $ = id => document.getElementById(id);
const root = document.documentElement;
const ZH = root.dataset.zh || "https://effrtlss.one/mandarin/";
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]));
// English words the Korean leaves out (dropped subjects and objects) are written [like this] in a story's translation.
const enHtml = (en, link) => esc(en).replace(/\[([^\]]+)\]/g, (m, w) => { const h = link ? `<a class="sup" href="#grammar-order" aria-label="${w}, added in English (Korean leaves it out)">[${w}]</a>` : `<span class="sup">[${w}]</span>`; link = false; return h; });
const store = {get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} }};
const jget = (k, d) => { try { return JSON.parse(store.get(k) || "null") ?? d; } catch { return d; } };
const jset = (k, v) => store.set(k, JSON.stringify(v));
const SAY = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4zm12.5 3a4.5 4.5 0 0 0-2.5-4v8a4.5 4.5 0 0 0 2.5-4z"/></svg>`;
const PLAY = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l13-7.5z"/></svg>`;
const PAUSE = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4h4v16H6zM14 4h4v16h-4z"/></svg>`;
const AGAIN = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5V1L7 6l5 5V7a5 5 0 1 1-5 5H5a7 7 0 1 0 7-7z"/></svg>`;
const STAR = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12v18l-6-4-6 4z"/></svg>`;
let toastT = 0;
function toast(m) { const t = $("toast"); t.textContent = m; t.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("on"), 2200); }
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

/* ---------------------------------------------- the device voice (Korean) */
const tts = {
  ok: "speechSynthesis" in window, voice: null, gen: 0,
  pick() { if (!this.ok) return; const v = speechSynthesis.getVoices(); this.voice = v.find(x => /^ko[-_]KR/i.test(x.lang) && /yuna|premium|enhanced/i.test(x.name)) || v.find(x => /^ko[-_]KR/i.test(x.lang)) || v.find(x => /^ko/i.test(x.lang)) || null; },
  say(text, rate, end, onb) {
    if (!this.ok) { toast("This device has no voice for reading aloud"); end && end(); return null; }
    this.stop(); this.pick(); const g = this.gen;
    const u = new SpeechSynthesisUtterance(text); u.lang = "ko-KR"; if (this.voice) u.voice = this.voice;
    u.rate = Math.max(0.1, 0.9 * (rate || 0.5));
    u.onend = () => { if (g === this.gen) end && end(); }; u.onerror = () => { if (g === this.gen) end && end(); };
    u.onboundary = ev => { if (g === this.gen && onb && ev.charIndex != null) onb(ev.charIndex, ev.charLength || 1); };
    if (speechSynthesis.paused) speechSynthesis.resume();
    speechSynthesis.speak(u); return u;
  },
  stop() { this.gen++; if (this.ok) speechSynthesis.cancel(); }
};
if (tts.ok) speechSynthesis.onvoiceschanged = () => tts.pick();
const sayOnce = (t, r) => sayText(t, r || 0.75);

/* ---------------------------------------------- recorded voice (Yoonkyung, ElevenLabs) for story sentences only; lessons, grammar and single words use the device voice */
const AUD = {data: null, el: null, raf: 0, stopAt: 0, onEnd: null, onTick: null, gen: 0,
  load() { return this.data ? Promise.resolve(this.data) : fetch("data/audio.json").then(r => r.json()).then(d => (this.data = d)).catch(() => (this.data = {stories: {}, clips: {}})); },
  get() { if (!this.el) { this.el = new Audio(); this.el.preload = "auto"; this.el.addEventListener("error", () => { this.failed = (this.failed || new Set()); this.failed.add(this.el.dataset.src); }); } return this.el; },
  ok(src) { return !(this.failed && this.failed.has(src)); },
  play(src, a, b, rate, onEnd, onTick) {
    tts.stop(); this.stop(); const el = this.get(), g = ++this.gen;
    this.stopAt = b; this.startAt = a; this.onEnd = onEnd; this.onTick = onTick; this.placed = false; this.t0 = performance.now();
    if (el.dataset.src !== src) { el.dataset.src = src; el.src = src; }
    /* play() is called right away, inside the tap, so iPhone Safari allows it; the voice stays muted until the seek has landed */
    el.muted = true; try { el.currentTime = a; } catch {}
    el.playbackRate = rate || 1; if ("preservesPitch" in el) el.preservesPitch = true;
    const p = el.play(); if (p && p.catch) p.catch(() => { if (g === this.gen) { this.gen++; el.muted = false; onEnd && onEnd(false); } });
    this.loop(g);
    return true;
  },
  warm(src) { const el = this.get(); if (el.dataset.src !== src && el.paused) { el.dataset.src = src; el.src = src; el.load(); } },
  loop(g) { const step = () => { if (g !== this.gen) return; const el = this.el, t = el.currentTime;
      if (!this.placed) {
        if (performance.now() - this.t0 > 2500) { el.pause(); el.muted = false; this.gen++; const f = this.onEnd; this.onEnd = null; f && f(false); return; }
        if (el.readyState >= 1 && (t < this.startAt - 0.08 || t > this.stopAt)) { try { el.currentTime = this.startAt; } catch {} this.raf = requestAnimationFrame(step); return; }
        if (el.readyState >= 1) { this.placed = true; el.muted = false; } else { this.raf = requestAnimationFrame(step); return; }
      }
      if (this.onTick) this.onTick(t);
      if (t >= this.stopAt || el.ended) { el.pause(); this.gen++; const f = this.onEnd; this.onEnd = null; f && f(true); return; }
      this.raf = requestAnimationFrame(step); }; this.raf = requestAnimationFrame(step); },
  stop() { this.gen++; cancelAnimationFrame(this.raf); if (this.el) { if (!this.el.paused) this.el.pause(); this.el.muted = false; } },
  clip(text) { const c = this.data && this.data.clips[text.trim()]; return c && this.ok(c[0]) ? c : null; }
};
AUD.load();
/* say a word or sentence: the recording when there is one, else the device voice */
function sayText(text, rate) {
  const c = AUD.clip(text);
  if (c) { const pad = c[0] === "audio/hangul.mp3" ? 0 : 1; AUD.play(c[0], Math.max(0, c[1] - 0.04 * pad), c[2] + 0.08 * pad, rate && rate < 0.6 ? 0.85 : 1, ok => { if (ok === false) tts.say(text, rate || 0.75); }); return; }
  tts.say(text, rate || 0.75);
}

/* ---------------------------------------------- data */
let DICT = null, BYID = new Map(), BYWORD = new Map(), HANJA = null, HJP = null, IDX = [], S = null;
const DET = {};
const POS_EN = ["noun", "pronoun", "number", "verb", "adjective", "adverb", "determiner", "interjection", "particle", "ending", "affix", "bound noun", "helping verb", "helping adjective", "", ""];
const LVNAME = n => n === 0 ? "Starter" : n >= 1 && n <= 6 ? "TOPIK " + n : n === -1 ? "Grammar" : n === 8 ? "Idiom" : "Beyond TOPIK";
const KIND = e => IDM.saja[e.id] ? "사자성어" : IDM.sok.has(e.id) ? "속담" : IDM.gwan.has(e.id) ? "관용어" : "";
let IDM = {sok: new Set(), gwan: new Set(), saja: {}};
const loadDict = () => DICT ? Promise.resolve(DICT) : Promise.all([fetch("data/dict.json").then(r => r.json()), fetch("data/idioms.json").then(r => r.json()).catch(() => null)]).then(([d, im]) => {
  if (im) IDM = {sok: new Set(im.sok), gwan: new Set(im.gwan), saja: im.saja};
  DICT = d.e.map(r => ({id: r[0], w: r[1], h: r[2], p: r[3], lv: r[4], en: r[5], o: r[6], said: r[7], rank: r[8], rom: r[9], st: r[10]}));
  DICT.forEach(e => { BYID.set(e.id, e); if (!BYWORD.has(e.w)) BYWORD.set(e.w, []); BYWORD.get(e.w).push(e); });
  return DICT;
});
let STARTER = null;
const loadStarter = () => STARTER ? Promise.resolve(STARTER) : fetch("data/starter.json?v=2").then(r => r.json()).then(d => (STARTER = d));
const loadHanja = () => HANJA ? Promise.resolve(HANJA) : fetch("data/hanja.json").then(r => r.json()).then(d => (HANJA = d));
const PDET = {}, PKIN = {};
const loadDetail = id => { if (PDET[id]) return Promise.resolve({[id]: PDET[id]}); const k = String(id % 64).padStart(2, "0"); return DET[k] ? Promise.resolve(DET[k]) : fetch(`data/detail/${k}.json`).then(r => r.json()).then(d => (DET[k] = d)); };
const loadIndex = () => IDX.length ? Promise.resolve(IDX) : fetch("stories/index.json", {cache: "no-cache"}).then(r => r.json()).then(d => (IDX = d));
const hanjaOf = o => [...(o || "")].filter(c => /[\u3400-\u9fff\uf900-\ufaff]/.test(c));
const lvOf = e => e ? (e.st ? 0 : e.lv) : 7;

/* ---------------------------------------------- Word Bank (saved words) */
let BANK = jget("ko-bank", []);   // [{w, id, en, r, t}]
const isSaved = w => BANK.some(b => b.w === w);
function toggleSave(item) {
  if (isSaved(item.w)) { BANK = BANK.filter(b => b.w !== item.w); toast(`Removed ${item.w} from the Word Bank`); }
  else { BANK.push({w: item.w, id: item.id || 0, en: item.en || "", r: item.r || HG.rom(item.w), t: Date.now()}); toast(`Saved ${item.w} to the Word Bank`); }
  jset("ko-bank", BANK); count();
  document.querySelectorAll(`[data-save="${CSS.escape(item.w)}"]`).forEach(b => b.setAttribute("aria-pressed", isSaved(item.w)));
}
function count() { $("myn").textContent = BANK.length; }

/* ---------------------------------------------- settings */
const MODES = ["li", "ko", "ro", "bi"];
const set = {mode: MODES.includes(store.get("ko-mode")) ? store.get("ko-mode") : "bi", ro: store.get("ko-ro") !== "0", gl: store.get("ko-gl") !== "0", wp: store.get("ko-wp") !== "0",
  zs: +store.get("ko-zs") || 24, rate: [0, 0.25, 0.5, 0.75, 1, 2].includes(+store.get("ko-rate")) && store.get("ko-rate") !== null ? +store.get("ko-rate") : 0.75};
if (IOS && set.rate === 0.25) set.rate = 0;
const JAMO_R = {"ㄱ": "g", "ㄴ": "n", "ㄷ": "d", "ㄹ": "l", "ㅁ": "m", "ㅂ": "b", "ㅅ": "s", "ㅆ": "ss", "ㅇ": "ng"};
const romOf = ko => HG.rom(String(ko)).replace(/[ㄱ-ㅎ]/g, c => JAMO_R[c] || "");
const RZ = ko => `<span class="rz" aria-hidden="true">${esc(romOf(ko))}</span>`;   // the spoken-form romanization line, hidden site-wide by the toggle
function syncRom() {
  document.body.classList.toggle("romoff", !set.ro); document.body.classList.toggle("wpoff", !set.wp);
  const w = $("tg-wp"); if (w) { w.setAttribute("aria-pressed", set.wp); w.querySelector(".st").textContent = set.wp ? "On" : "Off"; }
  const b = $("romtg"); if (b) { b.setAttribute("aria-pressed", set.ro); b.querySelector(".st").textContent = set.ro ? "On" : "Off"; }
  document.querySelectorAll("[data-wl]").forEach(x => { if (x.dataset.wl !== "li") x.setAttribute("aria-pressed", (localStorage.getItem("ko-wlayer") || "ro") !== "li" && (x.dataset.wl === "ro") === set.ro); });
}
const RATE_LABEL = {0: "Slow", 0.25: "¼x", 0.5: "½x", 0.75: "¾x", 1: "1x", 2: "2x"};
// text size: the shared effrtlss ONE control (/textsize.js) sets --tz and remembers it
function paint() {
  syncRom();
  const sens = $("sens"); if (!sens) return;
  const li = set.mode === "li";
  sens.classList.toggle("listen", li); sens.classList.toggle("noro", !set.ro); sens.classList.toggle("nogl", !set.gl);
  $("tg-ro").setAttribute("aria-pressed", !li && set.ro); $("tg-gl").setAttribute("aria-pressed", !li && set.gl);
  $("tg-ro").querySelector(".st").textContent = !li && set.ro ? "On" : "Off"; $("tg-gl").querySelector(".st").textContent = !li && set.gl ? "On" : "Off";
  $("tg-ro").disabled = $("tg-gl").disabled = li;
  document.querySelectorAll("[data-mode]").forEach(b => b.setAttribute("aria-pressed", b.dataset.mode === set.mode));
  $("rate").textContent = RATE_LABEL[set.rate];
  document.querySelectorAll("[data-rate]").forEach(b => b.setAttribute("aria-pressed", +b.dataset.rate === set.rate));
  store.set("ko-mode", set.mode); store.set("ko-ro", set.ro ? "1" : "0"); store.set("ko-gl", set.gl ? "1" : "0"); store.set("ko-zs", set.zs); store.set("ko-rate", set.rate);
}
function mode(m) { set.mode = m; if (m !== "li") { set.ro = m !== "ko"; set.gl = m === "bi"; } document.querySelectorAll(".sen.peek").forEach(x => x.classList.remove("peek")); paint(); }
document.querySelectorAll("[data-mode]").forEach(b => b.addEventListener("click", () => mode(b.dataset.mode)));
const fromToggles = () => { set.mode = !set.ro && !set.gl ? "ko" : set.ro && !set.gl ? "ro" : set.ro && set.gl ? "bi" : "custom"; paint(); };
$("tg-ro").addEventListener("click", () => { set.ro = !set.ro; fromToggles(); });
$("tg-gl").addEventListener("click", () => { set.gl = !set.gl; fromToggles(); });
$("tg-wp").addEventListener("click", () => { set.wp = !set.wp; store.set("ko-wp", set.wp ? "1" : "0"); syncRom(); });
$("rsetb").addEventListener("click", () => { const r = $("rset"), open = r.hidden; r.hidden = !open; $("rsetb").setAttribute("aria-expanded", open); if (open) { $("speeds").hidden = true; $("rate").setAttribute("aria-expanded", false); } });
$("romtg").addEventListener("click", () => { set.ro = !set.ro; if (set.mode !== "li") set.mode = !set.ro && !set.gl ? "ko" : set.ro && !set.gl ? "ro" : set.ro && set.gl ? "bi" : "custom"; store.set("ko-ro", set.ro ? "1" : "0"); store.set("ko-mode", set.mode); paint(); });
$("rate").addEventListener("click", () => { $("rset").hidden = true; $("rsetb").setAttribute("aria-expanded", false); const s = $("speeds"), open = s.hidden; s.hidden = !open; $("rate").setAttribute("aria-expanded", open); });
document.querySelectorAll("[data-rate]").forEach(b => { if (IOS && b.dataset.rate === "0.25") b.hidden = true; b.addEventListener("click", () => { set.rate = +b.dataset.rate; paint(); $("speeds").hidden = true; $("rate").setAttribute("aria-expanded", false); }); });

/* ---------------------------------------------- playing a story */
let cur = -1, whole = false, speaking = false, paused = false, from = 0, reached = 0, wbTimer = 0;
const tokText = t => (t.l || "") + t.z + (t.p || "");
const sentText = n => S.sentences[n].t.map(tokText).join(" ");
function spans(n) { let o = 0; return S.sentences[n].t.map((t, ti) => { const a = o + (t.l || "").length; o += tokText(t).length + 1; return [a, a + t.z.length, ti]; }); }
function sayWordAt(n, ci) {
  document.querySelectorAll(".tk.say").forEach(x => x.classList.remove("say"));
  const hit = spans(n).find(([a, b]) => ci >= a && ci < b + 1); if (!hit) return;
  const el = document.querySelector(`[data-w="${n}.${hit[2]}"]`); if (el) el.classList.add("say");
}
function mark() {
  document.querySelectorAll(".sen").forEach((li, i) => li.classList.toggle("on", i === cur));
  if (!speaking) document.querySelectorAll(".tk.say").forEach(x => x.classList.remove("say"));
  $("play").innerHTML = speaking && whole ? PAUSE : PLAY;
  $("play").setAttribute("aria-label", speaking && whole ? "Pause the story" : "Play the whole story");
  $("pos").textContent = `${cur < 0 ? 0 : cur + 1} / ${S ? S.sentences.length : 0}`;
  const nb = $("nowbar"), live = speaking || paused;
  nb.hidden = !live || $("rd").hidden; root.classList.toggle("nb-on", !nb.hidden);
  if (live) { $("nb-pp").innerHTML = speaking ? `${PAUSE}<span>Pause</span>` : `${PLAY}<span>Resume</span>`; $("nb-t").textContent = `${speaking ? "Sentence" : "Paused at sentence"} ${cur + 1} of ${S.sentences.length}${whole ? "" : " · just this one"}`; }
}
function stopAll() { tts.stop(); AUD.stop(); clearTimeout(wbTimer); speaking = false; }
function playWords(n, ti) {
  const sp = spans(n), ts = S.sentences[n].t;
  const step = i => {
    if (!speaking) return;
    if (i >= ts.length) { speaking = false; reached = 0; next(); return; }
    reached = sp[i][0]; sayWordAt(n, reached);
    tts.say(ts[i].z, 0.5, () => { wbTimer = setTimeout(() => step(i + 1), ts[i].p ? 520 : 260); });
  };
  step(ti);
}
function pauseAll() { if (!speaking) return; stopAll(); paused = true; mark(); }
function resume() { if (cur < 0) return; playSen(cur, whole, reached); follow(); }
function next() { if (whole && cur < S.sentences.length - 1) { playSen(cur + 1, true); follow(); } else { whole = false; paused = false; speaking = false; cur = -1; mark(); } }
function storyAud() { const a = S && AUD.data && AUD.data.stories[S.id]; return a && AUD.ok(a.src) ? a : null; }
function tokBase(n) { let k = 0; for (let i = 0; i < n; i++) k += S.sentences[i].t.length; return k; }
function markTok(n, ti) { document.querySelectorAll(".tk.say").forEach(x => x.classList.remove("say")); const el = document.querySelector(`[data-w="${n}.${ti}"]`); if (el) el.classList.add("say"); }
function playSenAud(n, ti0, a) {
  const base = tokBase(n), cnt = S.sentences[n].t.length, w = a.w, N = w.length;
  const tAt = i => i < N ? w[i] : a.end + 0.1;
  const start = Math.max(0, tAt(base + ti0) - 0.04), stop = base + cnt < N ? tAt(base + cnt) - 0.03 : a.end + 0.12;
  const sp = spans(n);
  if (set.rate === 0) {   // word by word: each recorded word, with a short gap
    const step = i => { if (!speaking) return; if (i >= cnt) { speaking = false; reached = 0; next(); return; }
      reached = sp[i][0]; markTok(n, i);
      AUD.play(a.src, Math.max(0, tAt(base + i) - 0.03), base + i + 1 < N ? tAt(base + i + 1) - 0.02 : a.end + 0.1, 0.9, ok => { if (ok === false) { speaking = false; mark(); return; } wbTimer = setTimeout(() => step(i + 1), S.sentences[n].t[i].p ? 520 : 300); }); };
    step(ti0); return;
  }
  AUD.play(a.src, start, stop, set.rate || 1, ok => { if (ok === false) { const text = sentText(n); tts.say(text.slice(from), set.rate, () => { speaking = false; reached = 0; next(); }); return; } speaking = false; reached = 0; next(); },
    t => { let i = cnt - 1; while (i > 0 && tAt(base + i) > t + 0.02) i--; if (i !== AUD._last) { AUD._last = i; reached = sp[i][0]; markTok(n, i); } });
}
function playSen(n, all, at) {
  stopAll(); cur = n; whole = !!all; paused = false;
  const text = sentText(n); from = at > 0 && at < text.length ? at : 0; reached = from; speaking = true;
  const au = storyAud();
  if (au && au.w.length === tokBase(S.sentences.length)) { const ti = Math.max(0, spans(n).findIndex(([a, b]) => from >= a && from <= b)); AUD._last = -1; mark(); playSenAud(n, ti, au); return; }
  if (set.rate === 0) { const ti = spans(n).findIndex(([a, b]) => from >= a && from <= b); mark(); playWords(n, Math.max(0, ti)); return; }
  tts.say(text.slice(from), set.rate, () => { speaking = false; reached = 0; next(); }, ci => { reached = from + ci; sayWordAt(n, from + ci); });
  if (from) sayWordAt(n, from);
  mark();
}
function follow() {
  const li = document.querySelectorAll(".sen")[cur]; if (!li) return;
  const r = li.getBoundingClientRect(), t = $("bar").getBoundingClientRect().bottom;
  if (r.top < t + 8 || r.bottom > innerHeight - 90) li.scrollIntoView({block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth"});
}
$("nb-pp").addEventListener("click", () => { if (speaking) pauseAll(); else resume(); });
$("nb-x").addEventListener("click", () => { stopAll(); whole = false; paused = false; cur = -1; mark(); });
$("play").addEventListener("click", () => { if (whole && speaking) { pauseAll(); return; } if (whole && paused && cur >= 0) { resume(); return; } playSen(cur < 0 ? 0 : cur, true); follow(); });
$("stop").addEventListener("click", () => { stopAll(); whole = false; paused = false; cur = -1; mark(); });
document.addEventListener("keydown", ev => { if (ev.key !== " " || $("rd").hidden || ev.target.closest("input,button,select,textarea,[data-w]") || !$("sheet").hidden) return;
  if (speaking) { ev.preventDefault(); pauseAll(); } else if (paused) { ev.preventDefault(); resume(); } });

/* ---------------------------------------------- progress */
const state = jget("ko-state", {}), prog = jget("ko-prog", {});
const setState = (id, v) => { touchDay(); if (state[id] === "done" && v === "reading") return; state[id] = v; jset("ko-state", state); };
/* Progress tracking, all kept on this device: study days, words looked up, correct recalls by day, writing done with help */
const DAYS = jget("ko-days", {}), LOOK = jget("ko-look", {}), RECALL = jget("ko-recall", {}), WHELP = jget("ko-whelp", {});
const dayOf = t => new Date(t).toLocaleDateString("en-CA");
function touchDay() { const d = dayOf(Date.now()); if (!DAYS[d]) { DAYS[d] = 1; jset("ko-days", DAYS); } }
const wkey = w => String(w || "").replace(/^d:/, "").replace(/[-^]/g, "");
function noteRecall(w, ok) { const k = wkey(w); if (!k) return; const r = RECALL[k] || (RECALL[k] = {d: []}); if (ok) { const d = dayOf(Date.now()); if (!r.d.includes(d)) r.d.push(d); } else r.d = []; jset("ko-recall", RECALL); }
// Known: recalled correctly on two separate days at least three days apart (a miss starts over), or written from memory with no help
const recallKnown = k => { const d = (RECALL[k] || {}).d || []; if (d.length < 2) return false; const t = d.map(x => Date.parse(x)); return (Math.max(...t) - Math.min(...t)) / 864e5 >= 3; };
function noteLook(w) { const k = wkey(w); if (k && !LOOK[k]) { LOOK[k] = Date.now(); jset("ko-look", LOOK); } }
const LADDER = [["bi", "Read"], ["ro", "Decoded"], ["ko", "Independent"], ["li", "Mastered"]];
function seals(id, label) {
  const m = (prog[id] || {}).m || {}, top = LADDER.filter(([k]) => m[k]).pop();
  return `<span class="seals">${LADDER.map(([k, n]) => `<span class="seal s-${k}${m[k] ? " on" : ""}" aria-label="${esc(n)}${m[k] ? ", earned" : ", not yet"}"></span>`).join("")}${label ? `<span class="slab">${top ? esc(top[1]) : "No seals yet"}</span>` : ""}</span>`;
}

/* ---------------------------------------------- the story */
/* word parts: stem, endings and particles in their own colours; pieces that fuse when spoken show as one blended chunk */
const FIN_J = {"ᆨ": "ㄱ", "ᆫ": "ㄴ", "ᆯ": "ㄹ", "ᆷ": "ㅁ", "ᆸ": "ㅂ", "ᆻ": "ㅆ", "ᆼ": "ㅇ"};
const jamOf = s => [...s].flatMap(c => HG.isSyl(c) ? HG.split(c).filter(Boolean) : [FIN_J[c] || c]);
const PCLS = tag => /^J/.test(tag) ? "p" : /^(E|X|VCP)/.test(tag) ? "e" : "s";
const PNAME = {s: "stem", e: "ending", p: "particle", x: "blended"};
function wparts(t) {
  const ms = (t.m || []).filter(m => !/^S/.test(m[1])), chars = [...t.z];
  if (!ms.length) return [{tx: t.z, c: "s", ms: []}];
  const S = [], M = [];
  chars.forEach((c, i) => (HG.isSyl(c) ? HG.split(c).filter(Boolean) : [c]).forEach(j => S.push({j, i, k: []})));
  ms.forEach((m, k) => jamOf(m[0]).forEach(j => M.push({j, k})));
  let a = 0; while (a < S.length && a < M.length && S[a].j === M[a].j) { S[a].k = [M[a].k]; a++; }
  let b = 0; while (b < S.length - a && b < M.length - a && S[S.length - 1 - b].j === M[M.length - 1 - b].j) { S[S.length - 1 - b].k = [M[M.length - 1 - b].k]; b++; }
  const mid = [...new Set(M.slice(a, M.length - b).map(x => x.k))];
  for (let i = a; i < S.length - b; i++) S[i].k = mid.slice();
  const syl = chars.map((ch, i) => ({ch, k: [...new Set(S.filter(x => x.i === i).flatMap(x => x.k))].sort((p, q) => p - q)}));
  const out = [];
  syl.forEach(y => {
    const c = y.k.length === 1 ? PCLS(ms[y.k[0]][1]) : y.k.length ? "x" : "s", key = y.k.join(",");
    const last = out[out.length - 1];
    if (last && last.key === key && (c !== "x" || last.c === "x")) last.tx += y.ch; else out.push({tx: y.ch, c, key, ms: y.k.map(k => ms[k])});
  });
  return out;
}
// unmelted view of a word whose pieces blend: stem + ending in their whole forms, and how they fuse
const FUSE = {"ㅣㅓ":"ㅕ","ㅗㅏ":"ㅘ","ㅜㅓ":"ㅝ","ㅚㅓ":"ㅙ","ㅏㅏ":"ㅏ","ㅓㅓ":"ㅓ","ㅐㅓ":"ㅐ","ㅔㅓ":"ㅔ","ㅕㅓ":"ㅕ","ㅡㅓ":"ㅓ","ㅡㅏ":"ㅏ","ㅏㅕ":"ㅐ","ㅣㅔ":"ㅖ","ㅣㅑ":"ㅑ","ㅣㅕ":"ㅕ"};
const FUSEWHY = {"ㅣㅓ":"ㅣ and ㅓ glide into ㅕ","ㅗㅏ":"ㅗ and ㅏ glide into ㅘ","ㅜㅓ":"ㅜ and ㅓ glide into ㅝ","ㅚㅓ":"ㅚ and ㅓ glide into ㅙ",
  "ㅏㅏ":"the two ㅏ sounds merge","ㅓㅓ":"the two ㅓ sounds merge","ㅐㅓ":"ㅓ disappears after ㅐ","ㅔㅓ":"ㅓ disappears after ㅔ","ㅕㅓ":"ㅓ disappears after ㅕ",
  "ㅡㅓ":"ㅡ drops out","ㅡㅏ":"ㅡ drops out","ㅏㅕ":"하 and 여 always fuse into 해"};
const lastV = w => { const c = [...w].filter(HG.isSyl).pop(); return c ? HG.split(c)[1] : ""; };
function unmelt(t) {
  const ps = wparts(t); if (!ps.some(p => p.c === "x")) return null;
  const ms = (t.m || []).filter(m => !/^S/.test(m[1]));
  const isE = m => /^(E|J|VCP)/.test(m[1]);
  let k0 = ms.length; while (k0 > 0 && isE(ms[k0 - 1])) k0--;
  if (k0 < 1 || k0 >= ms.length) return null;
  const stem = ms.slice(0, k0).map(m => m[0]).join(""), ends = ms.slice(k0), tags = ends.map(m => m[1]).join(" ");
  const sy = [...stem].filter(HG.isSyl), sv = lastV(stem) === "ㅡ" && sy.length > 1 ? HG.split(sy[sy.length - 2])[1] : lastV(stem), hada = /하$/.test(stem), z = t.z;
  let end = ends.map(m => m[0]).join("").replace(/^[ㄴㄹㅂㅁ]/, c => ({"ㄴ": "ᆫ", "ㄹ": "ᆯ", "ㅂ": "ᆸ", "ㅁ": "ᆷ"})[c]), note = "", cls = PCLS(ends[0][1]);
  const sLast = [...stem].pop(), [c0, v0, f0] = HG.isSyl(sLast) ? HG.split(sLast) : ["", "", ""];
  if (/^VCP/.test(ends[0][1])) {            // the copula 이: 이에요, 이야, 이요, 이었어요 ...
    end = end.replace(/^이예요/, "이에요");
    const short = end.replace(/^이에/, "예").replace(/^이었/, "였").replace(/^이(?=[야요])/, "");
    if (z === stem + short) note = `After a vowel, ${end} shortens to ${short}.`;
    cls = "e";
  } else if (/^[ᆫᆯᆸᆷ]/.test(end)) {       // an ending letter that tucks under the last block
    const j = FIN_J[end[0]] || {"ᆷ": "ㅁ"}[end[0]], shown = "-" + j + end.slice(1);
    const fused = HG.isSyl(sLast) && !f0 ? HG.join(c0, v0, j) : "";
    if (/^J/.test(ends[0][1])) {            // 이거 + 는 → 이건, 나 + 를 → 날
      const full = {"ㄴ": "는", "ㄹ": "를"}[j] || shown;
      if (fused && z === stem.slice(0, -1) + fused + end.slice(1)) note = `${stem}${full} shortens to ${z}: ${full} becomes ${j} and tucks under ${sLast}.`;
      end = full;
    } else {
      if (f0 === "ㄹ" && j === "ㄴ" && z.startsWith(stem.slice(0, -1) + HG.join(c0, v0, "ㄴ"))) note = `The stem's ㄹ drops before ㄴ, and ㄴ tucks under in its place: ${sLast} → ${HG.join(c0, v0, "ㄴ")}.`;
      else if (f0 === "ㅎ" && j === "ㄴ") note = `ㅎ at the end of the stem drops, and ㄴ tucks under in its place.`;
      else if (fused && z.startsWith(stem.slice(0, -1) + fused)) note = `The ending's ${j} tucks under ${sLast} as its bottom letter: ${sLast} + ${j} → ${fused}.`;
      end = shown;
    }
  } else if (/^J/.test(ends[0][1])) {       // particles that shorten a word: 저의 → 제, 누구가 → 누가
    const S = {"저의": "제", "나의": "내", "너의": "네", "누구가": "누가", "이것이": "이게", "그것이": "그게", "저것이": "저게", "이것으로": "이걸로", "그것으로": "그걸로", "저것으로": "저걸로", "이것을": "이걸", "그것을": "그걸"}[stem + end];
    if (S && z.startsWith(S)) note = `${stem}${end} shortens to ${S}.`;
  } else {                                   // verb endings that start with 어/었
    if (/^시어요$/.test(end)) end = "세요";
    else if (/^[어었]/.test(end)) {
      const ah = hada ? "여" : /[ㅏㅗ]/.test(sv) && (f0 !== "ㅂ" || /^(돕|곱)$/.test(sLast)) ? "아" : "어";
      if (ah !== "어") end = end.replace(/^어/, ah).replace(/^었/, ah === "여" ? "였" : "았");
    }
    const e1 = [...end][0], [, ev, ef] = HG.isSyl(e1) ? HG.split(e1) : ["", "", ""];
    const key = v0 + ev, fv = FUSE[key];
    if (!f0 && HG.isSyl(e1) && HG.split(e1)[0] === "ㅇ" && fv) {
      const fused = HG.join(c0, fv, ef);
      if (z === stem.slice(0, -1) + fused + [...end].slice(1).join("")) note = `${sLast} + ${e1} → ${fused}: ${FUSEWHY[key]}.`;
    }
    if (!note && /^시었/.test(end) && z.includes("셨")) note = "시 + 었 → 셨: ㅣ and ㅓ glide into ㅕ.";
    if (!note) {
      if (/르$/.test(stem) && /[ㄹ]/.test(jamOf(z).join(""))) note = "르 verbs drop ㅡ and add an extra ㄹ before 어 or 아.";
      else if (f0 === "ㅂ") note = "ㅂ at the end of this stem turns into 우 before 어.";
      else if (f0 === "ㅎ" && /^[어아]/.test(end)) note = "ㅎ at the end of this stem drops, and the vowels blend into ㅐ.";
      else if (f0 === "ㅎ" && /^은/.test(end)) note = "ㅎ at the end of this stem drops, and 은 shrinks to ㄴ under the block.";
      else if (f0 === "ㄷ") note = "ㄷ at the end of this stem turns into ㄹ before a vowel.";
      else if (f0 === "ㄹ" && /^세|^셨/.test(end)) note = "ㄹ at the end of the stem drops before ㅅ.";
      else if (f0 === "ㅅ") note = "ㅅ at the end of this stem drops before a vowel.";
    }
  }
  return {stem, end, cls, note, z};
}
function unmeltHtml(t) {
  const u = unmelt(t); if (!u) return "";
  const rz = x => romOf(x.replace(/^-/, "")).replace(/^/, /^-/.test(x) ? "-" : "");
  return `<div class="ins-sec unm"><p class="eyebrow">Unmelted</p><p class="unm-f" lang="ko"><span class="wp s">${esc(u.stem)}</span><span class="plus">+</span><span class="wp ${u.cls}">${esc(u.end)}</span><span class="arr" aria-hidden="true">→</span><b>${wpHtml(t)}</b></p><span class="rz" aria-hidden="true">${esc(rz(u.stem))} + ${esc(rz(u.end))} → ${esc(romOf(t.z))}</span>${u.note ? `<p class="wpnote">${esc(u.note)}</p>` : ""}</div>`;
}
const wpHtml = t => wparts(t).map(p => `<span class="wp ${p.c}">${esc(p.tx)}</span>`).join("");
function tokenHtml(t, si, ti) {
  return `<span class="gp">${t.l ? `<span class="tk pu" aria-hidden="true"><i> </i><b>${esc(t.l)}</b><em> </em></span>` : ""}<span class="tk${t.k ? " k" : ""}" role="button" tabindex="0" data-w="${si}.${ti}" aria-label="${esc(t.z)}, ${esc(t.g)}"><i>${esc(t.r)}</i><b lang="ko">${wpHtml(t)}</b><em>${esc(t.g)}</em></span>${t.p ? `<span class="tk pu" aria-hidden="true"><i> </i><b>${esc(t.p)}</b><em> </em></span>` : ""}</span>`;
}
function renderStory() {
  document.title = `${S.title} · effrtlss / korean`;
  $("lvl").textContent = S.level;
  const same = IDX.filter(e => e.track === S.track), i = same.findIndex(e => e.id === S.id), nx = i >= 0 && i < same.length - 1 ? same[i + 1] : IDX[IDX.findIndex(e => e.id === S.id) + 1];
  const blocks = S.sentences.flatMap(x => x.t).reduce((a, t) => a + HG.blocks(t.z).length, 0);
  $("story").innerHTML = `
    <p class="meta"><span class="pill">${esc(S.level)} · ${esc(S.track)}</span><span>~${esc(S.minutes)} min read</span><span>${S.words} words · ${(S.vocab || []).length} unique · ${blocks} syllable blocks</span><span>${S.onList === 100 ? `Every word on the ${esc(S.level)} list` : ""}</span></p>
    <p class="hint">· Tap any word to see its letters, how it's said, its parts and its Hanja roots. Underlined words are the story's key words.</p>
    <p class="wplegend" aria-hidden="true"><span class="wp s">stem</span><span class="wp e">ending</span><span class="wp p">particle</span><span class="wp x">blended</span></p>
    <h2 lang="ko">${esc(S.title)}</h2>${RZ(S.title)}<p class="en-t">${esc(S.en)}</p>
    <p class="sum">${esc(S.summary)}</p>
    <ol class="sens" id="sens">${S.sentences.map((s, si, all) => `<li class="sen">
      <button type="button" class="sp" data-sen="${si}" aria-label="Listen to sentence ${si + 1}">${SAY}</button>
      <div class="lrow"><span class="num">${si + 1}</span><button type="button" class="lk mini" data-sen="${si}">${AGAIN}Replay</button><button type="button" class="lk mini" data-peek="${si}" aria-pressed="false">Peek</button></div>
      <div class="zl" lang="ko">${s.t.map((t, ti) => tokenHtml(t, si, ti)).join("")}</div>
      <p class="rtr">${enHtml(s.en, all.findIndex(x => x.en.includes("[")) === si)}</p></li>`).join("")}</ol>
    ${nx ? `<a class="nexttrack" href="#${esc(nx.id)}"><span>Next story</span><b lang="ko">${esc(nx.title)}</b>${RZ(nx.title)}<i>${esc(nx.en)} · ${esc(nx.level)}</i></a>` : ""}`;
  newSet(); lexicon(); paint(); mark(); ladderLine();
  setState(S.id, "reading");
}
document.addEventListener("click", ev => {
  const pk = ev.target.closest("[data-peek]"); if (pk) { const li = pk.closest(".sen"); li.classList.toggle("peek"); pk.setAttribute("aria-pressed", li.classList.contains("peek")); peeks++; return; }
  const b = ev.target.closest("[data-sen]"); if (b) { const n = +b.dataset.sen; if (cur === n && speaking) pauseAll(); else if (cur === n && paused) resume(); else playSen(n, false); return; }
  const t = ev.target.closest("[data-w]"); if (t) { const [si, ti] = t.dataset.w.split(".").map(Number); fromStory(si, ti); return; }
  const rf = ev.target.closest("[data-readfrom]"); if (rf) { const [si, ti] = rf.dataset.readfrom.split(".").map(Number); shut(); playSen(si, true, spans(si)[ti][0]); follow(); return; }
  const tw = ev.target.closest("[data-tts]"); if (tw) { ev.preventDefault(); if (speaking) pauseAll(); sayText(tw.dataset.tts, +(tw.dataset.rate || set.rate || 0.75) || 0.75); return; }
  const sv = ev.target.closest("[data-save]"); if (sv) { ev.preventDefault(); ev.stopPropagation(); toggleSave({w: sv.dataset.save, id: +(sv.dataset.id || 0), en: sv.dataset.en || "", r: sv.dataset.r || ""}); return; }
  const de = ev.target.closest("[data-entry]"); if (de) { ev.preventDefault(); inspectEntry(+de.dataset.entry, true); return; }
  const gk = ev.target.closest("[data-gk]"); if (gk) { const box = gk.closest(".ins-parts").querySelector(".gnote"); const g = KGRAMMAR[gk.dataset.gk]; if (box && g) { box.hidden = false; box.innerHTML = grammarNote(g) + `<a class="gopen" href="#grammar-${esc(gk.dataset.gk)}">Open the grammar card ›</a>`; } return; }
  const lt = ev.target.closest("[data-letter]"); if (lt) { ev.preventDefault(); inspectLetter(lt.dataset.letter, true); return; }
});
document.addEventListener("keydown", ev => {
  if ((ev.key === "Enter" || ev.key === " ") && ev.target.matches && ev.target.matches("[data-w],[data-lx]")) { ev.preventDefault(); ev.target.click(); }
  if (ev.key === "Escape" && !$("sheet").hidden) shut();
});
let peeks = 0;

/* ---------------------------------------------- the Word Inspector */
let ihist = [];
function openSheet(title, html) { $("sh-h").textContent = title; $("sh-body").innerHTML = html; $("sheet").hidden = false; root.classList.add("sh-open"); $("sh-body").scrollTop = 0; $("sheet").querySelector(".sh-box").scrollTop = 0; }
function shut() { $("sheet").hidden = true; root.classList.remove("sh-open"); ihist = []; document.querySelectorAll(".tk.cur").forEach(x => x.classList.remove("cur")); }
$("sh-x").addEventListener("click", shut);
$("sheet").addEventListener("click", ev => { if (ev.target === $("sheet")) shut(); const bk = ev.target.closest("[data-back]"); if (bk) { ihist.pop(); const prev = ihist.pop(); if (prev) prev(); } });
const backBtn = () => ihist.length > 1 ? `<button type="button" class="lk mini" data-back>‹ Back</button>` : "";
function sajaHtml(e) {
  const k = KIND(e); if (!k) return "";
  if (k !== "사자성어") return `<div class="ins-sec"><p class="eyebrow">Kind of saying</p><p class="kind"><b lang="ko">${k}</b> ${k === "속담" ? "a proverb in plain Korean" : "an idiomatic phrase: the meaning isn't the sum of the words"}</p></div>`;
  const [zh, cy, ce] = IDM.saja[e.id];
  return `<div class="ins-sec"><p class="eyebrow">Kind of saying</p><p class="kind"><b lang="ko">사자성어</b> a four-character idiom written with Hanja</p>
    ${ce ? `<p class="kind">In Chinese it's the chengyu <b lang="zh-Hans">${esc(zh)}</b>.</p>` : `<p class="kind">A Korean saying: Chinese doesn't use it as a chengyu.</p>`}
    ${cy ? `<p class="cylinks"><a class="lk" href="https://effrtlss.one/chengyu/${encodeURIComponent(zh)}/" target="_blank" rel="noopener">Open in Explore Chengyu ›</a><a class="lk" href="${esc(ZH)}#dict/${encodeURIComponent(zh)}" target="_blank" rel="noopener">Open in effrtlss / mandarin ›</a></p>` : ""}</div>`;
}
function grammarNote(g) { return `<b>${esc(g.t)}</b> <i>${esc(g.n)}</i><p>${esc(g.e)}</p>${(g.x || []).map(([k, e]) => `<p class="gx"><span lang="ko">${esc(k)}</span>${RZ(k)} ${esc(e)}</p>`).join("")}`; }
function blocksHtml(word) {
  const bl = HG.blocks(word); if (!bl.length) return "";
  return `<div class="ins-blocks">${bl.map(b => `<div class="blk"><b lang="ko" data-tts="${esc(b.ch)}" role="button" tabindex="0">${esc(b.ch)}</b><span class="eq">=</span>${b.parts.map((p, i) => `${i ? `<span class="plus">+</span>` : ""}<button type="button" class="jm${i === 0 ? " c" : i === 1 ? " v" : " f"}" data-letter="${esc(p)}"><span lang="ko">${esc(p)}</span><i>${esc((HG.LETTERS[p] || ["", ""])[1])}</i></button>`).join("")}</div>`).join("")}</div>`;
}
function saidHtml(word, said, rules) {
  const same = !said || said === word, show = same ? word : said;
  const head = `<p class="ins-said"><b lang="ko" data-tts="${esc(word)}" data-rate="0.5" role="button" tabindex="0">[${esc(show)}]</b><span class="sr">${esc(HG.rom(word))}</span><button type="button" class="lk mini" data-tts="${esc(word)}" data-rate="0.4">${SAY}Slowly</button></p>`;
  if (same) return head + `<p class="rule">No sound changes here: every block is read just as its letters spell it, so what you see is what you say.</p>`;
  return head + (rules || []).map(r => HG.RULES[r] ? `<p class="rule"><b>${esc(HG.RULES[r][0])}</b> ${esc(HG.RULES[r][1])}</p>` : "").join("");
}
function hanjaHtml(o, selfId) {
  const cs = hanjaOf(o), HJ = HANJA || HJP; if (!cs.length || !HJ) return "";
  return `<div class="ins-sec"><p class="eyebrow">Hanja roots · ${esc(o)}</p>${cs.map(c => { const h = HJ[c] || ["", c, []];
    const kin = !DICT && PKIN[c] ? PKIN[c].filter(i => i !== selfId).slice(0, 8).map(i => BYID.get(i)).filter(Boolean) : !DICT ? [] : DICT.filter(e => e.id !== selfId && e.o && e.o.includes(c) && e.lv >= 0 && e.lv <= 6).sort((a, b) => lvOf(a) - lvOf(b) || (a.rank || 9e9) - (b.rank || 9e9)).slice(0, 8);
    return `<div class="hj"><a class="hjc" href="${esc(ZH)}#dict/${encodeURIComponent(h[1] || c)}" target="_blank" rel="noopener" lang="zh-Hant" title="Open in effrtlss / mandarin">${esc(c)}</a>
      <div class="hjt"><p><b lang="ko">${esc(h[0] || "")}</b>${h[2] && h[2][0] ? ` <span class="hjen">${esc(h[2][0][1].split(";")[0])}</span>` : ""}</p>
      <p class="hjz">Chinese: <span lang="zh-Hans">${esc(h[1])}</span> ${(h[2] || []).slice(0, 2).map(r => `<i>${esc(pinyin(r[0]))}</i> ${esc(r[1].split(";").slice(0, 2).join(";"))}`).join(" · ")} · <a href="${esc(ZH)}#dict/${encodeURIComponent(h[1] || c)}" target="_blank" rel="noopener">open in effrtlss / mandarin ›</a></p>
      ${kin.length ? `<p class="hjk">Also in ${kin.map(e => `<button type="button" class="chip" data-entry="${e.id}"><span lang="ko">${esc(e.w)}</span><i>${esc(e.o)}</i></button>`).join("")}</p>` : ""}</div></div>`; }).join("")}</div>`;
}
const TONE = {a: "āáǎàa", e: "ēéěèe", i: "īíǐìi", o: "ōóǒòo", u: "ūúǔùu", "ü": "ǖǘǚǜü"};
function pinyin(s) { return String(s || "").split(" ").map(sy => { const m = sy.match(/^([a-zü:]+)([1-5])$/i); if (!m) return sy; let b = m[1].replace(/u:/g, "ü"); const t = +m[2] - 1;
  const v = /a|e/.test(b) ? b.match(/a|e/)[0] : /ou/.test(b) ? "o" : [...b].reverse().find(c => TONE[c]); return v ? b.replace(v, TONE[v][t]) : b; }).join(""); }
function sensesHtml(d, e) {
  if (!d) return "";
  const romOnly = x => !x || x === "(no equivalent expression)" || (e && (e.lv === -1 || x.replace(/[^a-z]/g, "") === foldR(e.rom)));   // the dictionary gives some words only their romanization
  return `<ol class="ins-senses">${d.s.slice(0, 6).map(s => `<li>${!romOnly(s[0]) ? `<b>${esc(s[0])}</b> ` : ""}<span>${esc(s[1] || "")}</span>${s[2] ? `<p class="ko" lang="ko">${esc(s[2])}</p>` : ""}${(s[3] || []).slice(0, 1).map(x => `<p class="ex" lang="ko"><button type="button" class="lnk" data-tts="${esc(x)}" aria-label="Listen">${SAY}</button>${esc(x)}</p>`).join("")}</li>`).join("")}</ol>`;
}
function entryHead(e, extra) {
  return `<div class="ins-head"><b class="ins-w" lang="ko">${esc(e.w)}</b>${e.h ? `<sup>${e.h}</sup>` : ""}<span class="ins-r">${esc(e.rom || HG.rom(e.w))}</span>
    <span class="ins-meta"><span class="lv">${esc(LVNAME(lvOf(e)))}</span>${POS_EN[e.p] ? ` · ${esc(POS_EN[e.p])}` : ""}${e.rank ? ` · ${esc(ordinal(e.rank))} most spoken` : ""}</span></div>
    <div class="cyt"><button type="button" class="lk say" data-tts="${esc(e.w.replace(/[-^]/g, ""))}">${SAY}Listen</button><button type="button" class="lk save" data-save="${esc(e.w)}" data-id="${e.id}" data-en="${esc(e.en)}" aria-pressed="${isSaved(e.w)}">${STAR}Save</button>${extra || ""}${backBtn()}</div>`;
}
const ordinal = n => { const t = n % 100, u = n % 10; return n.toLocaleString("en-US") + (t >= 11 && t <= 13 ? "th" : u === 1 ? "st" : u === 2 ? "nd" : u === 3 ? "rd" : "th"); };
async function fromStory(si, ti) {
  const t = S.sentences[si].t[ti];
  document.querySelectorAll(".tk.cur").forEach(x => x.classList.remove("cur"));
  const el = document.querySelector(`[data-w="${si}.${ti}"]`); if (el) el.classList.add("cur");
  ihist = [];
  const show = async () => {
    ihist.push(show);
    if (!BYID.size) await Promise.all([loadDict(), loadHanja()]);
    const head = t.m.find(m => m[2]) || null, e = head ? BYID.get(head[2]) : null; if (e) noteLook(e.w);
    const name = t.m.find(m => m[1] === "N" && !m[2] && S.names && S.names[m[0]]);
    const blends = wparts(t).filter(p => p.c === "x"), wpc = m => PCLS(m[1]);
    const mms = t.m.filter(m => !/^S/.test(m[1]));
    const endForm = (m, k) => { const pv = mms[k - 1]; if (!pv || /^(E|J|VCP)/.test(pv[1]) || !/^E/.test(m[1]) || !/^[어었]/.test(m[0])) return m[0];
      const ls = [...pv[0]].filter(HG.isSyl), sl = ls[ls.length - 1]; if (!sl) return m[0]; const [, v, f] = HG.split(sl);
      const vv = v === "ㅡ" && ls.length > 1 ? HG.split(ls[ls.length - 2])[1] : v;
      const ah = /하$/.test(pv[0]) ? "여" : /[ㅏㅗ]/.test(vv) && (f !== "ㅂ" || /^(돕|곱)$/.test(sl)) ? "아" : "";
      return ah ? m[0].replace(/^어/, ah).replace(/^었/, ah === "여" ? "였" : "았") : m[0]; };
    const parts = mms.map((m, k) => [endForm(m, k), ...m.slice(1)]).map(m => m[3] ? `<button type="button" class="part g c-${wpc(m)}" data-gk="${esc(m[3])}"><span lang="ko">${esc(m[0].replace(/[ᆫᆯᆸ]/g, c => ({"ᆫ": "-ㄴ", "ᆯ": "-ㄹ", "ᆸ": "-ㅂ"})[c]))}</span><i>${esc((KGRAMMAR[m[3]] || {}).n || "ending")}</i></button>`
      : m[2] ? `<button type="button" class="part w c-${wpc(m)}" data-entry="${m[2]}"><span lang="ko">${esc(m[4])}</span><i>${esc((BYID.get(m[2]) || {}).en || "")}</i></button>`
      : `<span class="part w c-${wpc(m)}"><span lang="ko">${esc(m[0])}</span><i>${esc(S.names && S.names[m[0]] || "")}</i></span>`).join(`<span class="plus">+</span>`);
    const d = e ? (await loadDetail(e.id))[e.id] : null;
    openSheet("Word Inspector", `
      <div class="ins-head"><b class="ins-w" lang="ko">${esc(t.z)}</b><span class="ins-r">${esc(t.r)}</span><span class="ins-meta">${esc(t.g)}</span></div>
      <div class="cyt"><button type="button" class="lk say" data-tts="${esc(t.z)}">${SAY}Listen</button>${e ? `<button type="button" class="lk save" data-save="${esc(e.w)}" data-id="${e.id}" data-en="${esc(e.en)}" aria-pressed="${isSaved(e.w)}">${STAR}Save</button>` : ""}<button type="button" class="lk" data-readfrom="${si}.${ti}">${PLAY}Read from here</button></div>
      ${unmeltHtml(t)}
      <div class="ins-sec ins-parts"><p class="eyebrow">How it's built</p><div class="parts">${parts}</div>${blends.length && !unmelt(t) ? `<p class="wpnote">${blends.map(p => `<b lang="ko">${esc(p.tx)}</b> = <span lang="ko">${esc(p.ms.map(m => m[0].replace(/[ᆨᆫᆯᆷᆸᆻᆼ]/g, c => "-" + FIN_J[c])).join(" + "))}</span>`).join("; ")}: these pieces melt together when spoken.</p>` : ""}<div class="gnote" hidden></div></div>
      <div class="ins-sec"><p class="eyebrow">Letters</p>${blocksHtml(t.z)}</div>
      <div class="ins-sec"><p class="eyebrow">How it's said</p>${saidHtml(t.z, t.s, t.ru)}</div>
      ${e ? hanjaHtml(e.o, e.id) : ""}
      ${e ? `<div class="ins-sec"><p class="eyebrow">In the dictionary</p>${entryHead(e)}${sensesHtml(d, e)}</div>` : name ? `<div class="ins-sec"><p class="eyebrow">Name</p><p>${esc(S.names[name[0]])}</p></div>` : ""}
      <div class="ins-sec"><p class="eyebrow">In the story</p><p class="insen" lang="ko">${S.sentences[si].t.map((x, i) => i === ti ? `<mark>${esc(tokText(x))}</mark>` : esc(tokText(x))).join(" ")}</p><p class="rtr2">${enHtml(S.sentences[si].en)}</p></div>`);
  };
  show();
}
async function inspectEntry(id, push) {
  if (!BYID.has(id)) await Promise.all([loadDict(), loadHanja()]);
  const e = BYID.get(id); if (!e) return; noteLook(e.w);
  if (!push) ihist = [];
  const show = async () => {
    ihist.push(show);
    const d = (await loadDetail(id))[id];
    const word = e.w.replace(/[-^]/g, "");
    const p = HG.pronounce(word), said = e.said || p.said, rules = said === p.said ? p.rules : [];
    const inStories = IDX.filter(x => x.vocab && x.vocab.includes(id));
    openSheet("Word Inspector", `${entryHead(e)}
      <div class="ins-sec">${sensesHtml(d, e)}</div>
      ${HG.blocks(word).length ? `<div class="ins-sec"><p class="eyebrow">Letters</p>${blocksHtml(word)}</div>` : ""}
      ${HG.blocks(word).length && e.lv !== -1 ? `<div class="ins-sec"><p class="eyebrow">How it's said</p>${saidHtml(word, said, rules)}${said !== p.said && p.said !== word ? `<p class="rule">The dictionary gives this word's own pronunciation.</p>` : ""}</div>` : ""}
      ${sajaHtml(e)}
      ${hanjaHtml(e.o, e.id)}
      ${inStories.length ? `<div class="ins-sec"><p class="eyebrow">In the stories</p><ul class="ins-stl">${inStories.map(x => `<li><a href="#${esc(x.id)}" data-close><span lang="ko">${esc(x.title)}</span><i>${esc(x.level)}</i></a></li>`).join("")}</ul></div>` : ""}
      ${d && d.cat ? `<p class="dnote">Topic: <span lang="ko">${esc(d.cat)}</span></p>` : ""}`);
  };
  show();
}
$("sheet").addEventListener("click", ev => { if (ev.target.closest("[data-close]")) shut(); });
function inspectLetter(L, push) {
  if (!push) ihist = [];
  const show = () => {
    ihist.push(show);
    const info = HG.LETTERS[L] || ["", "", ""], isV = HG.JUNG.includes(L);
    const ex = isV ? HG.join("ㅇ", L, "") : HG.CHO.includes(L) ? HG.join(L, "ㅏ", "") : L;
    openSheet("Letter", `<div class="ins-head"><b class="ins-w big" lang="ko">${esc(L)}</b><span class="ins-r">${esc(info[1])}</span><span class="ins-meta">${isV ? "vowel" : "consonant"} · its name is <span lang="ko">${esc(info[0])}</span></span></div>
      <div class="cyt"><button type="button" class="lk say" data-tts="${esc(info[0])}" data-rate="0.6">${SAY}Hear its name</button><a class="lk" href="#write-${KSTROKES.ORDER.indexOf(L) + 1}" data-close>Write it</a>${backBtn()}</div>
      <p>${esc(info[2])}.</p><div class="lw-demo" id="lw-demo"></div>`);
    demo($("lw-demo"), L, {loop: true});
  };
  show();
}

/* ---------------------------------------------- strokes: watch and trace */
const SVGNS = "http://www.w3.org/2000/svg";
function letterSvg(L, cls, strokes) {
  const st = strokes || KSTROKES.B[L] || [];
  return `<svg class="lsvg ${cls || ""}" viewBox="0 0 100 100" aria-label="${esc(L)}"><g class="guide"><line x1="50" y1="0" x2="50" y2="100"/><line x1="0" y1="50" x2="100" y2="50"/></g><g class="model">${st.map(s => `<path d="${KSTROKES.d(s)}"/>`).join("")}</g><g class="ink"></g><g class="nums"></g></svg>`;
}
function demo(box, L, o) {
  o = o || {}; if (!box) return;
  const st = o.strokes || KSTROKES.B[L] || [];
  box.innerHTML = letterSvg(L, "demo", st) + `<p class="lw-cap">${st.length} ${st.length === 1 ? "stroke" : "strokes"} · <button type="button" class="lnk" data-replay>Watch again</button></p>`;
  const svg = box.querySelector("svg"), ink = svg.querySelector(".ink");
  svg.querySelector(".model").classList.add("faint");
  let gen = (box._gen || 0) + 1; box._gen = gen;
  const run = () => {
    gen = ++box._gen; ink.innerHTML = ""; svg.querySelector(".nums").innerHTML = "";
    let i = 0;
    const one = () => {
      if (gen !== box._gen || !document.body.contains(svg)) return;
      if (i >= st.length) { if (o.loop) setTimeout(() => { if (gen === box._gen) run(); }, 1600); return; }
      const p = document.createElementNS(SVGNS, "path"); p.setAttribute("d", KSTROKES.d(st[i])); ink.appendChild(p);
      const L2 = KSTROKES.len(st[i]); p.style.strokeDasharray = L2; p.style.strokeDashoffset = L2;
      const n = document.createElementNS(SVGNS, "text"); n.setAttribute("x", st[i][0][0] - 6); n.setAttribute("y", st[i][0][1] - 3); n.textContent = i + 1; svg.querySelector(".nums").appendChild(n);
      p.getBoundingClientRect(); p.style.transition = `stroke-dashoffset ${Math.max(.35, L2 / 140)}s ease-in-out`; p.style.strokeDashoffset = 0;
      i++; setTimeout(one, Math.max(350, L2 / 140 * 1000) + 220);
    };
    one();
  };
  box.querySelector("[data-replay]").addEventListener("click", run);
  run();
}
/* tracing: the learner draws each stroke in order; judge() compares it with the model stroke */
function tracer(box, L, how, done, strokes, onMiss) {
  const st = strokes || KSTROKES.B[L] || [];
  box.innerHTML = letterSvg(L, "trace " + how, st);
  const svg = box.querySelector("svg"), ink = svg.querySelector(".ink"), model = svg.querySelector(".model");
  if (how === "memory") model.classList.add("hide"); else if (how === "hints") model.classList.add("hide"); else model.classList.add("faint");
  let k = 0, pts = null, path = null, misses = 0, total = 0, helped = false;
  const allow = st.length > 6 ? 3 : 2, hintAt = how === "memory" ? 3 : 2;   // From memory: a hint, or more than a couple of misses, means written with help
  const toBox = ev => { const r = svg.getBoundingClientRect(); return [(ev.clientX - r.left) / r.width * 100, (ev.clientY - r.top) / r.height * 100]; };
  const hint = () => { svg.querySelector(".nums").innerHTML = ""; if (k >= st.length) return; const s = st[k]; const c = document.createElementNS(SVGNS, "circle"); c.setAttribute("cx", s[0][0]); c.setAttribute("cy", s[0][1]); c.setAttribute("r", 4); c.setAttribute("class", "hintdot"); svg.querySelector(".nums").appendChild(c); };
  if (how === "trace") hint();
  const msg = m => { const p = box.parentElement.querySelector(".wmsg"); if (p) p.textContent = m; };
  svg.addEventListener("pointerdown", ev => { if (k >= st.length) return; ev.preventDefault(); pts = [toBox(ev)]; path = document.createElementNS(SVGNS, "path"); path.setAttribute("class", "user"); ink.appendChild(path); try { svg.setPointerCapture(ev.pointerId); } catch {} });
  svg.addEventListener("pointermove", ev => { if (!pts) return; pts.push(toBox(ev)); path.setAttribute("d", KSTROKES.d(pts.map(p => p.map(v => +v.toFixed(1))))); });
  const up = () => {
    if (!pts) return; const v = KSTROKES.judge(pts, st[k], (how === "memory" ? 17 : 15) * (strokes ? 0.85 : 1)); pts = null;
    if (v === "ok") { path.setAttribute("d", KSTROKES.d(st[k])); path.setAttribute("class", "good"); k++; misses = 0; msg(k < st.length ? `Stroke ${k} of ${st.length}. Next one.` : "");
      if (how !== "memory") hint(); if (k >= st.length) { svg.querySelector(".nums").innerHTML = ""; if (how === "memory") touchDay(); done && done(!helped && total <= allow); } }
    else { path.remove(); misses++; total++; onMiss && onMiss(misses); msg(v === "reversed" ? "Right place, other direction: start from the other end." : "Not quite. Try that stroke again."); if (misses >= hintAt && how !== "trace") { helped = true; hint(); model.classList.add("faint"); model.classList.remove("hide"); } }
  };
  svg.addEventListener("pointerup", up); svg.addEventListener("pointercancel", up); svg.addEventListener("pointerleave", up);
}

/* ---------------------------------------------- Hangul course */
const CDONE = jget("ko-course", {});
function taughtUpTo(i) { return new Set(KCOURSE.slice(0, i + 1).flatMap(L => [...L.letters])); }
function hangulIndex() {
  document.title = "Hangul from zero · effrtlss / korean"; $("lvl").textContent = "Hangul";
  const n = KCOURSE.filter(L => CDONE[L.id]).length, nextL = KCOURSE.find(L => !CDONE[L.id]) || KCOURSE[0];
  $("hangul").innerHTML = `<div class="libhead"><div><p class="eyebrow">Start here</p><h2 id="hangul-h" class="libh">Hangul from zero</h2></div><span class="libn">${n} of ${KCOURSE.length} lessons done</span></div>
    <p class="lead">Korean's alphabet, Hangul, has 40 letters, and most people learn to read it in a few sittings. Each lesson adds a few letters, then gives you real words made only of letters you know. After lesson 10 you can read the first stories.</p>
    <a class="startbtn" href="#hangul-${nextL.id}">${n ? "Continue with" : "Begin with"} lesson ${KCOURSE.indexOf(nextL) + 1}: ${esc(nextL.title)} ›</a>
    <ol class="clist">${KCOURSE.map((L, i) => `<li><a class="card lesson${CDONE[L.id] ? " done stamped" : ""}" href="#hangul-${L.id}">${CDONE[L.id] ? CHOP("완", "cchop") : ""}<span class="ctop"><span class="pill">Lesson ${i + 1}</span>${CDONE[L.id] ? `<span class="stt done">Done</span>` : ""}</span><b lang="ko">${esc(L.letters ? [...L.letters].join(" ") : i === 8 ? "책 · 밥 · 강" : "학교 [학꾜]")}</b><i>${esc(L.title)}</i></a></li>`).join("")}</ol>
    <p class="listnote">Then: <a href="#stories">the stories</a>, starting with three Starter stories that use only 150 first words.</p>`;
}
let cq = null;
function lesson(id) {
  const i = KCOURSE.findIndex(L => L.id === id), L = KCOURSE[i]; if (!L) return hangulIndex();
  document.title = `${L.title} · effrtlss / korean`; $("lvl").textContent = `Lesson ${i + 1} of ${KCOURSE.length}`;
  const known = taughtUpTo(i);
  const cons = HG.CHO.filter(c => known.has(c)), vows = HG.JUNG.filter(v => known.has(v));
  const newCons = [...L.letters].filter(c => HG.CHO.includes(c)), newVows = [...L.letters].filter(v => HG.JUNG.includes(v));
  const gridC = i === 0 ? ["ㅇ"] : (newCons.length ? newCons : (newVows.includes("ㅑ") ? ["ㅇ", "ㄱ", "ㅅ", "ㅎ"] : ["ㅇ", "ㄱ", "ㅎ"]).filter(c => known.has(c))), gridV = newVows.length ? newVows : ["ㅏ", "ㅓ", "ㅗ", "ㅜ", "ㅡ", "ㅣ"], NOGRID = new Set(["햬", "홰", "훠"]);
  const lay = localStorage.getItem("ko-wlayer") === "li" ? "li" : set.ro ? "ro" : "ko";
  $("hangul").innerHTML = `<p class="crumb2"><a href="#hangul">‹ Hangul from zero</a></p>
    <div class="libhead"><div><p class="eyebrow">Lesson ${i + 1}</p><h2 id="hangul-h" class="libh">${esc(L.title)}</h2></div></div>
    <p class="lead">${esc(L.lead)}</p>
    ${L.letters ? `<div class="letters">${[...L.letters].map(c => { const info = HG.LETTERS[c] || ["", "", ""], isV = HG.JUNG.includes(c), ex = isV ? HG.join("ㅇ", c, "") : HG.join(c, "ㅏ", ""); return `<div class="lcard"><button type="button" class="lbig" data-letter="${esc(c)}" lang="ko" aria-label="${esc(c)}: tap for more">${esc(c)}</button><p class="lrom">${esc(info[1])}</p>${!isV && info[0] ? `<p class="lname">name <b lang="ko" data-tts="${esc(info[0])}" role="button" tabindex="0">${esc(info[0])}</b> ${RZ(info[0])}</p>` : ""}<p class="lhint">${esc(info[2])}</p><p class="lacts"><span class="lex">as in <b lang="ko">${esc(ex)}</b> ${RZ(ex)}</span><a class="lk mini" href="#write-${KSTROKES.ORDER.indexOf(c) + 1}">Write</a></p></div>`; }).join("")}</div>` : ""}
    <ul class="notes">${L.notes.map(n => `<li>${esc(n)}</li>`).join("")}</ul>
    ${L.letters && i < 8 ? `<div class="rbox"><p class="eyebrow">Build blocks</p><h3>Read the blocks</h3><p class="hint">Tall vowels sit to the right of the consonant; flat vowels sit underneath.</p>
      <table class="bgrid"><thead><tr><th></th>${gridV.map(v => `<th lang="ko">${esc(v)}</th>`).join("")}</tr></thead><tbody>${gridC.map(c => `<tr><th lang="ko">${esc(c)}</th>${gridV.map(v => { const b = HG.join(c, v, ""); if (NOGRID.has(b)) return `<td></td>`; return `<td><span class="bt" lang="ko">${esc(b)}<i>${esc(HG.romanize(b))}</i></span></td>`; }).join("")}</tr>`).join("")}</tbody></table></div>` : ""}
    <div class="rbox"><p class="eyebrow">Read these words</p><h3>Words you can read now</h3>
      <div class="rseg wl" role="group" aria-label="How much help"><button type="button" data-wl="ro" aria-pressed="${lay === "ro"}">With romanization</button><button type="button" data-wl="ko" aria-pressed="${lay === "ko"}">Hangul only</button><button type="button" data-wl="li" aria-pressed="${lay === "li"}">Listen first</button></div>
      <ul class="cwords wl-${esc(lay)}">${L.words.map(([w, en]) => { const p = HG.pronounce(w); return `<li><button type="button" class="cw" data-tts="${esc(w)}" data-rate="0.6"><b lang="ko">${esc(w)}</b><i>${esc(HG.rom(w))}</i>${p.said !== w ? `<span class="said" lang="ko">[${esc(p.said)}]</span>` : ""}<em>${esc(en)}</em></button><button type="button" class="lnk reveal" aria-label="Show">Show</button></li>`; }).join("")}</ul>
      <p class="hint">Tap a word to hear it. In Hangul only, tap Show to check yourself. In Listen first, hear it, say it, then Show.</p></div>
    <div class="rbox"><p class="eyebrow">Check yourself</p><h3>Six quick questions</h3><div id="cquiz"></div></div>
    <nav class="lnav">${i > 0 ? `<a class="lk" href="#hangul-${KCOURSE[i - 1].id}">‹ Lesson ${i}</a>` : ""}${i < KCOURSE.length - 1 ? `<a class="lk solid" href="#hangul-${KCOURSE[i + 1].id}">Lesson ${i + 2}: ${esc(KCOURSE[i + 1].title)} ›</a>` : `<a class="lk solid" href="#stories">On to the stories ›</a>`}</nav>`;
  $("hangul").querySelectorAll("[data-wl]").forEach(b => b.addEventListener("click", () => { localStorage.setItem("ko-wlayer", b.dataset.wl); if (b.dataset.wl !== "li") { set.ro = b.dataset.wl === "ro"; store.set("ko-ro", set.ro ? "1" : "0"); syncRom(); } lesson(id); }));
  $("hangul").querySelectorAll(".reveal").forEach(b => b.addEventListener("click", () => { b.closest("li").classList.toggle("shown"); }));
  courseQuiz(L, i);
}
function courseQuiz(L, i) {
  const words = L.words.map(x => x[0]), all = KCOURSE.slice(0, i + 1).flatMap(x => x.words);
  const blocksPool = [...new Set(all.flatMap(([w]) => [...w]))];
  const qs = [];
  shuffle(L.words).slice(0, 2).forEach(([w]) => { const opts = shuffle([w, ...shuffle(words.filter(x => x !== w)).slice(0, 3)]); qs.push({kind: "hear", say: w, q: "Listen. Which word is it?", a: opts, ok: opts.indexOf(w)}); });
  shuffle(L.words).slice(0, 2).forEach(([w]) => { const opts = shuffle([w, ...shuffle(words.filter(x => x !== w)).slice(0, 3)]).map(x => HG.rom(x)); qs.push({kind: "rom", show: w, q: "How is this word said?", a: opts, ok: opts.indexOf(HG.rom(w))}); });
  shuffle(L.words).slice(0, 2).forEach(([w, en]) => { const others = shuffle(all.filter(x => x[0] !== w)).slice(0, 3).map(x => x[1]); const opts = shuffle([en, ...others]); qs.push({kind: "mean", show: w, q: "What does it mean?", a: opts, ok: opts.indexOf(en)}); });
  let right = 0, answered = 0;
  const box = $("cquiz");
  box.innerHTML = qs.map((q, k) => `<div class="q" data-k="${k}"><p class="qt">${k + 1}. ${esc(q.q)} ${q.kind === "hear" ? `<button type="button" class="lk mini" data-tts="${esc(q.say)}" data-rate="0.6">${SAY}Play</button>` : `<b class="qw" lang="ko">${esc(q.show)}</b>`}</p>${q.a.map((a, j) => `<button type="button" class="opt" data-j="${j}"${q.kind === "hear" ? ` lang="ko"` : ""}>${esc(a)}</button>`).join("")}</div>`).join("") + `<p class="cres" id="cres"></p>`;
  box.querySelectorAll(".q").forEach(div => div.addEventListener("click", ev => {
    const b = ev.target.closest(".opt"); if (!b || div.classList.contains("qdone")) return;
    const q = qs[+div.dataset.k], j = +b.dataset.j; div.classList.add("qdone"); answered++;
    div.querySelectorAll(".opt")[q.ok].classList.add("ok"); if (j !== q.ok) b.classList.add("no"); else right++;
    if (q.kind !== "hear") sayOnce(q.show, 0.6);
    if (answered === qs.length) { const pass = right >= 5; if (pass) { CDONE[L.id] = Date.now(); jset("ko-course", CDONE); } touchDay();
      $("cres").innerHTML = `${right} of ${qs.length} right. ${pass ? `Lesson ${i + 1} is done.` : "Five right marks the lesson done."} <button type="button" class="lnk" id="cagain">Another set</button>`;
      $("cagain").addEventListener("click", () => courseQuiz(L, i));
      const nL = KCOURSE[i + 1], nH = KCOURSE.filter(x => CDONE[x.id]).length;
      const missed = [...box.querySelectorAll(".q")].filter(div => div.querySelector(".opt.no")).map(div => { const q = qs[+div.dataset.k]; return `${q.kind === "hear" ? "The word you heard" : `<span lang="ko">${esc(q.show)}</span>`}: <b${q.kind === "hear" ? ' lang="ko"' : ""}>${esc(q.a[q.ok])}</b>`; });
      finishMoment({pass, right, total: qs.length, kicker: pass ? `Lesson ${i + 1} done` : `Lesson ${i + 1} quiz`,
        msg: pass ? `${nH} of ${KCOURSE.length} Hangul lessons done.` : "Five right finishes the lesson. Try another set.",
        gained: pass ? `You can now read <b>${L.words.length}</b> new words with these letters.` : "", missed,
        next: pass ? (nL ? {href: `#hangul-${nL.id}`, label: `Lesson ${i + 2}`} : {href: "#stories", label: "Start the stories"}) : null,
        stay: pass ? "Stay here" : "Try another set", onStay: pass ? null : () => courseQuiz(L, i)}); }
  }));
}

/* ---------------------------------------------- quiz (stories) */
let qset = [], qright = 0, qans = 0;
function newSet() {
  const pool = S.quizPool || [], by = t => shuffle(pool.filter(q => q.type === t));
  qset = (pool.length >= 10 ? pool.slice(0, 10) : [by("detail")[0], by("inference")[0], by("vocab")[0]].filter(Boolean)).map(q => { const order = shuffle(q.a.map((a, i) => i)); return {...q, a: order.map(i => q.a[i]), ok: order.indexOf(q.ok)}; });
  qright = 0; qans = 0; $("score").textContent = 0; $("of").textContent = qset.length;
  $("quiz").innerHTML = qset.map((q, k) => `<div class="q" data-k="${k}"><p class="qt">${k + 1}. ${esc(q.q)}</p>${q.a.map((a, j) => `<button type="button" class="opt" data-j="${j}">${esc(a)}</button>`).join("")}<p class="why" hidden><span lang="ko">${esc(q.why)}</span>${RZ(q.why)}</p></div>`).join("");
  $("quiz").querySelectorAll(".q").forEach(div => div.addEventListener("click", ev => {
    const b = ev.target.closest(".opt"); if (!b || div.classList.contains("qdone")) return;
    const q = qset[+div.dataset.k], j = +b.dataset.j; div.classList.add("qdone"); qans++;
    div.querySelectorAll(".opt")[q.ok].classList.add("ok"); if (j !== q.ok) b.classList.add("no"); else qright++;
    div.querySelector(".why").hidden = false; $("score").textContent = qright;
    if (qans === qset.length) finish();
  }));
}
$("qreset").addEventListener("click", () => newSet());
function finish() {
  const need = qset.length >= 10 ? 8 : qset.length - 1, pass = qright >= need, p = prog[S.id] || (prog[S.id] = {m: {}}), m = set.mode === "custom" ? "bi" : set.mode;
  if (pass && (m !== "li" || (qright === qset.length && !peeks))) p.m[m] = Date.now();
  if (!p.best || qright / qset.length > p.best[0] / p.best[1]) p.best = [qright, qset.length];
  p.n = (p.n || 0) + 1; p.last = [qright, qset.length, Date.now()]; touchDay();
  let gained = "";
  if (pass) {
    setState(S.id, "done");
    const seen = jget("ko-seen", {w: {}, g: {}}), ms = S.sentences.flatMap(x => x.t).flatMap(t => t.m || []);
    const ws = [...new Set(ms.map(x => x[2]).filter(Boolean))], gs = [...new Set(ms.map(x => x[3]).filter(Boolean))];
    const nw = ws.filter(x => !seen.w[x]).length, ng = gs.filter(x => !seen.g[x]).length;
    ws.forEach(x => seen.w[x] = 1); gs.forEach(x => seen.g[x] = 1); jset("ko-seen", seen);
    gained = nw || ng ? `You picked up <b>${nw}</b> new ${nw === 1 ? "word" : "words"} and <b>${ng}</b> new ${ng === 1 ? "ending" : "endings"}.` : `Every word here was one you'd met before.`;
  }
  jset("ko-prog", prog); ladderLine();
  const same = IDX.filter(e => e.track === S.track), si = same.findIndex(e => e.id === S.id);
  const nx = si >= 0 && si < same.length - 1 ? same[si + 1] : IDX[IDX.findIndex(e => e.id === S.id) + 1];
  const modeName = {bi: "Bilingual", ro: "Guided Romanization", ko: "Hangul Only", li: "Listening Only"}[m], seal = (LADDER.find(x => x[0] === m) || LADDER[0])[1];
  const nDone = IDX.filter(e => state[e.id] === "done").length, earned = pass && p.m[m];
  const missed = [...$("quiz").querySelectorAll(".q")].filter(div => div.querySelector(".opt.no")).map(div => { const q = qset[+div.dataset.k]; return `${esc(q.q)} <b>${esc(q.a[q.ok])}</b>`; });
  finishMoment({pass, right: qright, total: qset.length, title: S.title, kicker: pass ? "Story read" : "Quiz done",
    msg: pass ? `${earned ? `You earned the <b>${esc(seal)}</b> seal for reading in ${esc(modeName)}.` : "Listening Only seals need every answer right with no Peek."} ${nDone} of ${IDX.length} stories read.` : `${need} right finishes the story. Read it once more, then try another set.`,
    gained, missed, next: pass && nx ? {href: `#${nx.id}`, label: nx.track === S.track && /^chapter/i.test(nx.en || "") ? "Next chapter" : "Next story"} : null,
    stay: pass ? "Stay on this story" : "Try another set", onStay: pass ? null : () => { newSet(); $("quiz").scrollIntoView({block: "start"}); }});
}
function ladderLine() { $("ladder").innerHTML = `<p class="hint"><span class="sl">Seals</span> ${seals(S.id, true)}</p><details class="lhow"><summary>How to earn them</summary><p>Get every question right in each mode, Bilingual, then Guided Romanization, Hangul Only and Listening Only, without peeking.</p></details>`; }

/* ---------------------------------------------- story word list */
async function lexicon() {
  if (!S.vocab.every(i => BYID.has(i))) await loadDict();
  const ids = S.vocab.slice();
  $("lexn").textContent = ids.length;
  $("lex").innerHTML = ids.map(id => BYID.get(id)).filter(Boolean).sort((a, b) => lvOf(a) - lvOf(b) || (a.rank || 9e9) - (b.rank || 9e9)).map(e => `<li><div class="lx" role="button" tabindex="0" data-entry="${e.id}"><span class="z" lang="ko">${esc(e.w)}<i>${esc(e.rom)}</i></span><span class="g">${esc(glossOf(e) || POS_EN[e.p] || "")}</span><span class="side"><span class="lv">${esc(LVNAME(lvOf(e)))}</span><button type="button" class="lnk" data-save="${esc(e.w)}" data-id="${e.id}" data-en="${esc(e.en)}" aria-pressed="${isSaved(e.w)}" aria-label="Save">${STAR}</button></span></div></li>`).join("");
}

/* ---------------------------------------------- library */
let libLv = "all";
async function stories() {
  document.title = "effrtlss / korean"; $("lvl").textContent = "Starter to TOPIK 2";
  await loadIndex();
  const lvs = [...new Set(IDX.map(e => e.level))];
  $("lvchips").innerHTML = ["all", ...lvs].map(v => `<button type="button" class="chip" data-lv="${esc(v)}" aria-pressed="${libLv === v}">${esc(v === "all" ? "All levels" : v)}</button>`).join("");
  $("lvchips").querySelectorAll("[data-lv]").forEach(b => b.addEventListener("click", () => { libLv = b.dataset.lv; stories(); }));
  const L = IDX.filter(e => libLv === "all" || e.level === libLv);
  $("libn").textContent = `${L.length} ${L.length === 1 ? "story" : "stories"}`;
  const done = L.filter(e => state[e.id] === "done").length, hdone = KCOURSE.filter(x => CDONE[x.id]).length;
  const sealN = L.reduce((n, e) => n + Object.keys((prog[e.id] || {}).m || {}).length, 0), early = libLv === "all" || libLv === "Starter";
  const lvName = libLv === "all" ? "" : ` ${libLv}`;
  $("miles").innerHTML = `<span class="pg"><b>${done}</b> of ${L.length}${esc(lvName)} stories read<span class="pgbar"><i style="width:${Math.round(100 * done / Math.max(1, L.length))}%"></i></span></span><span class="pg"><b>${sealN}</b> of ${L.length * LADDER.length} seals</span>${early ? `<span class="pg"><b>${hdone}</b> of ${KCOURSE.length} Hangul lessons</span>` : ""}`;
  $("shelf").innerHTML = (early && hdone < KCOURSE.length ? `<li><a class="card hstart" href="#hangul"><span class="ctop"><span class="pill">Start here</span></span><b lang="ko">한글</b>${RZ("한글")}<i>Hangul from zero</i><span class="cs">New to Korean? Learn the letters first: ten short lessons, then come back to the stories.</span></a></li>` : "") +
    L.map(e => { const st = state[e.id] === "done" ? "Read" : state[e.id] === "reading" ? "In progress" : ""; return `<li><a class="card${st === "Read" ? " stamped" : ""}" href="#${esc(e.id)}">${st === "Read" ? CHOP("완", "cchop") : ""}<span class="ctop"><span class="pill">${esc(e.level)}</span><span class="tr">${esc(e.track)}</span></span><b lang="ko">${esc(e.title)}</b>${RZ(e.title)}<i>${esc(e.en)}</i><span class="cs">${esc(e.summary)}</span><span class="cfoot"><span>~${esc(e.minutes)} min · ${esc(e.words)} words · ${esc(e.blocks)} blocks</span>${st ? `<span class="stt ${st === "Read" ? "done" : "mid"}">${st === "Read" ? "✓ " : ""}${st}</span>` : ""}${prog[e.id] && prog[e.id].best ? `<span class="best">Best ${prog[e.id].best[0]}/${prog[e.id].best[1]}</span>` : ""}${prog[e.id] && Object.keys(prog[e.id].m || {}).length ? `<span class="cseal">${seals(e.id, true)}</span>` : ""}</span></a></li>`; }).join("");
}

/* ---------------------------------------------- dictionary */
let dsel = "all", dshow = 60, dq = "";
const DCHIPS = [["all", "All"], ["top", "Top 100"], ["s", "Starter"], ["1", "TOPIK 1"], ["2", "TOPIK 2"], ["34", "TOPIK 3–4"], ["56", "TOPIK 5–6"], ["g", "Grammar"], ["sj", "사자성어"], ["sd", "속담"], ["gw", "관용어"]];
const DNOTES = {top: "The 100 words heard most often in Korean, #1 first, counted from film and TV subtitles (FrequencyWords, OpenSubtitles 2018). Words spelled alike share one count, so the most basic meaning is shown.", sj: "사자성어 (sajaseongeo): four-character idioms written with Hanja, Korea's cousins of Chinese chengyu. Listed when the dictionary explains one by its literal picture or CC-CEDICT knows it as a Chinese idiom.", sd: "속담 (sokdam): proverbs in plain Korean, the sayings everyone grows up with.", gw: "관용어 (gwanyongeo): everyday idiomatic phrases whose meaning isn't the sum of their words, many of them about the body: 발이 넓다, wide feet, means you know a lot of people."};
const foldR = s => String(s || "").toLowerCase().replace(/[^a-z]/g, "");
let TOP100 = null, TOPSET = null;
function top100() {
  if (TOP100) return TOP100;
  const by = new Map(); DICT.forEach(e => { if (!(e.rank > 0) || e.lv === 8) return; const c = by.get(e.rank); if (!c || lvOf(e) < lvOf(c) || (lvOf(e) === lvOf(c) && e.st && !c.st)) by.set(e.rank, e); });
  TOP100 = [...by.values()].sort((a, b) => a.rank - b.rank).slice(0, 100); TOPSET = new Map(TOP100.map((e, i) => [e.id, i + 1])); return TOP100;
}
const glossOf = e => e.en && foldR(e.en) !== foldR(e.rom) ? e.en : "";
function dmatch(e) {
  if (dsel === "top" && !(top100() && TOPSET.has(e.id))) return false;
  if (dsel === "s" && !e.st) return false;
  if (dsel === "1" && e.lv !== 1) return false; if (dsel === "2" && e.lv !== 2) return false;
  if (dsel === "34" && !(e.lv === 3 || e.lv === 4)) return false; if (dsel === "56" && !(e.lv === 5 || e.lv === 6)) return false;
  if (dsel === "g" && e.lv !== -1) return false;
  if (dsel === "sj" && !IDM.saja[e.id]) return false; if (dsel === "sd" && !IDM.sok.has(e.id)) return false; if (dsel === "gw" && !IDM.gwan.has(e.id)) return false;
  return true;
}
async function dict() {
  document.title = "Dictionary · effrtlss / korean"; $("lvl").textContent = "Dictionary";
  $("dchips").innerHTML = DCHIPS.map(([k, n]) => `<button type="button" class="chip" data-d="${k}" aria-pressed="${dsel === k}">${esc(n)}</button>`).join("");
  $("dchips").querySelectorAll("[data-d]").forEach(b => b.addEventListener("click", () => { dsel = b.dataset.d; dshow = 60; dict(); }));
  $("dnote2").textContent = DNOTES[dsel] || ""; $("dnote2").hidden = !DNOTES[dsel];
  await Promise.all([loadDict(), loadIndex()]);
  $("dn").textContent = `${DICT.length.toLocaleString("en-US")} entries`;
  const q = dq.trim(), qk = /[가-힣ㄱ-ㅣ]/.test(q), qr = !qk && foldR(q), ql = q.toLowerCase();
  let L;
  if (!q && dsel === "top") { L = top100(); dshow = Math.max(dshow, 100); }
  else if (!q) L = DICT.filter(e => dmatch(e) && (dsel !== "all" || (e.lv >= 0 && e.lv <= 2))).sort((a, b) => lvOf(a) - lvOf(b) || (a.rank || 9e9) - (b.rank || 9e9));
  else if (qk) { const exact = [], pre = [], inn = []; DICT.forEach(e => { if (!dmatch(e)) return; const w = e.w.replace(/[-^]/g, ""); if (w === q) exact.push(e); else if (w.startsWith(q)) pre.push(e); else if (w.includes(q)) inn.push(e); });
    const s = (a, b) => lvOf(a) - lvOf(b) || (a.rank || 9e9) - (b.rank || 9e9) || a.w.length - b.w.length; L = [...exact.sort(s), ...pre.sort(s), ...inn.sort(s)]; }
  else { const re = new RegExp(`\\b${ql.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i"), rom = [], eng = [];
    DICT.forEach(e => { if (!dmatch(e)) return; if (qr && foldR(e.rom) === qr) rom.unshift(e); else if (qr && foldR(e.rom).startsWith(qr) && qr.length > 2) rom.push(e); else if (e.en && re.test(e.en)) eng.push(e); });
    const fit = e => { const ps = (e.en || "").toLowerCase().split(/;\s*/); return ps.includes(ql) ? 0 : ps[0].startsWith(ql) ? 1 : 2; };
    const s = (a, b) => (a.rank || 9e9) - (b.rank || 9e9) || lvOf(a) - lvOf(b), se = (a, b) => fit(a) - fit(b) || lvOf(a) - lvOf(b) || (a.rank || 9e9) - (b.rank || 9e9);
    L = [...rom.slice(0, 40).sort(s), ...eng.sort(se)]; }
  $("dres").innerHTML = L.slice(0, dshow).map(e => `<li><button type="button" class="drow" data-entry="${e.id}"><span class="dw1">${dsel === "top" && TOPSET && TOPSET.has(e.id) ? `<span class="drk">${TOPSET.get(e.id)}</span>` : ""}<b lang="ko">${esc(e.w)}</b>${e.h ? `<sup>${e.h}</sup>` : ""}<i>${esc(e.rom)}</i></span>${e.o && hanjaOf(e.o).length ? `<span class="dhj" lang="zh-Hant">${esc(e.o)}</span>` : ""}<span class="den">${esc(POS_EN[e.p] ? POS_EN[e.p] + (glossOf(e) ? " · " : "") : "")}${esc(glossOf(e))}</span><span class="lv">${esc(KIND(e) || LVNAME(lvOf(e)))}</span></button></li>`).join("") || `<li class="empty">No match. Try Hangul (학교), romanization (hakgyo) or an English word.</li>`;
  $("dmore").hidden = L.length <= dshow;
}
let dqt = 0; $("dq").addEventListener("input", ev => { $("dclear").hidden = !ev.target.value; clearTimeout(dqt); dqt = setTimeout(() => { dq = ev.target.value; dshow = 60; dict(); }, 180); });
$("dclear").addEventListener("click", () => { const q = $("dq"); q.value = ""; $("dclear").hidden = true; clearTimeout(dqt); dq = ""; dshow = 60; dict(); q.focus(); });
$("dmore").addEventListener("click", () => { dshow += 120; dict(); });

/* ---------------------------------------------- Write */
const WKNOWN = jget("ko-write", {});
const WSTEPS = [["watch", "Watch"], ["trace", "Trace"], ["hints", "With hints"], ["memory", "From memory"]];
/* Write: one set at a time. The set's own name at the top is the control and opens the same sheet as Cards. */
const WGROUPS = [["c", "Consonants", "ㄱㄴㄷㄹㅁㅂㅅㅇㅈㅊㅋㅌㅍㅎ"], ["t", "Tight consonants", "ㄲㄸㅃㅆㅉ"], ["v", "Vowels", "ㅏㅑㅓㅕㅗㅛㅜㅠㅡㅣ"], ["m", "More vowels", "ㅐㅒㅔㅖㅘㅙㅚㅝㅞㅟㅢ"]];
let WSET = store.get("ko-wset") || "c", WDECK = store.get("ko-wdeck") || "s";
const wsetName = k => ({s: "Starter words", b: "Your words"})[k] || (WGROUPS.find(g => g[0] === k) || [, "Consonants"])[1];
const wHref = c => `#write-${KSTROKES.ORDER.indexOf(c) + 1}`;
const CHEV = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>`;
function writeSheet() {
  wordDeck().then(D => {
    const sortW = l => l.slice().sort((x, y) => x[1].length - y[1].length), cnt = (done, n) => done ? `${done}/${n}` : n;
    DS.open([["Letters", WGROUPS.map(([k, n, ls]) => [k, n, "", cnt([...ls].filter(c => WKNOWN[c]).length, ls.length)])],
      ["Words", [["s", "Starter words", "", cnt(D.starter.filter(x => WWORDS[x[1]]).length, D.starter.length)], ...(D.mine.length ? [["b", "Your words", "", cnt(D.mine.filter(x => WWORDS[x[1]]).length, D.mine.length)]] : [])]]],
      WSET, k => { WSET = k; store.set("ko-wset", k); if (k === "s" || k === "b") { WDECK = k; store.set("ko-wdeck", k); } if (location.hash === "#write") write(); else location.hash = "write"; }, "Pick a set");
  });
}
document.addEventListener("click", ev => { if (ev.target.closest("[data-wsets]")) writeSheet(); });
function write(L) {
  document.title = "Write · effrtlss / korean"; $("lvl").textContent = "Write";
  const groups = WGROUPS.map(g => [g[1], g[2]]);
  L = L && KSTROKES.B[L] ? L : null;
  if (L) { const g = WGROUPS.find(x => x[2].includes(L)); if (g && WSET !== g[0]) { WSET = g[0]; store.set("ko-wset", WSET); } }
  const step = jget("ko-wstep", {})[L] || 0, isWords = WSET === "s" || WSET === "b";
  const grp = WGROUPS.find(g => g[0] === WSET) || WGROUPS[0];
  const head = `<div class="libhead"><div><p class="eyebrow">Write</p><h2 id="write-h" class="libh"><button type="button" class="dkname" data-wsets aria-haspopup="dialog" aria-expanded="false"><span>${esc(wsetName(WSET))}</span>${CHEV}</button></h2></div><span class="libn" id="wcount"></span></div>`;
  if (isWords && !L) {
    $("write").innerHTML = head + `<div id="wwords"></div>`; wordsIndex(); return;
  }
  const ls = [...grp[2]], doneN = ls.filter(c => WKNOWN[c]).length, nx = ls.find(c => !WKNOWN[c]);
  const gi = WGROUPS.indexOf(grp), nextSet = WGROUPS[gi + 1] ? WGROUPS[gi + 1] : null;
  $("write").innerHTML = head + `
    ${L ? `<div class="wcard"><div class="wtop"><b lang="ko">${esc(L)}</b><span>${esc((HG.LETTERS[L] || ["", ""])[1])} · <span lang="ko">${esc((HG.LETTERS[L] || [""])[0])}</span> ${RZ((HG.LETTERS[L] || [""])[0])}</span><button type="button" class="lk mini" data-letter="${esc(L)}">About this letter</button></div>
      <div class="rseg kws" role="group" aria-label="How much help">${WSTEPS.map(([k, n], i) => `<button type="button" data-ws="${i}" aria-pressed="${i === step}">${i + 1}. ${n}</button>`).join("")}</div>
      <div class="wpad" id="wpad"></div><p class="wmsg" aria-live="polite"></p><div id="wdone"></div>
      <p class="wacts"><button type="button" class="lk" id="wagain">${AGAIN}Start over</button>${(() => { const all = groups.map(g => g[1]).join(""), j = all.indexOf(L); return j < all.length - 1 ? `<a class="lk solid" href="${wHref(all[j + 1])}">Next: ${esc(all[j + 1])} ›</a>` : ""; })()}</p></div>`
      : `<div class="wnext">${nx ? `<a class="lk solid" href="${wHref(nx)}">Next: <span lang="ko">${esc(nx)}</span> ›</a>` : `<span class="wall">All written from memory</span>${nextSet ? `<button type="button" class="lk solid" data-wgo="${nextSet[0]}">Next set: ${esc(nextSet[1])} ›</button>` : `<button type="button" class="lk solid" data-wgo="s">Next: Starter words ›</button>`}`}</div>
    <p class="wlead">Each letter goes watch, trace, write with hints, then write from memory.</p>`}
    <div class="wtiles">${ls.map(c => `<a class="wt${c === L ? " on" : ""}${WKNOWN[c] ? " known" : ""}" href="${wHref(c)}" lang="ko"${WKNOWN[c] ? ' aria-label="' + c + ', written from memory"' : ""}>${esc(c)}</a>`).join("")}</div>`;
  $("wcount").textContent = `${doneN} of ${ls.length} from memory`;
  $("write").querySelectorAll("[data-wgo]").forEach(b => b.addEventListener("click", () => { WSET = b.dataset.wgo; store.set("ko-wset", WSET); if (WSET === "s") { WDECK = "s"; store.set("ko-wdeck", "s"); } write(); }));
  if (!L) return;
  const go = s => {
    const st = jget("ko-wstep", {}); st[L] = s; jset("ko-wstep", st);
    $("write").querySelectorAll("[data-ws]").forEach(b => b.setAttribute("aria-pressed", +b.dataset.ws === s));
    const pad = $("wpad"), msg = $("write").querySelector(".wmsg"); $("wdone").innerHTML = "";
    if (s === 0) { demo(pad, L, {}); msg.textContent = "Watch the order and direction of each stroke, then go on to Trace."; return; }
    msg.textContent = s === 1 ? "Trace each stroke over the grey letter, starting at the dot." : s === 2 ? "Write it with no letter showing. After two misses, a hint appears." : "Write it from memory, with no guide. A hint shows after three misses, and then it counts as written with help.";
    tracer(pad, L, WSTEPS[s][0], clean => {
      if (s === 3 && !clean) { WHELP[L] = Date.now(); jset("ko-whelp", WHELP); msg.textContent = ""; $("wdone").innerHTML = helpCard(); $("wdone").querySelector("[data-wretry]").addEventListener("click", () => go(3)); return; }
      if (s === 3) { WKNOWN[L] = Date.now(); jset("ko-write", WKNOWN); if (WHELP[L]) { delete WHELP[L]; jset("ko-whelp", WHELP); } msg.textContent = "";
        const all = groups.map(g => g[1]).join(""), nx = all[all.indexOf(L) + 1], isV = /[ㅏ-ㅣ]/.test(L), syl = isV ? HG.join("ㅇ", L) : HG.join(L, "ㅏ");
        pad.querySelector("svg").classList.add("won");
        loadStarter().then(SW => { const w = SW.find(([, x]) => [...x].some(ch => (HG.blocks(ch)[0] || {parts: []}).parts.includes(L)));
          $("wdone").innerHTML = doneCard({t: `<span lang="ko">${esc(L)}</span> written from memory`, sub: `It sounds like the start of <b lang="ko">${esc(syl)}</b>.`, prog: [Object.keys(WKNOWN).length, 40, "letters written from memory"],
            acts: `${nx ? `<a class="lk solid" href="#write-${KSTROKES.ORDER.indexOf(nx) + 1}">Next letter: <span lang="ko">${esc(nx)}</span></a>` : ""}${w ? `<a class="lk" href="#write-word-${w[0]}">Write a word: <span lang="ko">${esc(w[1])}</span></a>` : ""}`}); }); }
      else { msg.textContent = `Well done. Next: ${WSTEPS[s + 1][1]}.`; setTimeout(() => go(s + 1), 900); }
    });
  };
  $("write").querySelectorAll("[data-ws]").forEach(b => b.addEventListener("click", () => go(+b.dataset.ws)));
  $("wagain").addEventListener("click", () => go(jget("ko-wstep", {})[L] || 0));
  go(step);
}

/* ---------------------------------------------- Word Bank and Cards (spaced review) */
const SRS = jget("ko-srs", {});   // w -> {due, iv, n}
const csvCell = v => /[",\n]/.test(v) ? `"${String(v).replace(/"/g, '""')}"` : String(v);
function bankCsv() { return "Korean,Romanization,Meaning\n" + BANK.map(b => [b.w, b.r, b.en].map(csvCell).join(",")).join("\n"); }
let CMODE = store.get("ko-cmode") || "m", DDECK = store.get("ko-ddeck") || "", CDECK = store.get("ko-cdeck") || "";
const srsGrade = (key, r) => { touchDay(); noteRecall(key, r !== "again"); const s = SRS[key] || {iv: 0, n: 0}, day = 864e5;
  s.iv = r === "again" ? 0 : r === "hard" ? Math.max(1, s.iv * 1.2) : r === "good" ? Math.max(1, s.iv * 2.5) : Math.max(4, s.iv * 4);
  s.n++; s.due = Date.now() + (s.iv ? s.iv * day : 60e3); SRS[key] = s; jset("ko-srs", SRS); };
async function cards() {
  document.title = "Cards · effrtlss / korean"; $("lvl").textContent = "Cards";
  const now = Date.now(), due = BANK.filter(b => !SRS[b.w] || SRS[b.w].due <= now);
  const decks = kDecks();
  let dk = decks.some(d => d[0] === CDECK) ? CDECK : BANK.length ? "b" : "num"; CDECK = dk;
  const kd = (window.KDECKS || []).find(d => d.k === dk), dname = (decks.find(d => d[0] === dk) || ["", ""])[1];
  const dbtn = `<button type="button" class="dkname" data-decks aria-haspopup="dialog" aria-expanded="false"><span>${esc(dname)}</span>${kd && kd.ko ? `<span class="dkn" lang="ko">${esc(kd.ko)}</span>` : ""}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>`;
  $("cards").innerHTML = `<div class="libhead"><div><p class="eyebrow">Cards</p><h2 id="cards-h" class="libh">${CMODE === "m" ? dbtn : "Dictation"}</h2></div><span class="libn" id="cn">${BANK.length} saved</span></div>
    <div class="rseg cmode" role="group" aria-label="Kind of card"><button type="button" data-cm="m" aria-pressed="${CMODE === "m"}">Meaning cards</button><button type="button" data-cm="d" aria-pressed="${CMODE === "d"}">Dictation</button></div>
    <div id="cbody"></div>
    ${BANK.length ? `<details class="wall cwall" id="cwall"><summary>All saved words · ${BANK.length}</summary>
      <p class="wacts"><button type="button" class="lk" id="ccopy">Copy for Anki (CSV)</button></p>
      <ul class="lex">${BANK.slice().reverse().map(b => `<li><div class="lx" role="button" tabindex="0" ${b.id ? `data-entry="${b.id}"` : `data-tts="${esc(b.w)}"`}><span class="z" lang="ko">${esc(b.w)}<i>${esc(b.r)}</i></span><span class="g">${esc(b.en)}</span><span class="side"><button type="button" class="lnk" data-save="${esc(b.w)}" aria-pressed="true" aria-label="Remove">${STAR}</button></span></div></li>`).join("")}</ul></details>` : ""}`;
  document.querySelectorAll("[data-cm]").forEach(x => x.addEventListener("click", () => { CMODE = x.dataset.cm; store.set("ko-cmode", CMODE); cards().then(svgLabels); }));
  if (BANK.length) $("ccopy").addEventListener("click", () => { navigator.clipboard && navigator.clipboard.writeText(bankCsv()).then(() => toast("Copied for Anki"), () => toast("Couldn't copy here")); });
  if (CMODE === "d") return dictation();
  const deckName = k => (decks.find(d => d[0] === k) || ["", ""])[1].replace(/ · \d+$/, "");
  let items;
  if (dk === "b") items = due;
  else if (dk === "top") { await loadDict(); items = top100().filter(e => glossOf(e)).map(e => ({w: e.w.replace(/[-^]/g, ""), r: e.rom, en: glossOf(e).split(";").slice(0, 2).join(";")})); }
  else items = ((window.KDECKS || []).find(d => d.k === dk) || {w: []}).w.map(([w, en]) => ({w, r: romOf(w), en}));
  const all = dk === "b" ? BANK.length : items.length, lrn = (dk === "b" ? BANK : items).filter(b => SRS[b.w] && SRS[b.w].iv >= 1).length;
  if (dk !== "b") items = items.filter(b => !SRS[b.w] || SRS[b.w].due <= now);
  $("cbody").innerHTML = `${BANK.length ? "" : `<p class="hint">Save words from the stories or the dictionary with the ${STAR.replace("<svg", '<svg class="inl"')} button, and they'll join these decks as Your words.</p>`}<div class="fcard" id="fcard"></div>`;
  const box = $("fcard"); let q = shuffle(items).slice(0, dk === "b" ? 999 : 20), firstOk = 0; const seen = new Set(), total = q.length;
  const show = () => {
    $("cn").textContent = dk === "b" ? `${BANK.length} saved · ${q.length} to review` : `${lrn} of ${all} learned`;
    const b = q[0];
    if (!b) { if (total && dk !== "b") { const i = decks.findIndex(d => d[0] === dk), nd = decks[i + 1];
        finishMoment({pass: true, right: firstOk, total, kicker: `${deckName(dk)} deck`, msg: "Right the first time out of the cards you studied. They'll come back just before you'd forget them.",
          next: nd ? {label: `Next deck: ${deckName(nd[0])}`, fn: () => { CDECK = nd[0]; store.set("ko-cdeck", CDECK); cards().then(svgLabels); }} : null}); }
      if ($("cwall")) $("cwall").open = dk === "b"; box.innerHTML = `<p class="fdone">${dk === "b" ? "Nothing to review right now. Come back later, or keep reading." : all ? `All ${all} cards in ${esc(deckName(dk))} are done for now. Pick another deck, or come back later.` : ""}</p>`; return; }
    box.innerHTML = `<p class="fprog">${q.length} to go</p><button type="button" class="ffront" data-tts="${esc(b.w)}"><b lang="ko">${esc(b.w)}</b><span>${SAY} tap to hear</span></button><div class="fback" hidden><p class="fr">${esc(b.r)}</p><p class="fe">${esc(b.en)}</p></div>
      <p class="fbtns"><button type="button" class="lk solid" id="fshow">Show</button></p>`;
    $("fshow").addEventListener("click", () => {
      box.querySelector(".fback").hidden = false;
      box.querySelector(".fbtns").innerHTML = [["again", "Again"], ["hard", "Hard"], ["good", "Good"], ["easy", "Easy"]].map(([k, n]) => `<button type="button" class="lk" data-r="${k}">${n}</button>`).join("");
      box.querySelectorAll("[data-r]").forEach(x => x.addEventListener("click", () => { const r = x.dataset.r; srsGrade(b.w, r); if (!seen.has(b.w) && (r === "good" || r === "easy")) firstOk++; seen.add(b.w); q.shift(); if (r === "again") q.push(b); show(); }));
    });
  };
  show();
}
/* the deck sheet, as in effrtlss / mandarin: the deck's own name at the top of Cards is the control */
function kDecks() { return [...(BANK.length ? [["b", "Your words"]] : []), ["top", "Top 100"], ...(window.KDECKS || []).map(d => [d.k, d.n, d.ko, d.w.length])]; }
/* the deck sheet (shared shape with the other reader): open(groups, current, onPick) */
const DS = {
  open(groups, cur, pick, label = "Pick a deck") {
    const m = $("deckmenu");
    m.innerHTML = `<div class="dsback" data-dsclose></div><div class="dsbox" role="dialog" aria-modal="true" aria-label="${esc(label)}"><span class="dsgrab" aria-hidden="true"></span>${groups.filter(g => g[1].length).map(([h, rows]) => `<p class="dsg">${esc(h)}</p><ul class="dslist">${rows.map(([k, n, sub, len, meta, lang]) => `<li><button type="button" data-ck="${esc(k)}"${cur === k ? ' aria-current="true"' : ""}><span class="dmn"><span${lang ? ` lang="${lang}"` : ""}>${esc(n)}</span>${sub ? ` <i>${esc(sub)}</i>` : ""}${meta ? `<small class="dmm">${esc(meta)}</small>` : ""}</span><span class="dmc">${len}</span></button></li>`).join("")}</ul>`).join("")}</div>`;
    m.hidden = false; document.documentElement.classList.add("ds-open"); DS.pick = pick;
    document.querySelectorAll("[data-decks]").forEach(b => b.setAttribute("aria-expanded", "true"));
    const box = m.querySelector(".dsbox"); let y0 = null, dy = 0;
    box.addEventListener("touchstart", ev => { y0 = box.scrollTop <= 0 ? ev.touches[0].clientY : null; dy = 0; box.style.transition = "none"; }, {passive: true});
    box.addEventListener("touchmove", ev => { if (y0 === null) return; dy = Math.max(0, ev.touches[0].clientY - y0); box.style.translate = `0 ${dy}px`; }, {passive: true});
    box.addEventListener("touchend", () => { box.style.transition = ""; box.style.translate = ""; if (dy > 70) DS.close(); y0 = null; });
    const f = m.querySelector("[aria-current]") || m.querySelector("[data-ck]"); if (f) f.focus({preventScroll: true});
  },
  close() { const m = $("deckmenu"); if (m.hidden) return; m.hidden = true; m.innerHTML = ""; document.documentElement.classList.remove("ds-open"); document.querySelectorAll("[data-decks]").forEach(b => b.setAttribute("aria-expanded", "false")); }
};
document.addEventListener("click", ev => {
  const m = $("deckmenu"); if (m.hidden) return;
  const c = ev.target.closest("#deckmenu [data-ck]"); if (c) { const k = c.dataset.ck; DS.close(); DS.pick && DS.pick(k); return; }
  if (ev.target.closest("[data-dsclose]")) DS.close();
});
addEventListener("keydown", ev => { if (ev.key === "Escape") DS.close(); });
function deckMenu(open) {
  if (open === false) return DS.close();
  const n = k => { const all = k === "b" ? BANK : k === "top" ? [] : ((window.KDECKS || []).find(d => d.k === k) || {w: []}).w.map(([w]) => ({w})), l = all.filter(b => SRS[b.w] && SRS[b.w].iv >= 1).length;
    const len = k === "top" ? 100 : all.length; return l ? `${l}/${len}` : len; };
  DS.open([["Your words", BANK.length ? [["b", "Word Bank", "", n("b")]] : []], ["Topics", (window.KDECKS || []).map(d => [d.k, d.n, d.ko, n(d.k)])], ["Top 100", [["top", "Top 100", "", 100]]]], CDECK,
    k => { CDECK = k; store.set("ko-cdeck", k); CMODE = "m"; store.set("ko-cmode", "m"); cards().then(svgLabels); });
}
document.addEventListener("click", ev => { if (ev.target.closest("[data-decks]")) deckMenu(); });
/* dictation: hear a word, type it in Hangul */
async function dictation() {
  const starter = (await loadStarter()).map(([id, w, en]) => ({w, en, id}));
  const mine = BANK.map(b => ({w: b.w.replace(/[-^]/g, ""), en: b.en, id: b.id}));
  const deck = DDECK === "s" || !mine.length ? "s" : DDECK === "b" ? "b" : (mine.length ? "b" : "s");
  const words = (deck === "b" ? mine : starter).filter(x => /^[가-힣 ]+$/.test(x.w));
  const now = Date.now(), dueW = words.filter(x => !SRS["d:" + x.w] || SRS["d:" + x.w].due <= now);
  $("cbody").innerHTML = `<div class="ddeck"><span>Words</span><button type="button" class="chip" data-dd="b" aria-pressed="${deck === "b"}"${mine.length ? "" : " disabled"}>Your words · ${mine.length}</button><button type="button" class="chip" data-dd="s" aria-pressed="${deck === "s"}">Starter words · ${starter.length}</button></div><div class="fcard dcard" id="dcard"></div>`;
  document.querySelectorAll("[data-dd]").forEach(x => x.addEventListener("click", () => { DDECK = x.dataset.dd; store.set("ko-ddeck", DDECK); dictation(); }));
  const box = $("dcard"); let q = shuffle(dueW).slice(0, 20);
  const norm = t => t.normalize("NFC").replace(/[\s.,!?~·'"-]/g, "");
  const show = () => {
    $("cn").textContent = `${BANK.length} saved · ${q.length} to type`;
    const x = q[0];
    if (!x) { box.innerHTML = `<p class="fdone">All done for now. Come back later, or switch to the other word list.</p>`; return; }
    let hint = 0;
    box.innerHTML = `<p class="fprog">${q.length} to go</p>
      <div class="dplay"><button type="button" class="lk solid" data-tts="${esc(x.w)}" data-rate="0.75">${SAY}Hear it</button><button type="button" class="lk" data-tts="${esc(x.w)}" data-rate="0.4">${SAY}Slowly</button></div>
      <p class="dhint" id="dhint"></p>
      <form class="dform" id="dform" autocomplete="off"><input id="dtype" type="text" lang="ko" inputmode="text" autocapitalize="off" autocorrect="off" autocomplete="off" spellcheck="false" enterkeyhint="done" placeholder="Type it in Hangul" aria-label="Type the word you hear in Hangul"></form>
      <div class="dres" id="dresult" aria-live="polite"></div>
      <p class="fbtns" id="dbtns"><button type="button" class="lk solid" id="dcheck">Check</button><button type="button" class="lk" id="dhintb">Hint</button><button type="button" class="lk" id="dgive">Show me</button></p>`;
    const inp = $("dtype");
    const finish = right => {
      const typed = norm(inp.value), want = norm(x.w), tb = [...typed], wb = [...want];
      const cells = wb.map((c, i) => { const t = tb[i] || ""; const ok = t === c; const wp = HG.blocks(c)[0], tp = t && HG.blocks(t)[0];
        const why = ok || !wp ? "" : (tp ? ["cho", "jung", "jong"].map((k, j) => (wp[k] || "") !== (tp[k] || "") ? `${["first letter", "vowel", "bottom letter"][j]} should be ${wp[k] || "none"}` : "").filter(Boolean).join(", ") : "missing");
        return `<span class="dcell${ok ? " ok" : " no"}"><b lang="ko">${esc(c)}</b>${ok ? "" : `<i lang="ko">${t ? esc(t) : "–"}</i><em>${esc(why)}</em>`}</span>`; }).join("") + (tb.length > wb.length ? `<span class="dcell no extra"><b>+</b><i lang="ko">${esc(tb.slice(wb.length).join(""))}</i><em>extra</em></span>` : "");
      $("dresult").innerHTML = `<p class="dverdict ${right ? "ok" : "no"}">${right ? "Right" : inp.value.trim() ? "Not quite" : "Here it is"}</p><div class="dcells">${cells}</div><p class="dmean"><span lang="ko" data-tts="${esc(x.w)}" role="button" tabindex="0">${esc(x.w)}</span> · ${esc(x.en)}</p>`;
      inp.disabled = true;
      $("dbtns").innerHTML = right ? `<button type="button" class="lk" data-r="hard">Hard</button><button type="button" class="lk solid" data-r="good">Good</button><button type="button" class="lk" data-r="easy">Easy</button>` : `<button type="button" class="lk solid" data-r="again">Next</button>`;
      $("dbtns").querySelectorAll("[data-r]").forEach(bt => bt.addEventListener("click", () => { const r = bt.dataset.r; srsGrade("d:" + x.w, hint && r !== "again" ? "hard" : r); q.shift(); if (r === "again") q.push(x); show(); }));
    };
    const check = () => { if (!inp.value.trim()) { inp.focus(); return; } finish(norm(inp.value) === norm(x.w)); };
    $("dform").addEventListener("submit", ev => { ev.preventDefault(); check(); });
    $("dcheck").addEventListener("click", check);
    $("dgive").addEventListener("click", () => finish(false));
    $("dhintb").addEventListener("click", () => { hint++; const bl = [...x.w.replace(/ /g, "")];
      $("dhint").innerHTML = hint === 1 ? `It means <b>${esc(x.en)}</b>, and has ${bl.length} ${bl.length === 1 ? "block" : "blocks"}: ${bl.map(() => "□").join(" ")}` : `It starts with <b lang="ko">${esc(bl[0])}</b> ${bl.slice(1).map(() => "□").join(" ")} · ${esc(x.en)}`;
      if (hint >= 2) $("dhintb").disabled = true; });
  };
  show();
}
$("mylist").addEventListener("click", () => { location.hash = "#cards"; });
$("progbtn").addEventListener("click", () => { location.hash = location.hash === "#progress" && lastH && lastH !== "progress" ? "#" + lastH : "#progress"; });

/* every story quizzed, newest first, in the same sheet as the Cards decks; a tap opens the story */
function quizSheet() {
  const when = t => t ? new Date(t).toLocaleDateString(undefined, {month: "short", day: "numeric"}) : "";
  const pct = a => `${Math.round(100 * a[0] / a[1])}%`;
  const rows = IDX.filter(e => (prog[e.id] || {}).best).map(e => { const p = prog[e.id], t = (p.last || [])[2] || Math.max(0, ...Object.values(p.m || {}));
    const meta = [e.level, `best ${p.best[0]}/${p.best[1]}`, p.last ? `last ${p.last[0]}/${p.last[1]}` : "", p.n ? `${p.n} ${p.n === 1 ? "try" : "tries"}` : "", when(t)].filter(Boolean).join(" · ");
    return {t, r: [e.id, e.title, romOf(e.title), pct(p.best), meta, "ko"]}; }).sort((a, b) => b.t - a.t).map(x => x.r);
  DS.open([["Quiz scores · best score", rows]], "", k => { location.hash = "#" + k; }, "Quiz scores");
}
/* ---------------------------------------------- Progress: one calm page of how it's going, all from this device */
async function progressPage() {
  document.title = "Progress · effrtlss / korean"; $("lvl").textContent = "Progress";
  await loadIndex();
  const seen = jget("ko-seen", {w: {}, g: {}}), lv = ["Starter", "TOPIK 1", "TOPIK 2"];
  const read = IDX.filter(e => state[e.id] === "done");
  const bests = IDX.map(e => (prog[e.id] || {}).best).filter(Boolean), qavg = bests.length ? Math.round(100 * bests.reduce((a, b) => a + b[0] / b[1], 0) / bests.length) : null;
  const quizzes = IDX.reduce((n, e) => n + ((prog[e.id] || {}).n || 0), 0), seals = IDX.reduce((n, e) => n + Object.keys((prog[e.id] || {}).m || {}).length, 0);
  const studied = new Set(Object.keys(SRS).map(wkey)), known = new Set([...Object.keys(RECALL).filter(recallKnown), ...Object.keys(WWORDS)]);
  const learning = new Set([...studied, ...Object.keys(LOOK)].filter(k => !known.has(k)));
  const eod = new Date(); eod.setHours(23, 59, 59, 999); const due = Object.values(SRS).filter(x => x.due <= +eod).length;
  // study days: what's been logged since this page existed, plus the dates of earlier work already saved
  const days = new Set(Object.keys(DAYS));
  [WKNOWN, WWORDS, CDONE, WHELP].forEach(o => Object.values(o).forEach(t => t && days.add(dayOf(t))));
  BANK.forEach(b => b.t && days.add(dayOf(b.t))); Object.values(prog).forEach(p => Object.values(p.m || {}).forEach(t => days.add(dayOf(t))));
  let streak = 0; const d0 = new Date(); if (!days.has(dayOf(d0))) d0.setDate(d0.getDate() - 1);
  while (days.has(dayOf(d0))) { streak++; d0.setDate(d0.getDate() - 1); }
  const helpN = Object.keys(WHELP).filter(k => !WKNOWN[k] && !WWORDS[k]).length;
  const row = (k, v, sub) => `<li><span class="pk">${k}${sub ? `<i>${sub}</i>` : ""}</span><b>${v}</b></li>`;
  const mem = [...Object.keys(WKNOWN).sort((a, b) => KSTROKES.ORDER.indexOf(a) - KSTROKES.ORDER.indexOf(b)).map(k => ["l", k]), ...Object.keys(WWORDS).map(k => ["w", k])];
  $("progress").innerHTML = `<div class="libhead"><div><p class="eyebrow">Progress</p><h2 id="progress-h" class="libh">How it's going</h2></div></div>
    <div class="pgbig"><div><b>${read.length}</b><span>stories read</span></div><div><b>${known.size}</b><span>words known</span></div><div><b>${streak}</b><span>${streak === 1 ? "day" : "days"} in a row</span></div></div>
    <section class="psec"><h3 class="ggh">Reading</h3><ul class="prows">${lv.map(l => { const all = IDX.filter(e => e.level === l); return row(l, `${read.filter(e => e.level === l).length} of ${all.length}`); }).join("")}
      ${bests.length ? `<li class="ptap"><button type="button" id="quizlist"><span class="pk">Quiz average<i>best score on ${bests.length} ${bests.length === 1 ? "story" : "stories"} · see each</i></span><b>${qavg}%</b><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button></li>` : row("Quiz average", "–")}${quizzes ? row("Quizzes taken", quizzes) : ""}${row("Seals earned", `${seals} of ${IDX.length * LADDER.length}`)}</ul></section>
    <section class="psec"><h3 class="ggh">Words</h3><ul class="prows">${row("Met", Object.keys(seen.w).length, "in stories you finished")}${row("Learning", learning.size, "studied in Cards or looked up")}${row("Known", known.size, "recalled on two days, three or more days apart, or written from memory")}</ul>
      <p class="pnote">A word goes back to Learning if you miss it in Cards.</p></section>
    <section class="psec"><h3 class="ggh">Cards</h3><ul class="prows">${row("Cards studied", studied.size)}${row("Due today", due)}${row("In your Word Bank", BANK.length)}</ul></section>
    <section class="psec"><h3 class="ggh">Writing</h3><ul class="prows">${row("Letters from memory", `${Object.keys(WKNOWN).length} of 40`)}${row("Words from memory", Object.keys(WWORDS).length)}${row("Written with help", helpN, "not counted yet")}</ul>
      ${mem.length ? `<p class="pnote">Didn't really earn one? Tap it twice to reset it.</p><div class="preset">${mem.map(([t, k]) => `<button type="button" class="chip" data-reset="${t}:${esc(k)}" lang="ko">${esc(k)}<span aria-hidden="true">×</span></button>`).join("")}</div>` : ""}</section>
    <section class="psec"><h3 class="ggh">Hangul lessons</h3><ul class="prows">${row("Lessons done", `${KCOURSE.filter(L => CDONE[L.id]).length} of ${KCOURSE.length}`)}</ul></section>
    <p class="pdev">Saved on this device only. Another phone or computer keeps its own count.</p>`;
  const ql = $("quizlist"); if (ql) ql.addEventListener("click", quizSheet);
  $("progress").querySelectorAll("[data-reset]").forEach(b => b.addEventListener("click", () => {
    const [t, k] = b.dataset.reset.split(/:(.*)/s);
    if (!b.classList.contains("arm")) { $("progress").querySelectorAll(".arm").forEach(x => { x.classList.remove("arm"); x.innerHTML = `${esc(x.dataset.reset.split(/:(.*)/s)[1])}<span aria-hidden="true">×</span>`; });
      b.classList.add("arm"); b.innerHTML = `Reset <span lang="ko">${esc(k)}</span>?`; return; }
    if (t === "l") { delete WKNOWN[k]; jset("ko-write", WKNOWN); } else { delete WWORDS[k]; jset("ko-wwords", WWORDS); }
    toast(`Reset ${k}`); progressPage();
  }));
}


/* ---------------------------------------------- grammar tab */
const NUM_NATIVE = new Set(["하나", "한", "둘", "두", "셋", "세", "넷", "네", "다섯", "여섯", "일곱", "여덟", "아홉", "열", "스물", "스무"]);
const NUM_SINO = new Set(["십", "백", "천", "만", "삼", "육", "칠", "팔"]);
const COUNTERS = new Set(["개", "명", "마리", "살", "시", "분", "시간", "원", "번", "층", "권", "잔", "월", "년"]);
let GUSE = null;
async function grammarUse() {
  if (GUSE) return GUSE;
  await loadIndex();
  const all = await Promise.all(IDX.map(e => fetch(`stories/${e.id}.json`, {cache: "no-cache"}).then(r => r.json()).catch(() => null)));
  const use = {}, add = (k, st, si, ti, n) => { (use[k] = use[k] || []).push({st, si, ti, n: n || 1}); };
  all.forEach(st => { if (!st) return; st.sentences.forEach((sen, si) => sen.t.forEach((t, ti) => {
    const seen = new Set();
    t.m.forEach(m => { if (m[3] && m[3] !== "ending" && !seen.has(m[3])) { seen.add(m[3]); add(m[3], st, si, ti); } });
    const lem = t.m[0] && t.m[0][4], dictWord = t.m[0] && t.m[0][2];
    if (dictWord && (NUM_NATIVE.has(lem) || NUM_SINO.has(lem))) {
      const nx = sen.t[ti + 1], cnt = nx && nx.m[0] && COUNTERS.has(nx.m[0][4]);
      add(NUM_NATIVE.has(lem) ? "nums_native" : "nums_sino", st, si, ti, cnt ? 2 : 1);
      if (cnt) add("counters", st, si, ti, 2);
    }
  })); });
  GUSE = use; return use;
}
const gStories = list => new Set((list || []).map(u => u.st.id)).size;
const gLevel = lv => lv === 0 ? "Starter" : lv === 1 ? "TOPIK 1" : "TOPIK 2";
let GOPEN = jget("ko-gopen", []), LASTG = "", GSEEN = jget("ko-gseen", {});   // groups left open; the card last opened, so coming back lands on it
async function grammarIndex() {
  document.title = "Grammar · effrtlss / korean"; $("lvl").textContent = "Grammar";
  const box = $("grammar");
  box.innerHTML = `<div class="libhead"><div><p class="eyebrow">Grammar</p><h2 id="grammar-h" class="libh">Grammar lessons</h2></div><span class="libn" id="gn"></span></div>
    <p class="wlead">Short lessons, one grammar point each. Open a group, then tap a lesson to learn it.</p><div id="glist"><p class="hint">Loading…</p></div>`;
  const use = await grammarUse();
  let used = 0;
  $("glist").innerHTML = KGROUPS.map(gr => {
    const on = gr.keys.filter(k => use[k] || ["order", "levels", "counters", "nums_native", "nums_sino"].includes(k)), later = gr.keys.filter(k => !on.includes(k));
    used += on.length;
    const row = k => { const g = KGRAMMAR[k]; return `<li><a class="grow" href="#grammar-${k}"><b lang="ko">${esc(g.t)}</b>${RZ(g.t)}<span class="gn">${esc(g.n)}</span><span class="gu">${GSEEN[k] ? `<span class="gtick" role="img" aria-label="opened">✓</span>` : ""}<span class="glv">${esc(gLevel(g.lv))}</span><svg class="gchevr" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></span></a></li>`; };
    const open = GOPEN.includes(gr.id) || gr.keys.includes(LASTG);
    return `<details class="ggroup" data-g="${esc(gr.id)}"${open ? " open" : ""}><summary><span class="gsum"><span class="gtop"><h3>${esc(gr.t)}</h3><span class="gcnt">${gr.keys.length} ${gr.keys.length === 1 ? "lesson" : "lessons"}</span></span><p class="gd">${esc(gr.d)}</p></span><svg class="gchev" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></summary><ul class="glist">${on.map(row).join("")}</ul>${later.length ? `<details class="glater"${later.includes(LASTG) ? " open" : ""}><summary>${later.length} more for later</summary><ul class="glist">${later.map(row).join("")}</ul></details>` : ""}</details>`;
  }).join("");
  $("gn").textContent = `${KGROUPS.reduce((n, gr) => n + gr.keys.length, 0)} lessons`;
  $("glist").querySelectorAll("details.ggroup").forEach(d => d.addEventListener("toggle", () => {
    const id = d.dataset.g; GOPEN = GOPEN.filter(x => x !== id); if (d.open) GOPEN.push(id); jset("ko-gopen", GOPEN); }));
  if (LASTG) { const a = $("glist").querySelector(`a[href="#grammar-${LASTG}"]`); if (a) { a.classList.add("glast"); requestAnimationFrame(() => a.scrollIntoView({block: "center"})); } }
}
/* the deeper card for sentence order: each sentence as tiles, Hangul, romanization and gloss, colored by job */
const ROLE = {s: "subject", o: "object", v: "verb"};
function orderTiles(ws, q) {
  // a sentence as word tiles, or (q "w") one word as its pieces, with a + between them
  const tile = ([ko, r, gl, rz], i) => `<span class="otile r-${r}"><b lang="ko">${esc(ko)}${q !== "w" && i === ws.length - 1 ? (q === "q" ? "?" : q === "p" ? "" : ".") : ""}</b><i class="rz">${esc(rz || romOf(ko))}</i><em>${esc(gl)}</em></span>`;
  return `<span class="otiles${q === "w" ? " pieces" : ""}">${ws.map((w, i) => (q === "w" && i ? `<span class="oplus" aria-hidden="true">+</span>` : "") + tile(w, i)).join("")}</span>`;
}
function orderSen([ws, en, q, fused]) {
  const say = q === "w" ? fused : ws.map(w => w[0]).join(" ") + (q === "q" ? "?" : q === "p" ? "" : ".");
  const fuse = q === "w" ? `<span class="ofuse"><span class="oarr" aria-hidden="true">→</span><b lang="ko">${esc(fused)}</b><i class="rz">${esc(romOf(fused))}</i></span>` : "";
  return `<li><button type="button" class="sp gsp" data-tts="${esc(say)}" data-rate="0.7" aria-label="Hear it"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z"/></svg></button><div><div class="orow">${orderTiles(ws, q)}${fuse}</div><p class="ge">${esc(en)}</p></div></li>`;
}
function deepHtml(deep, legend) {
  const lg = legend || [["s", "subject"], ["o", "object"], ["v", "verb"]];
  return `<p class="olegend" aria-hidden="true">${lg.map(([r, n]) => `<span class="r-${r}">${esc(n)}</span>`).join("")}</p>` + deep.map(sec => `<section class="osec"><h3>${esc(sec.h)}</h3><p class="op">${esc(sec.p)}</p>
    ${sec.en ? `<div class="ocmp"><p class="olab">${esc(sec.enLab || "English")}</p><span class="otiles">${sec.en.map(([w, r, gl]) => `<span class="otile r-${r}"><b>${esc(w)}</b><em>${esc(gl)}</em></span>`).join("")}</span><p class="olab">Korean</p><ul class="gex oex">${orderSen(sec.ko)}</ul></div>` : ""}
    ${sec.ex ? `<ul class="gex oex">${sec.ex.map(orderSen).join("")}</ul>` : ""}
    ${sec.more ? `<p class="omore">More: ${sec.more.map(k => KGRAMMAR[k] ? `<a href="#grammar-${k}"><span lang="ko">${esc(KGRAMMAR[k].t)}</span> ${esc(KGRAMMAR[k].n)}</a>` : "").filter(Boolean).join(" · ")}</p>` : ""}</section>`).join("");
}
async function grammarCard(k) {
  const g = KGRAMMAR[k]; if (!g) { location.hash = "#grammar"; return; } LASTG = k; if (!GSEEN[k]) { GSEEN[k] = Date.now(); jset("ko-gseen", GSEEN); }
  document.title = `${g.t} · Grammar · effrtlss / korean`; $("lvl").textContent = "Grammar";
  const gr = KGROUPS.find(x => x.keys.includes(k)), keys = KGROUPS.flatMap(x => x.keys), i = keys.indexOf(k);
  const ex = (g.x || []).map(([ko, en]) => `<li><button type="button" class="sp gsp" data-tts="${esc(ko)}" data-rate="0.7" aria-label="Hear it"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z"/></svg></button><div><p lang="ko">${esc(ko)}</p><p class="gr">${esc(HG.rom(ko))}</p><p class="ge">${esc(en)}</p></div></li>`).join("");
  const fm = (window.KGFORMS || {})[k];
  const forms = fm ? `<table class="gforms"><tbody>${fm.map(([w, f, e]) => `<tr><th>${esc(w)}</th><td lang="ko"><b>${esc(f)}</b>${RZ(f)}</td>${fm.some(r => r[2]) ? `<td lang="ko">${e ? `<span data-tts="${esc(e.split(/[ ,→]+/).pop())}" role="button" tabindex="0">${esc(e)}</span>${RZ(e)}` : ""}</td>` : ""}</tr>`).join("")}</tbody></table>` : "";
  $("grammar").innerHTML = `<p class="crback"><a href="#grammar">‹ Grammar lessons</a></p>
    <p class="eyebrow">Lesson · ${esc(gr ? gr.t : "Grammar")} · ${esc(gLevel(g.lv))}</p>
    <h2 class="gtitle" id="grammar-h"><b lang="ko">${esc(g.t)}</b>${RZ(g.t)}<span>${esc(g.n)}</span></h2><p class="gseen" id="gseenl"></p>
    <p class="lead">${esc(g.e)}</p>${forms}${g.deep ? deepHtml(g.deep, g.legend) : ""}
    ${ex ? `<p class="eyebrow">Examples</p><ul class="gex">${ex}</ul>` : ""}
    <div id="guse"></div>
    <nav class="gnav">${i > 0 ? `<a href="#grammar-${keys[i - 1]}">‹ <span lang="ko">${esc(KGRAMMAR[keys[i - 1]].t)}</span></a>` : "<span></span>"}${i < keys.length - 1 ? `<a href="#grammar-${keys[i + 1]}"><span lang="ko">${esc(KGRAMMAR[keys[i + 1]].t)}</span> ›</a>` : ""}</nav>`;
  const use = (await grammarUse())[k];
  if (!use) { $("guse").innerHTML = g.deep ? "" : `<p class="gnone">None of our stories use this one yet.</p>`; return; }
  const byStory = new Map(); use.forEach(u => { if (!byStory.has(u.st.id)) byStory.set(u.st.id, []); byStory.get(u.st.id).push(u); });
  $("gseenl").textContent = `Seen in ${byStory.size} ${byStory.size === 1 ? "story" : "stories"}`;
  $("guse").innerHTML = `<p class="eyebrow">In the stories</p><p class="gcount">${use.length} ${use.length === 1 ? "time" : "times"} in ${byStory.size} ${byStory.size === 1 ? "story" : "stories"}</p><ul class="guse">${[...byStory.values()].map(list => {
    const st = list[0].st, shown = list.slice(0, 2);
    return `<li><a class="gst" href="#${esc(st.id)}"><span lang="ko">${esc(st.title)}</span><i>${esc(st.en)}</i></a>${shown.map(u => { const sen = st.sentences[u.si]; const ko = sen.t.map((t, ti) => { const w = esc(t.z) + esc(t.p || ""); return ti >= u.ti && ti < u.ti + u.n ? `<mark>${w}</mark>` : w; }).join(" ");
      return `<p class="gsen"><span lang="ko" data-tts="${esc(sen.t.map(t => t.z + (t.p || "")).join(" "))}" role="button" tabindex="0">${ko}</span>${RZ(sen.t.map(t => t.z + (t.p || "")).join(" "))}<span class="ge">${enHtml(sen.en)}</span></p>`; }).join("")}${list.length > 2 ? `<p class="gmore">and ${list.length - 2} more</p>` : ""}</li>`;
  }).join("")}</ul>`;
}

/* ---------------------------------------------- labels the viewer can't enlarge: drawn as SVG at a fixed size */
function svgLabels() {
  const cv = document.createElement("canvas").getContext("2d");
  const draw = (el, text, px, wt) => {
    cv.font = `${wt} ${px}px ${getComputedStyle(document.body).getPropertyValue("--font-ui") || "system-ui"}`;
    const w = Math.ceil(cv.measureText(text).width) + 1, h = Math.round(px * 1.3);
    const ns = "http://www.w3.org/2000/svg", sv = document.createElementNS(ns, "svg");
    sv.setAttribute("viewBox", `0 0 ${w} ${h}`); sv.setAttribute("class", "lbl"); sv.setAttribute("aria-hidden", "true");
    sv.style.height = h + "px"; sv.style.width = w + "px";
    const t = document.createElementNS(ns, "text"); t.setAttribute("x", 0); t.setAttribute("y", Math.round(px * 0.98)); t.setAttribute("textLength", w - 1); t.setAttribute("lengthAdjust", "spacingAndGlyphs");
    t.style.font = `${wt} ${px}px var(--font-ui)`; t.textContent = text; sv.append(t);
    return sv;
  };
  document.querySelectorAll(".rseg button").forEach(b => { if (b.querySelector(".lbl")) return; const text = b.textContent.trim(); b.setAttribute("aria-label", text); b.textContent = ""; b.append(draw(b, text, 13, 500)); });
  document.querySelectorAll(".tg").forEach(b => { if (b.querySelector(".lbl")) return; const n = [...b.childNodes].find(x => x.nodeType === 3 && x.textContent.trim()); if (!n) return; const text = n.textContent.trim(); n.replaceWith(draw(b, text, 12, 500)); });
}
(document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(svgLabels);


/* ---------------------------------------------- writing whole blocks and words */
async function wordsIndex() {
  const D = await wordDeck(), deck = WSET === "b" && D.mine.length ? "b" : "s", list = (deck === "b" ? D.mine : D.starter).slice().sort((x, y) => x[1].length - y[1].length);
  if (deck !== WDECK) { WDECK = deck; store.set("ko-wdeck", deck); }
  const box = $("wwords"); if (!box) return;
  const done = list.filter(x => WWORDS[x[1]]).length, nx = list.find(x => !WWORDS[x[1]]);
  if ($("wcount")) $("wcount").textContent = `${done} of ${list.length} from memory`;
  box.innerHTML = `<div class="wnext">${nx ? `<a class="lk solid" href="#write-word-${nx[0]}">Next: <span lang="ko">${esc(nx[1])}</span> ›</a>` : `<span class="wall">All written from memory</span>`}<a class="lk wtest" href="#write-test">Test yourself</a></div>
    <p class="wlead">Whole words, with the same four steps as the letters. Short ones come first.</p>
    <div class="wwlist">${list.map(([id, w, en]) => `<a class="ww${WWORDS[w] ? " known" : ""}" href="#write-word-${id}"${WWORDS[w] ? ' aria-label="' + esc(w) + ', written from memory"' : ""}><b lang="ko">${esc(w)}</b><i>${esc((en || "").split(";")[0])}</i></a>`).join("")}</div>`;
}
const V_RIGHT = "ㅏㅐㅑㅒㅓㅔㅕㅖㅣ", V_DOWN = "ㅗㅛㅜㅠㅡ";
const fit2 = (st, x0, y0, x1, y1) => st.map(s => s.map(([x, y]) => [+(x0 + x / 100 * (x1 - x0)).toFixed(1), +(y0 + y / 100 * (y1 - y0)).toFixed(1)]));
function blockStrokes(ch) {
  const b = HG.blocks(ch)[0]; if (!b) return [];
  const B = KSTROKES.B, F = b.jong, y0 = 4, y1 = F ? 58 : 96, out = [];
  if (V_RIGHT.includes(b.jung)) { out.push(...fit2(B[b.cho], 2, y0, 58, y1), ...fit2(B[b.jung], 40, y0, 100, y1)); }
  else if (V_DOWN.includes(b.jung)) { const m = y0 + (y1 - y0) * 0.56; out.push(...fit2(B[b.cho], 16, y0, 84, m), ...fit2(B[b.jung], 4, y0 + (y1 - y0) * 0.36, 96, y1)); }
  else { out.push(...fit2(B[b.cho], 4, y0, 56, y0 + (y1 - y0) * 0.56), ...fit2(B[b.jung], 2, y0, 100, y1)); }
  if (F) { const cl = HG.CLUSTER[F]; if (cl) out.push(...fit2(B[cl[0]], 6, 58, 52, 98), ...fit2(B[cl[1]], 48, 58, 94, 98)); else out.push(...fit2(B[F], 14, 58, 86, 98)); }
  return out;
}
const WWORDS = jget("ko-wwords", {});
const okWord = w => /^[가-힣]{1,4}$/.test(w) && [...w].every(ch => blockStrokes(ch).length);
async function wordDeck() {
  const SW = await loadStarter(), mine = BANK.map(b => [b.id, b.w.replace(/[-^]/g, ""), b.en]).filter(x => okWord(x[1]));
  return {starter: SW.filter(x => okWord(x[1])), mine};
}
function wordPreview(w, i, show) { return `<div class="wblocks">${[...w].map((ch, k) => `<span class="wb${k < i ? " done" : k === i ? " cur" : ""}" lang="ko">${k < i || show ? esc(ch) : ""}</span>`).join("")}</div>`; }
async function writeWord(id) {
  const D = await wordDeck(), all = [...D.mine, ...D.starter], item = all.find(x => x[0] === id);
  if (!item) { location.hash = "#write"; return; }
  const [, w, en] = item, list = (D.mine.some(x => x[0] === id) ? D.mine : D.starter), pos = list.findIndex(x => x[0] === id), nx = list[pos + 1];
  document.title = `${w} · Write · effrtlss / korean`; $("lvl").textContent = "Write";
  const step = Math.min(3, (jget("ko-wwstep", {})[w] || 0));
  $("write").innerHTML = `<p class="crback"><a href="#write">‹ Write</a></p>
    <div class="wcard"><div class="wtop"><span class="wmean">${esc(en)}</span><button type="button" class="lk mini" data-tts="${esc(w)}">${SAY}Hear it</button></div>
    <div id="wprev"></div>
    <div class="rseg kws" role="group" aria-label="How much help">${WSTEPS.map(([k, n], i) => `<button type="button" data-ws="${i}" aria-pressed="${i === step}">${i + 1}. ${n}</button>`).join("")}</div>
    <div class="wpad" id="wpad"></div><p class="wmsg" aria-live="polite"></p><div id="wdone"></div></div>`;
  const msg = t => { $("write").querySelector(".wmsg").textContent = t; };
  const go = s => {
    const st = jget("ko-wwstep", {}); st[w] = s; jset("ko-wwstep", st);
    $("write").querySelectorAll("[data-ws]").forEach(b => b.setAttribute("aria-pressed", +b.dataset.ws === s)); $("wdone").innerHTML = "";
    const blocks = [...w]; let i = 0, wclean = true;
    const one = () => {
      $("wprev").innerHTML = wordPreview(w, i, s < 3);
      if (i >= blocks.length) {
        if (s < 3) { msg(`Well done. Next: ${WSTEPS[s + 1][1]}.`); setTimeout(() => go(s + 1), 900); return; }
        if (!wclean) { WHELP[w] = Date.now(); jset("ko-whelp", WHELP); msg(""); $("wdone").innerHTML = helpCard(); $("wdone").querySelector("[data-wretry]").addEventListener("click", () => go(3)); return; }
        WWORDS[w] = Date.now(); jset("ko-wwords", WWORDS); if (WHELP[w]) { delete WHELP[w]; jset("ko-whelp", WHELP); } msg(""); sayText(w);
        $("wdone").innerHTML = doneCard({t: `<span lang="ko">${esc(w)}</span> written from memory`, sub: esc(en), prog: [list.filter(x => WWORDS[x[1]]).length, list.length, D.mine.some(x => x[0] === id) ? "of your words written" : "Starter words written"],
          acts: `${nx ? `<a class="lk solid" href="#write-word-${nx[0]}">Next word: <span lang="ko">${esc(nx[1])}</span></a>` : ""}<a class="lk" href="#write-test">Test yourself</a>`});
        return;
      }
      const ch = blocks[i], strokes = blockStrokes(ch);
      if (s === 0) { demo($("wpad"), ch, {strokes}); msg(`Block ${i + 1} of ${blocks.length}. Watch, then tap Next block.`);
        $("wpad").insertAdjacentHTML("beforeend", `<p class="wnext"><button type="button" class="lk solid" id="wnb">${i < blocks.length - 1 ? "Next block ›" : "Go on to Trace ›"}</button></p>`);
        $("wnb").addEventListener("click", () => { i++; if (i >= blocks.length) go(1); else one(); }); return; }
      msg(`Block ${i + 1} of ${blocks.length}: ${s === 1 ? "trace over the grey block" : s === 2 ? "write it; a hint shows after two misses" : "write it from memory, with no guide"}.`);
      tracer($("wpad"), ch, WSTEPS[s][0], clean => { if (s === 3 && !clean) wclean = false; $("wpad").querySelector("svg").classList.add("won"); setTimeout(() => { i++; one(); }, 450); }, strokes);
    };
    one();
  };
  $("write").querySelectorAll("[data-ws]").forEach(b => b.addEventListener("click", () => go(+b.dataset.ws)));
  go(step);
}
async function writeTest() {
  const D = await wordDeck(), pool = D.mine.length >= 5 ? D.mine : D.starter, words = shuffle(pool.slice()).slice(0, 5);
  document.title = "Writing test · effrtlss / korean"; $("lvl").textContent = "Write";
  let n = 0, right = 0;
  const next = () => {
    if (n >= words.length) {
      $("write").innerHTML = `<p class="crback"><a href="#write">‹ Write</a></p>` + doneCard({soft: right < 3, t: `${right} of ${words.length} written clean`, sub: right === words.length ? "Every word from memory, no hints." : "A word counts as clean when no stroke needed a second try.",
        prog: [Object.keys(WWORDS).length, D.starter.length + D.mine.length, "words written from memory"], acts: `<button type="button" class="lk solid" id="wtagain">Another test</button><a class="lk" href="#write">All writing</a>`});
      $("wtagain").addEventListener("click", writeTest); return;
    }
    const [, w, en] = words[n], blocks = [...w]; let i = 0, clean = true;
    $("write").innerHTML = `<p class="crback"><a href="#write">‹ Write</a></p><div class="wcard"><p class="fprog">Word ${n + 1} of ${words.length}</p>
      <div class="wtop"><span class="wmean">${esc(en)}</span><button type="button" class="lk mini" data-tts="${esc(w)}">${SAY}Hear it</button></div><div id="wprev"></div><div class="wpad" id="wpad"></div><p class="wmsg" aria-live="polite">Listen, then write the word from memory, one block at a time.</p></div>`;
    sayText(w);
    const one = () => { $("wprev").innerHTML = wordPreview(w, i, false);
      if (i >= blocks.length) { if (clean) { right++; WWORDS[w] = Date.now(); jset("ko-wwords", WWORDS); } $("write").querySelector(".wmsg").innerHTML = `${clean ? "Clean." : "Done, with a retry."} <b lang="ko">${esc(w)}</b>`; setTimeout(() => { n++; next(); }, 1100); return; }
      tracer($("wpad"), blocks[i], "hints", () => { i++; one(); }, blockStrokes(blocks[i]), () => { clean = false; }); };
    one();
  };
  next();
}

/* ---------------------------------------------- finishing: the score counts up, the red effrtlss chop stamps down, what you gained, one next step */
const CHOP = (txt, cls) => `<span class="chop${cls ? " " + cls : ""}" aria-hidden="true"><span lang="ko">${txt}</span></span>`;
function thud() {
  try { ACX = ACX || new (window.AudioContext || window.webkitAudioContext)(); const t = ACX.currentTime, o = ACX.createOscillator(), g = ACX.createGain();
    o.type = "sine"; o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(70, t + 0.18);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.16, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
    o.connect(g); g.connect(ACX.destination); o.start(t); o.stop(t + 0.3); } catch {}
}
function finishMoment(o) {
  const old = $("kfin"); if (old) old.remove();
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const d = document.createElement("div"); d.id = "kfin"; d.className = "kfin"; d.setAttribute("role", "dialog"); d.setAttribute("aria-modal", "true"); d.setAttribute("aria-label", o.label || "Finished");
  d.innerHTML = `<div class="kfin-box${o.pass ? "" : " soft"}">
    <p class="eyebrow">${esc(o.kicker || "Finished")}</p>${o.title ? `<p class="kfin-title" lang="ko">${esc(o.title)}</p>${RZ(o.title)}` : ""}
    <div class="kfin-score"><span class="kfin-n"><b id="kfin-r">0</b><span>/ ${o.total}</span></span>${o.pass ? CHOP(o.chop || "완", "kfin-chop" + (calm ? " still" : "")) : ""}</div>
    <p class="kfin-msg">${o.msg}</p>
    ${o.gained ? `<p class="kfin-gain">${o.gained}</p>` : ""}
    ${o.missed && o.missed.length ? `<div class="kfin-miss"><p class="eyebrow">To review</p><ul>${o.missed.map(m => `<li>${m}</li>`).join("")}</ul></div>` : ""}
    <div class="kfin-acts">${o.next ? (o.next.fn ? `<button type="button" class="lk solid kfin-next">${esc(o.next.label)} ›</button>` : `<a class="lk solid kfin-next" href="${esc(o.next.href)}">${esc(o.next.label)} ›</a>`) : ""}<button type="button" class="lnk kfin-stay">${esc(o.stay || "Stay here")}</button></div></div>`;
  document.body.appendChild(d);
  const close = () => d.remove();
  d.addEventListener("click", ev => { if (ev.target === d || ev.target.closest(".kfin-stay")) { close(); if (ev.target.closest(".kfin-stay") && o.onStay) o.onStay(); } if (ev.target.closest(".kfin-next")) { close(); if (o.next && o.next.fn) o.next.fn(); } });
  const r = $("kfin-r"), steps = Math.max(1, o.right), dur = calm ? 0 : Math.min(900, 120 * steps);
  if (!dur) r.textContent = o.right; else { const t0 = performance.now(); const tick = now => { const k = Math.min(1, (now - t0) / dur); r.textContent = Math.round(k * o.right); if (k < 1) requestAnimationFrame(tick); }; requestAnimationFrame(tick); }
  if (o.pass) setTimeout(() => { d.querySelector(".kfin-chop")?.classList.add("down"); thud(); }, calm ? 0 : dur + 150); else chime();
  setTimeout(() => d.querySelector(".kfin-next, .kfin-stay")?.focus({preventScroll: true}), 60);
}

/* ---------------------------------------------- the finish moment: a drawn check, a soft two-note chime, progress and what's next */
let ACX = null;
function chime() {
  try { ACX = ACX || new (window.AudioContext || window.webkitAudioContext)(); const t = ACX.currentTime;
    [[659.3, 0], [987.8, 0.12]].forEach(([f, d]) => { const o = ACX.createOscillator(), g = ACX.createGain(); o.type = "sine"; o.frequency.value = f;
      g.gain.setValueAtTime(0, t + d); g.gain.linearRampToValueAtTime(0.07, t + d + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.55);
      o.connect(g); g.connect(ACX.destination); o.start(t + d); o.stop(t + d + 0.6); }); } catch {}
}
function helpCard(more) {
  return `<div class="kdone soft khelp"><p class="kd-t">Written with help</p><p class="kd-s">It counts as written from memory when you get through with no hints and only a slip or two.${more || ""}</p><p class="kd-acts"><button type="button" class="lk solid" data-wretry>Try again from memory</button></p></div>`;
}
function doneCard(o) {
  chime();
  const pc = o.prog ? Math.round(100 * o.prog[0] / Math.max(1, o.prog[1])) : 0;
  return `<div class="kdone${o.soft ? " soft" : ""}"><svg class="kd-mark" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="17"/><path d="M12.5 20.5l5 5 10-11"/></svg>
    <p class="kd-t">${o.t}</p>${o.sub ? `<p class="kd-s">${o.sub}</p>` : ""}
    ${o.prog ? `<div class="kd-bar" role="img" aria-label="${o.prog[0]} of ${o.prog[1]} ${esc(o.prog[2])}"><i style="width:${pc}%"></i></div><p class="kd-p">${o.prog[0]} of ${o.prog[1]} ${esc(o.prog[2])}</p>` : ""}
    ${o.acts ? `<p class="kd-acts">${o.acts}</p>` : ""}</div>`;
}

/* ---------------------------------------------- routing */
function view(name) {
  ["hangul", "stories", "grammar", "dict", "write", "cards", "credits", "progress"].forEach(k => $(k).hidden = k !== name); $("progbtn").setAttribute("aria-pressed", name === "progress"); if (name !== "cards") DS.close();
  document.querySelector(".kfoot").hidden = name === "credits"; $("rd").hidden = name !== "rd"; $("bar").hidden = name !== "rd"; $("tabs").hidden = false;
  document.querySelectorAll("#tabs a").forEach(a => a.toggleAttribute("aria-current", a.dataset.tab === (name === "rd" ? "stories" : name)));
  if (name !== "rd") { stopAll(); whole = false; paused = false; cur = -1; if (S) mark(); }
}
let lastH = "";
async function route() {
  const h = decodeURIComponent(location.hash.slice(1));
  shut(); peeks = 0;
  if (!h) { const any = KCOURSE.some(L => CDONE[L.id]) || Object.keys(state).length; if (!any) { view("hangul"); hangulIndex(); } else { view("stories"); stories(); } return; }
  if (h === "credits") { view("credits"); document.title = "Sources & credits · effrtlss / korean"; $("lvl").textContent = "Credits"; const b = document.querySelector(".crback a"); const p = lastH && lastH !== "credits" ? lastH : "hangul"; b.href = "#" + p; b.textContent = "‹ Back"; window.scrollTo(0, 0); return; }
  lastH = h;
  if (h === "hangul") { view("hangul"); hangulIndex(); window.scrollTo(0, 0); return; }
  if (h.startsWith("hangul-")) { view("hangul"); lesson(h.slice(7)); window.scrollTo(0, 0); return; }
  if (h === "stories") { view("stories"); stories(); return; }
  if (h === "grammar") { view("grammar"); grammarIndex(); window.scrollTo(0, 0); return; }
  if (h.startsWith("grammar-")) { view("grammar"); grammarCard(h.slice(8)); window.scrollTo(0, 0); return; }
  if (h === "dict" || h.startsWith("dict-")) { view("dict"); await dict(); const id = +h.slice(5); if (id) inspectEntry(id); return; }
  if (h === "write-test") { view("write"); writeTest(); window.scrollTo(0, 0); return; }
  if (h.startsWith("write-word-")) { view("write"); writeWord(+h.slice(11)); window.scrollTo(0, 0); return; }
  if (h === "write" || h.startsWith("write-")) { view("write"); write([...KSTROKES.ORDER][+h.slice(6) - 1]); return; }
  if (h === "cards") { view("cards"); await cards(); return; }
  if (h === "progress") { view("progress"); await progressPage(); window.scrollTo(0, 0); return; }
  await loadIndex();
  const e = IDX.find(x => x.id === h); if (!e) { view("stories"); stories(); return; }
  view("rd"); window.scrollTo(0, 0);
  S = await fetch(`stories/${e.id}.json`, {cache: "no-cache"}).then(r => r.json());
  if (S.pack) { const P = S.pack; P.rows.forEach(r => { if (!BYID.has(r[0])) BYID.set(r[0], {id: r[0], w: r[1], h: r[2], p: r[3], lv: r[4], en: r[5], o: r[6], said: r[7], rank: r[8], rom: r[9], st: r[10]}); });
    Object.entries(P.det).forEach(([k, v]) => { PDET[k] = v; }); Object.entries(P.kin).forEach(([c, v]) => { PKIN[c] = v; }); HJP = Object.assign(HJP || {}, P.hj); delete S.pack; }
  cur = -1; renderStory();
}
addEventListener("hashchange", () => route().then(svgLabels));
syncRom(); count(); route().then(svgLabels);
(window.requestIdleCallback || (f => setTimeout(f, 4000)))(() => loadHanja(), {timeout: 8000});
