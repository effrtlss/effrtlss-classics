/* effrtlss / mandarin: the library and the reader.
   Data (made by tools/build.py): data/stories-index.json (the catalogue), stories/hsk<n>/<id>.json (one story),
   data/search-index-<starter|hsk<n>>.json (search shards, loaded when a search starts).
   Words open the Word Inspector: meaning, word-by-word breakdown, each character's parts (Make Me a Hanzi, through
   cyx.js), Listen, Write it and Save. Saved words share one list with saved chengyu (cyx.js, "cy-saved"),
   which feeds the flash cards and the Anki CSV.
   Sound: the device's own Chinese voice (Web Speech, zh-CN), the reader's only voice (Joel, Dec 29). While it reads,
   the sentence is highlighted, and the word too wherever the voice reports word boundaries.
   Reading progress lives in this browser: localStorage "rd-state" ({id: "reading" | "done"}). */
{
const $ = id => document.getElementById(id);
const root = document.documentElement;
const RD = root.dataset.rd || "/readers/";
const CARDS = root.dataset.cards || "/chengyu/cards/";
const LIST = root.dataset.list || "My list";
const HAN = /[\u3400-\u9fff\uf900-\ufaff]/;
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]));
const store = {get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} }};
const SAY = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4zm12.5 3a4.5 4.5 0 0 0-2.5-4v8a4.5 4.5 0 0 0 2.5-4z"/></svg>`;
const PLAY = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l13-7.5z"/></svg>`;
const PAUSE = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4h4v16H6zM14 4h4v16h-4z"/></svg>`;
const AGAIN = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5V1L7 6l5 5V7a5 5 0 1 1-5 5H5a7 7 0 1 0 7-7z"/></svg>`;
let IDX = [], S = null, P = null;
const isSaved = z => window.CYX ? CYX.isSaved(z) : false;
const toast = m => window.CYX && CYX.toast(m);

/* ---------------------------------------------- reading state */
const state = (() => { try { return JSON.parse(store.get("rd-state") || "{}") || {}; } catch { return {}; } })();
const setState = (id, v) => { if (typeof act === "function") act(); if (state[id] === "done" && v === "reading") return; state[id] = v; store.set("rd-state", JSON.stringify(state)); };

/* ---------------------------------------------- the mastery ladder (all in this browser, no streaks)
   Per story, one seal for each way it was read through to the end of the quiz:
   Bilingual = Read, Guided Pinyin = Decoded, Character Only = Independent, Listening Only with every answer right
   and no Peek = Mastered. Listening with every answer right and 1-2 peeks is an Assisted Listen. A Full Run with
   every answer right clears the whole pool. "Recycled" words: saved in one story, met again in another. */
const LADDER = [["bi", "Read"], ["py", "Decoded"], ["zh", "Independent"], ["li", "Mastered"]];
const jget = (k, d) => { try { return JSON.parse(store.get(k) || "null") || d; } catch { return d; } };
const prog = jget("rd-prog", {}), origin = jget("rd-origin", {}), recycled = new Set(jget("rd-recycled", []));
/* Progress tracking (from Jan 2 2027; all in this browser): days with any study "rd-days" [day numbers], quiz totals
   "rd-quiz" {r, n, k}, words looked up "rd-looked" [words]. A day number counts local days. */
const dayNo = t => Math.floor(((t || Date.now()) - new Date(t || Date.now()).getTimezoneOffset() * 6e4) / 864e5);
function act() { const d = jget("rd-days", []), t = dayNo(); if (d[d.length - 1] !== t) { d.push(t); store.set("rd-days", JSON.stringify(d.slice(-800))); } }
const saveProg = () => { store.set("rd-prog", JSON.stringify(prog)); store.set("rd-origin", JSON.stringify(origin)); store.set("rd-recycled", JSON.stringify([...recycled])); };
const pOf = id => prog[id] || (prog[id] = {m: {}});
function seals(id, withLabel) {
  const m = (prog[id] || {}).m || {}, top = LADDER.filter(([k]) => m[k]).pop();
  return `<span class="seals" title="${esc(LADDER.map(([k, n]) => n + (m[k] ? " ✓" : "")).join(" · "))}">${LADDER.map(([k, n]) => `<span class="seal s-${k}${m[k] ? " on" : ""}" aria-label="${esc(n)}${m[k] ? ", earned" : ", not yet"}"></span>`).join("")}${withLabel ? `<span class="slab">${top ? esc(top[1]) : "No seals yet"}</span>` : ""}</span>`;
}

/* ---------------------------------------------- the device voice
   Each utterance gets a number; stop() moves the number on, so the "ended" that a cancel fires can never start the
   next sentence. Boundary events (where the voice gives them) report how far it has read. */
const tts = {
  ok: "speechSynthesis" in window,
  voice: null, gen: 0,
  pick() { if (!this.ok) return; const v = speechSynthesis.getVoices(); this.voice = v.find(x => /^zh[-_]CN/i.test(x.lang)) || v.find(x => /^zh/i.test(x.lang)) || null; },
  say(text, rate, end, onb) {
    if (!this.ok) { toast("This device has no Chinese voice"); end && end(); return null; }
    this.stop(); this.pick(); const g = this.gen;
    const u = new SpeechSynthesisUtterance(text); u.lang = "zh-CN"; if (this.voice) u.voice = this.voice; u.rate = 0.85 * (rate || 0.5);
    u.onend = () => { if (g === this.gen) end && end(); }; u.onerror = () => { if (g === this.gen) end && end(); };
    u.onboundary = ev => { if (g === this.gen && onb && ev.charIndex != null) onb(ev.charIndex, ev.charLength || 1); };
    if (speechSynthesis.paused) speechSynthesis.resume();
    speechSynthesis.speak(u); return u;
  },
  stop() { this.gen++; if (this.ok) speechSynthesis.cancel(); }
};
if (tts.ok) speechSynthesis.onvoiceschanged = () => tts.pick();

/* ---------------------------------------------- settings: reading mode, size, speed */
const MODES = ["li", "zh", "py", "bi"];
const set = {
  mode: MODES.includes(store.get("rd-mode")) ? store.get("rd-mode") : "bi",
  py: store.get("rd-py") !== "0",
  gl: store.get("rd-gl") !== "0",
  zs: +(store.get("rd-zs2") || 24),
  rate: +(store.get("rd-rate2") || 1)
};
const RATES = [0, 0.25, 0.5, 0.75, 1, 2];   // 0 = word by word (slowest); then Joel's choices: quarter, half, three-quarter, normal, double
// iPhones and iPads read no slower than half speed, so there word by word takes the place of quarter speed
const IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const RATE_LABEL = {0: "Slow", 0.25: "¼x", 0.5: "½x", 0.75: "¾x", 1: "1x", 2: "2x"};
function paint() {
  const sens = $("sens"); if (!sens) return;
  const li = set.mode === "li";
  sens.classList.toggle("listen", li);
  sens.classList.toggle("nopy", !set.py); sens.classList.toggle("nogl", !set.gl);
  sens.style.setProperty("--zs", set.zs + "px");
  $("tg-py").setAttribute("aria-pressed", !li && set.py); $("tg-gl").setAttribute("aria-pressed", !li && set.gl);
  $("tg-py").querySelector(".st").textContent = !li && set.py ? "On" : "Off"; $("tg-gl").querySelector(".st").textContent = !li && set.gl ? "On" : "Off";
  $("tg-py").disabled = $("tg-gl").disabled = li;
  document.querySelectorAll("[data-mode]").forEach(b => b.setAttribute("aria-pressed", b.dataset.mode === set.mode));
  $("zs").value = set.zs;
  $("rate").textContent = RATE_LABEL[set.rate] || set.rate + "x";
  store.set("rd-mode", set.mode); store.set("rd-py", set.py ? "1" : "0"); store.set("rd-gl", set.gl ? "1" : "0"); store.set("rd-zs2", set.zs); store.set("rd-rate2", set.rate);
}
let peeks = 0;
function paintPeeks() { const p = $("peekn"); if (p) p.textContent = set.mode === "li" ? (peeks ? `${peeks} ${peeks === 1 ? "peek" : "peeks"} this round` : "No peeks yet") : ""; }
function mode(m) { if (m !== set.mode) peeks = 0; set.mode = m; if (m !== "li") { set.py = m !== "zh"; set.gl = m === "bi"; } document.querySelectorAll(".sen.peek").forEach(x => x.classList.remove("peek")); paint(); }
document.querySelectorAll("[data-mode]").forEach(b => b.addEventListener("click", () => mode(b.dataset.mode)));
const fromToggles = () => { set.mode = !set.py && !set.gl ? "zh" : set.py && !set.gl ? "py" : set.py && set.gl ? "bi" : "custom"; paint(); };
$("tg-py").addEventListener("click", () => { set.py = !set.py; fromToggles(); });
$("tg-gl").addEventListener("click", () => { set.gl = !set.gl; fromToggles(); });
$("zs").addEventListener("input", e => { set.zs = +e.target.value; paint(); });
$("zs-").addEventListener("click", () => { set.zs = Math.max(18, set.zs - 2); paint(); });
$("zs+").addEventListener("click", () => { set.zs = Math.min(40, set.zs + 2); paint(); });
set.rate = RATES.reduce((a, b) => Math.abs(b - set.rate) < Math.abs(a - set.rate) ? b : a, 1);   // snap a stored speed to the choices
if (IOS) { const q = document.querySelector('#speeds [data-rate="0.25"]'); if (q) q.hidden = true; if (set.rate === 0.25) set.rate = 0; }
// speed: the button opens five choices; a change applies from the next sentence (the device voice cannot change mid-sentence)
$("rsetb").addEventListener("click", () => { const r = $("rset"), open = r.hidden; r.hidden = !open; $("rsetb").setAttribute("aria-expanded", open); if (open) { $("speeds").hidden = true; $("rate").setAttribute("aria-expanded", false); } });
$("rate").addEventListener("click", () => { $("rset").hidden = true; $("rsetb").setAttribute("aria-expanded", false); const s = $("speeds"); s.hidden = !s.hidden; $("rate").setAttribute("aria-expanded", !s.hidden); });
$("speeds").addEventListener("click", ev => { const b = ev.target.closest("[data-rate]"); if (!b) return; set.rate = +b.dataset.rate; paint(); paintSpeeds(); if (speaking) { const n = cur, w = whole, r = reached; playSen(n, w, r); } });
function paintSpeeds() { document.querySelectorAll("[data-rate]").forEach(b => b.setAttribute("aria-pressed", +b.dataset.rate === set.rate)); }
paintSpeeds();

/* ---------------------------------------------- sentence audio
   Pause stops the voice at once (a cancel, since iPhones do not pause speech reliably) and remembers the last word
   it reached; Resume carries on from that word, or from the start of the sentence where the voice gives no words. */
let cur = -1, whole = false, speaking = false, paused = false, from = 0, reached = 0;
const sentText = n => S.sentences[n].t.map(t => t.z).join("");
const going = () => speaking;
function spans(n) { let o = 0; return S.sentences[n].t.map((t, ti) => { const a = o; o += t.z.length; return [a, o, ti]; }); }
function sayWordAt(n, ci) {
  document.querySelectorAll(".tk.say").forEach(x => x.classList.remove("say"));
  const hit = spans(n).find(([a, b]) => ci >= a && ci < b && S.sentences[n].t[0]); if (!hit) return;
  const el = document.querySelector(`[data-w="${n}.${hit[2]}"]`); if (el) el.classList.add("say");
}
function mark() {
  document.querySelectorAll(".sen").forEach((li, i) => li.classList.toggle("on", i === cur));
  if (!speaking) document.querySelectorAll(".tk.say").forEach(x => x.classList.remove("say"));
  $("play").innerHTML = speaking && whole ? PAUSE : PLAY;
  $("play").setAttribute("aria-label", speaking && whole ? "Pause the story" : "Play the whole story");
  $("pos").textContent = `${cur < 0 ? 0 : cur + 1} / ${S ? S.sentences.length : 0}`;
  // the bar at the bottom: Pause / Resume within reach whenever something is playing or paused
  const nb = $("nowbar"), live = speaking || paused;
  nb.hidden = !live || $("rd").hidden; root.classList.toggle("nb-on", !nb.hidden);
  if (live) {
    $("nb-pp").innerHTML = speaking ? `${PAUSE}<span>Pause</span>` : `${PLAY}<span>Resume</span>`;
    $("nb-pp").setAttribute("aria-label", speaking ? "Pause" : "Resume");
    $("nb-t").textContent = `${speaking ? "Sentence" : "Paused at sentence"} ${cur + 1} of ${S.sentences.length}${whole ? "" : " · just this one"}`;
  }
}
let wbTimer = 0;
function stopAll() { tts.stop(); clearTimeout(wbTimer); speaking = false; }
/* Word by word: each word on its own at the slowest speed the voice allows, with a short gap between words and a
   longer one at punctuation. Pause, Resume and Read from here work the same way. */
function playWords(n, ti) {
  const sp = spans(n), ts = S.sentences[n].t, g = tts.gen;
  const step = i => {
    if (!speaking) return;
    if (i >= ts.length) { speaking = false; reached = 0; next(); return; }
    const t = ts[i];
    if (!t.d) { wbTimer = setTimeout(() => step(i + 1), 520); return; }
    reached = sp[i][0]; sayWordAt(n, reached);
    tts.say(t.z, 0.5, () => { wbTimer = setTimeout(() => step(i + 1), 280); });
  };
  step(ti);
}
function pauseAll() { if (!speaking) return; stopAll(); paused = true; mark(); }
function resume() { if (cur < 0) return; playSen(cur, whole, reached); follow(); }
function next() { if (whole && cur < S.sentences.length - 1) { playSen(cur + 1, true); follow(); } else { whole = false; paused = false; speaking = false; cur = -1; mark(); } }
function playSen(n, all, at) {
  stopAll(); cur = n; whole = !!all; paused = false;
  const text = sentText(n); from = at > 0 && at < text.length ? at : 0; reached = from;
  speaking = true;
  if (set.rate === 0) { const ti = spans(n).findIndex(([a, b]) => from >= a && from < b); mark(); playWords(n, Math.max(0, ti)); return; }
  tts.say(text.slice(from), set.rate, () => { speaking = false; reached = 0; next(); }, ci => { reached = from + ci; sayWordAt(n, from + ci); });
  if (from) sayWordAt(n, from);
  mark();
}
$("nb-pp").addEventListener("click", () => { if (speaking) pauseAll(); else resume(); });
$("nb-x").addEventListener("click", () => { stopAll(); whole = false; paused = false; cur = -1; mark(); });
function follow() {
  const li = document.querySelectorAll(".sen")[cur]; if (!li) return;
  const r = li.getBoundingClientRect(), top = $("bar").getBoundingClientRect().bottom;
  if (r.top < top + 8 || r.bottom > innerHeight - 90) li.scrollIntoView({block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth"});
}
$("play").addEventListener("click", () => {
  if (whole && speaking) { pauseAll(); return; }
  if (whole && paused && cur >= 0) { resume(); return; }
  playSen(cur < 0 ? 0 : cur, true); follow();
});
$("stop").addEventListener("click", () => { stopAll(); whole = false; paused = false; cur = -1; mark(); });
// the space bar pauses and resumes too (on a computer)
document.addEventListener("keydown", ev => { if (ev.key !== " " || $("rd").hidden || ev.target.closest("input,button,select,textarea,[data-w],[data-lx]") || !$("sheet").hidden) return;
  if (speaking) { ev.preventDefault(); pauseAll(); } else if (paused) { ev.preventDefault(); resume(); } });
function sayWord(z) { tts.say(z, set.rate); }

/* ---------------------------------------------- the story */
function tokenHtml(t, si, ti) {
  if (!t.d) return `<span class="pu" aria-hidden="true"><b>${esc(t.z)}</b></span>`;
  return `<span class="tk${t.k ? " k" : ""}" role="button" tabindex="0" data-w="${si}.${ti}" aria-label="${esc(t.z)}, ${esc(t.d)}"><i>${esc(t.d)}</i><b lang="zh-Hans">${esc(t.z)}</b></span>`;
}
// each word with the punctuation that follows it (and an opening quote with the word after it)
function groups(ts) {
  const out = []; let open = [];
  ts.forEach((t, ti) => {
    if (!t.d && /^[“‘《（(]$/.test(t.z)) { open.push([t, ti]); return; }
    if (!t.d && out.length && !open.length) { out[out.length - 1].push([t, ti]); return; }
    out.push(open.concat([[t, ti]])); open = [];
  });
  if (open.length) out.push(open);
  return out;
}
function storyCounts(st) {
  const toks = st.sentences.flatMap(x => x.t).filter(t => [...t.z].some(c => HAN.test(c)));
  const all = toks.flatMap(t => [...t.z].filter(c => HAN.test(c)));
  return `${all.length} characters · ${new Set(all).size} unique · ${toks.length} words`;
}
function renderStory() {
  document.title = `${S.zh} · effrtlss / mandarin`;
  $("lvl").textContent = S.level || `HSK ${S.hsk}`;
  const nx = nextInTrack();
  $("story").innerHTML = `
    ${S.series ? `<p class="chap"><span>${esc(S.series.en)}</span><b lang="zh-Hans">${esc(S.series.zh)}</b><i>Chapter ${esc(S.series.ch)}${chapters().length > 1 ? ` of ${chapters().length}` : ""}</i></p>` : ""}
    ${resumeAt() ? `<p class="resume"><button type="button" class="lk solid" data-resume="${resumeAt()}">Pick up at sentence ${resumeAt() + 1} ›</button></p>` : ""}
    <p class="meta"><span class="pill">${esc(S.level || "HSK " + S.hsk)} · ${esc(S.series ? "Serial" : S.track || S.genre)}</span><span>~${esc(S.minutes)} min read</span><span>${storyCounts(S)}</span>${S.onList != null ? `<span>${esc(onList(S))}</span>` : ""}</p>
    <p class="hint">· Tap any word to inspect its radicals &amp; meaning. Underlined words are the story’s key words.</p>
    <h2 lang="zh-Hans">${esc(S.zh)}</h2><p class="en-t">${esc(S.en)}</p>
    <p class="sum">${esc(S.summary)}</p>
    <ol class="sens" id="sens">${S.sentences.map((s, si) => `<li class="sen">
      <button type="button" class="sp" data-sen="${si}" aria-label="Listen to sentence ${si + 1}">${SAY}</button>
      <div class="lrow"><span class="num">${si + 1}</span><button type="button" class="lk mini" data-sen="${si}">${AGAIN}Replay</button><button type="button" class="lk mini" data-peek="${si}" aria-pressed="false">Peek</button></div>
      <div class="zl" lang="zh-Hans">${groups(s.t).map(g => `<span class="gp">${g.map(([t, ti]) => tokenHtml(t, si, ti)).join("")}</span>`).join("")}</div>
      <p class="rtr">${esc(s.en)}</p></li>`).join("")}</ol>
    ${S.series ? chapNav() : nx ? `<a class="nexttrack" href="#${esc(nx.id)}"><span>Next in ${esc(nx.track)}</span><b lang="zh-Hans">${esc(nx.title)}</b><i>${esc(nx.subtitle)} · ${esc(nx.level)}</i></a>` : ""}`;
  newSet(); jumpIn(); lexicon(); paint(); mark(); count(); ladderLine();
  setState(S.id, "reading");
  // load what the Word Inspector needs while the reader is reading, so a tapped word opens at once
  (window.requestIdleCallback || (f => setTimeout(f, 1200)))(() => { loadParts().then(() => loadDict()).then(() => loadFreq()).catch(() => {}); }, {timeout: 4000});
  const here = new Set(S.sentences.flatMap(x => x.t.map(t => t.z)));
  (window.CYX ? CYX.saved() : []).forEach(z => { if (here.has(z) && origin[z] && origin[z] !== S.id) recycled.add(z); }); saveProg();
}
function chapters() { return S && S.series ? IDX.filter(e => e.series && e.series.id === S.series.id).sort((a, b) => a.series.ch - b.series.ch) : []; }
function chapNav() {
  const cs = chapters(), i = cs.findIndex(e => e.id === S.id), pv = cs[i - 1], nx = cs[i + 1];
  return `<nav class="chnav" aria-label="Chapters">${pv ? `<a class="lk" href="#${esc(pv.id)}">‹ Chapter ${esc(pv.series.ch)}</a>` : "<span></span>"}
    ${nx ? `<a class="nexttrack" href="#${esc(nx.id)}"><span>Next chapter · ${esc(nx.series.ch)}</span><b lang="zh-Hans">${esc(nx.title)}</b><i>${esc(nx.subtitle)} · ${esc(nx.level)}</i></a>` : (S.series.last ? `<p class="chsoon">The end of ${esc(S.series.en)}.</p>` : `<p class="chsoon">Chapter ${esc(S.series.ch + 1)} of ${esc(S.series.en)} is on its way.</p>`)}</nav>`;
}
/* The bookmark: where you are in each story (the first sentence on screen), so a long piece can be picked up again.
   localStorage "rd-mark" {id: {si, t}}; the library's Continue reading card opens the newest one at its sentence. */
const marks = jget("rd-mark", {});
const resumeAt = () => { const m = S && marks[S.id]; return m && m.si > 1 && state[S.id] !== "done" ? m.si : 0; };
function jumpIn() { if (store.get("rd-jump") !== S.id) return; store.set("rd-jump", ""); const si = resumeAt(); if (si) setTimeout(() => goSen(si), 60); }
function goSen(si) { const li = document.querySelectorAll(".sen")[si]; if (li) li.scrollIntoView({block: "start"}); scrollBy(0, -($("bar").getBoundingClientRect().bottom + 8)); }
let mkT = 0;
addEventListener("scroll", () => { if (!S || $("rd").hidden || lockY !== null) return; clearTimeout(mkT); mkT = setTimeout(() => {
  const top = $("bar").getBoundingClientRect().bottom + 4, ls = [...document.querySelectorAll(".sen")], si = ls.findIndex(li => li.getBoundingClientRect().bottom > top);
  if (si < 0 || si >= ls.length) return; const prev = marks[S.id]; if (prev && prev.si === si) return;
  marks[S.id] = {si, t: Date.now()}; store.set("rd-mark", JSON.stringify(marks)); }, 400); }, {passive: true});
function nextInTrack() {
  const same = IDX.filter(e => e.track === S.track); const i = same.findIndex(e => e.id === S.id);
  return i >= 0 && i < same.length - 1 ? same[i + 1] : null;
}
document.addEventListener("click", ev => {
  const pk = ev.target.closest("[data-peek]"); if (pk) { const li = pk.closest(".sen"); li.classList.toggle("peek"); pk.setAttribute("aria-pressed", li.classList.contains("peek")); if (li.classList.contains("peek")) { peeks += 1; paintPeeks(); } return; }
  const b = ev.target.closest("[data-sen]"); if (b) { const n = +b.dataset.sen; if (cur === n && speaking) pauseAll(); else if (cur === n && paused) resume(); else playSen(n, false); return; }
  const t = ev.target.closest("[data-w]"); if (t) { const [si, ti] = t.dataset.w.split(".").map(Number); open(S.sentences[si].t[ti].z, si, t); return; }
  const lx = ev.target.closest("[data-lx]"); if (lx && !ev.target.closest("[data-save]")) { const z = lx.dataset.lx; open(z, firstSen(z), lx); return; }
  const ru = ev.target.closest("[data-resume]"); if (ru) { goSen(+ru.dataset.resume); ru.closest(".resume").remove(); return; }
  const rf = ev.target.closest("[data-readfrom]"); if (rf) { const [si, ti] = rf.dataset.readfrom.split(".").map(Number); shut(); playSen(si, true, spans(si)[ti][0]); follow(); return; }
  const tw = ev.target.closest("[data-tts]"); if (tw) { if (speaking) pauseAll(); tts.say(tw.dataset.tts, set.rate); return; }
});
document.addEventListener("keydown", ev => {
  if ((ev.key === "Enter" || ev.key === " ") && ev.target.matches && ev.target.matches("[data-w],[data-lx]")) { ev.preventDefault(); ev.target.click(); }
  if (ev.key === "Escape" && !$("sheet").hidden && !document.querySelector(".wr")) shut();
});
const firstSen = z => S.sentences.findIndex(s => s.t.some(t => t.z === z));

/* ---------------------------------------------- the Word Inspector */
const loadParts = () => P ? Promise.resolve(P) : fetch((window.CYX ? CYX.base : "/chengyu/") + "parts.json?v=1").then(r => r.json()).then(d => (P = d));
const pieces = k => [...k.replace(/[\u2ff0-\u2fff]/g, "")].filter(x => x !== "？");
const short = d => (d || "").split(/;/)[0].trim();
let back = null;
/* One Word Inspector for the stories, the dictionary and the Word Bank. How a word is built comes first:
   each character with its parts (tap any part), how it was formed, its radical and strokes, then the meanings,
   the sentence it came from, words built from each character and the stories that use it. */
const FORM = {pictographic: "Picture", ideographic: "Idea", pictophonetic: "Meaning + sound"};
function open(z, si, from) {   // from a story
  const tok = S.sentences[si] && S.sentences[si].t.find(t => t.z === z) || {};
  const kw = (S.words || {})[z];
  const tiw = from && from.dataset && from.dataset.w ? +from.dataset.w.split(".")[1] : (S.sentences[si] ? S.sentences[si].t.findIndex(t => t.z === z) : -1);
  inspect(z, {from, ti: tiw, py: tok.d || (kw && kw.py) || "", syl: (tok.p || (kw && kw.p) || "").split(/\s+/), gloss: kw ? kw.en : tok.g,
    lv: kw && kw.hsk ? "HSK " + kw.hsk : "", lit: kw && kw.lit, si, clip: !!tok.a, story: S});
}
let ihist = [], curZ = "";
/* While the Word Inspector is open the page behind stays still (iPhone otherwise scrolls the page under the sheet). */
let lockY = null;
function lockPage() { if (lockY !== null) return; lockY = scrollY; const b = document.body.style; b.position = "fixed"; b.top = -lockY + "px"; b.left = "0"; b.right = "0"; b.width = "100%"; root.classList.add("wr-open", "sh-open"); }
function unlockPage() { if (lockY === null) return; const y = lockY, b = document.body.style; lockY = null; b.position = b.top = b.left = b.right = b.width = ""; root.classList.remove("wr-open", "sh-open"); scrollTo(0, y); }
function inspect(z, o) {
  if ([...z].some(c => HAN.test(c))) { const lk = jget("rd-looked", []); if (!lk.includes(z)) { lk.push(z); store.set("rd-looked", JSON.stringify(lk.slice(-3000))); } }
  if (!o.nav) ihist = []; curZ = z;
  back = o.from || back || null;
  const chars = [...z].filter(c => HAN.test(c)), syl = o.syl || [];
  const s = o.story && o.si != null ? o.story.sentences[o.si] : null;
  const box = $("sh-body");
  document.querySelectorAll(".tk.cur").forEach(x => x.classList.remove("cur")); if (o.from && o.from.classList && o.from.classList.contains("tk")) o.from.classList.add("cur");
  const lit = o.lit && o.lit.length > 1 ? o.lit : null;
  const rfh = s && o.ti >= 0 ? `<button type="button" class="rfh${paused ? " big" : ""}" data-readfrom="${o.si}.${o.ti}">${PLAY}<span>Read from here</span></button>` : "";
  box.innerHTML = `${paused ? rfh : ""}${ihist.length ? `<p class="in-nav"><button type="button" class="lk mini" data-back><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>Back to&nbsp;<span lang="zh-Hans">${esc(ihist[ihist.length - 1])}</span></button></p>` : ""}
    <div class="wd"><b lang="zh-Hans">${esc(z)}</b><i>${esc(o.py || "")}</i><span class="lv" id="in-lv"${o.lv ? "" : " hidden"}>${esc(o.lv || "")}</span></div>
    <p class="wd-en" id="in-gloss">${esc(o.gloss || "")}</p>${o.cy ? `<p class="cylink"><a href="/chengyu/${encodeURIComponent(o.cy)}/">Open ${esc(z)} in Explore Chengyu ›</a></p>` : ""}${o.trad ? `<p class="rnote">Traditional <b lang="zh-Hant">${esc(o.trad)}</b></p>` : ""}
    <div class="cyt">${paused ? "" : rfh}${o.clip ? `<button type="button" class="lk say" data-say="${esc(z)}" aria-label="Listen to ${esc(z)}">${SAY}Listen</button>` : `<button type="button" class="lk say" data-tts="${esc(z)}" aria-label="Listen to ${esc(z)}">${SAY}Listen</button>`}<button type="button" class="lk" data-write="${esc(z)}" data-py="${esc(syl.join(" "))}" id="in-write"${o.canWrite === false ? " hidden" : ""}>✎ Write it</button><button type="button" class="lk save" data-save="${esc(z)}" aria-pressed="false">☆ Save</button></div>
    <p class="eyebrow k in-h">How it's built</p>
    ${chars.length > 1 ? `<div class="form" aria-label="Literal breakdown">${chars.map((c, i) => `${i ? `<span class="eq">+</span>` : ""}<span class="fc" data-look="${esc(c)}" role="button" tabindex="0" aria-label="Look up ${esc(c)}"><b lang="zh-Hans" class="pc${Math.min(i, 2)}">${esc(c)}</b><span data-lit="${esc(c)}">${esc(lit ? (lit.find(x => x[0] === c) || [, ""])[1] : "")}</span></span>`).join("")}<span class="eq">=</span><span class="res">${esc(String(o.gloss || "").split(/[;,]/)[0])}</span></div>` : ""}
    <ul class="rchs">${chars.map((c, i) => chars.indexOf(c) !== i ? "" : `<li class="rch"><span class="big" ${chars.length > 1 ? `data-look="${esc(c)}" aria-label="Look up ${esc(c)}"` : `data-part="${esc(c)}" aria-label="How ${esc(c)} is built"`} role="button" tabindex="0" lang="zh-Hans">${esc(c)}</span><div class="info"><p class="in-c"><i>${esc(chars.length > 1 ? syl[i] || "" : (o.py || ""))}</i> <span data-def="${esc(c)}"></span></p><p class="in-built" data-kids="${esc(c)}"></p><p class="in-ety" data-ety="${esc(c)}"></p></div><button type="button" class="lk rgo" data-part="${esc(c)}">Parts ›</button></li>`).join("")}</ul>
    <p class="rnote">Tap any character or part to look it up. Parts › draws it in colour.</p>
    <div id="in-var" hidden></div>
    <details class="in-tree" id="in-tree" hidden><summary>Full breakdown</summary><div></div></details>
    <div class="dblock" id="in-senses"${o.senses && o.senses.length ? "" : " hidden"}>${o.senses && o.senses.length ? `<p class="eyebrow k">Meanings</p><ol class="dsense">${o.senses.map(m => `<li>${esc(m)}</li>`).join("")}</ol>` : ""}</div>
    <div class="dblock" id="in-freq" hidden></div>
    <div class="dblock" id="in-ex" hidden></div>
    ${s ? `<div class="dblock"><p class="eyebrow k">In this story</p><div class="insen"><p class="zh" lang="zh-Hans">${s.t.map(t => t.z === z ? `<mark>${esc(t.z)}</mark>` : esc(t.z)).join("")}</p><p class="e">${esc(s.en)}</p></div>
      <p class="racts" style="margin-top:8px"><button type="button" class="lk mini" data-sen="${o.si}">${SAY}Play this sentence</button></p>${chars.includes("一") || chars.includes("不") ? `<p class="rnote">${esc(o.story.pinyin_note || "")}</p>` : ""}</div>` : ""}
    <div class="dblock" id="in-with" hidden></div>
    <div id="in-kin"></div>
    <div class="dblock" id="in-used"></div>`;
  window.CYX && CYX.paintAll();
  $("sh-h").textContent = "Word Inspector";
  $("sheet").hidden = false; lockPage(); box.scrollTop = 0; box.parentElement.scrollTop = 0;
  $("sh-x").focus();
  fillChars(box, [...new Set(chars)], !lit);
  loadParts().then(() => { if (curZ === z) { variantsBlock(z, chars); treeBlock(z, chars); } }).catch(() => {});
  loadDetail(z).then(d => { if (curZ === z && box.isConnected) detailBlock(z, d, o); }).catch(() => {});
  if (chars.length === 1) builtWith(box, chars[0]);
  // the dictionary fills in what a story token does not carry: level, all meanings, words built from each character
  loadDict().then(() => {
    if (!box.isConnected || $("sheet").hidden) return;
    const e = DMAP.get(z);
    if (e && !o.lv && e.lv >= 0) { $("in-lv").textContent = LVL(e.lv); $("in-lv").hidden = false; }
    if (e && !(o.senses && o.senses.length)) { const sv = $("in-senses"); if (sv && sv.hidden) { sv.innerHTML = `<p class="eyebrow k">Meanings</p><ol class="dsense">${e.en.map(m => `<li>${esc(m)}</li>`).join("")}</ol>`; sv.hidden = false; } }
    if (!o.gloss && e) $("in-gloss").textContent = e.en[0] || "";
    if (o.canWrite == null && !chars.every(c => DSTROKES.has(c))) { /* strokes may still load per character on the site */ }
    loadFreq().then(() => requestAnimationFrame(() => setTimeout(() => { if (box.isConnected && curZ === z) { kinWords(z, chars); freqBlock(z, chars); } }, 0)));
  }).catch(() => {});
  const used = IDX.filter(x => x.vocab.includes(z) && (!o.story || x.id !== o.story.id));
  $("in-used").innerHTML = `<p class="eyebrow k">${o.story ? "Also in" : "Seen in these stories"}</p>${used.length ? `<p class="dkin">${used.map(x => `<a class="chip" href="#${esc(x.id)}"><span lang="zh-Hans">${esc(x.title)}</span> <i>${esc(x.level)}</i></a>`).join("")}</p>` : `<p class="rnote">${o.story ? "Only in this story so far." : "Not in a story yet."}</p>`}${o.story ? `<p class="rnote"><a href="#dict/${encodeURIComponent(z)}">Open ${esc(z)} in the dictionary ›</a></p>` : ""}`;
}
/* ---------------------------------------------- deeper dictionary detail (preview 8)
   freq.json: written (Chinese Wikipedia) and spoken (film and TV subtitles) frequency for every word and character.
   detail/NN.json: every CC-CEDICT reading and meaning, and our example sentences; one shard loads when an entry opens. */
let FQ = null; const DET = {};
const loadFreq = () => FQ ? Promise.resolve(FQ) : fetch(RD + "data/freq.json").then(r => r.json()).then(d => (FQ = d));
const shardOf = h => [...h].reduce((a, c) => a + c.codePointAt(0), 0) % 64;
function loadDetail(h) {
  const n = shardOf(h);
  if (!DET[n]) DET[n] = fetch(RD + `data/detail/${String(n).padStart(2, "0")}.json`).then(r => r.json()).catch(() => ({}));
  return DET[n].then(d => d[h] || null);
}
const fq = z => FQ ? (z.length > 1 ? FQ.w[z] : FQ.c[z]) : null;
const fscore = z => { const r = fq(z); return !r ? 0 : r[5] ? r[5] : Math.sqrt(Math.max(r[1], .01) * Math.max(r[3], .01)); };
const ordinal = n => { const t = n % 100, u = n % 10; return n.toLocaleString("en-US") + (t >= 11 && t <= 13 ? "th" : u === 1 ? "st" : u === 2 ? "nd" : u === 3 ? "rd" : "th"); };
const barW = pm => Math.max(3, Math.min(100, Math.round((Math.log10(Math.max(pm, .1)) + 1) / 5.6 * 100)));
const perM = pm => pm >= 100 ? Math.round(pm).toLocaleString("en-US") : pm >= 1 ? pm.toFixed(1) : pm.toFixed(2);
// squeezed forms: how a character changes when it becomes part of another
const VAR = {"人": [["亻", "on the left"]], "水": [["氵", "on the left"], ["氺", "at the bottom"]], "手": [["扌", "on the left"]],
  "言": [["讠", "on the left"], ["訁", "on the left, traditional"]], "心": [["忄", "on the left"], ["⺗", "at the bottom"]], "火": [["灬", "at the bottom"]],
  "刀": [["刂", "on the right"], ["⺈", "at the top"]], "犬": [["犭", "on the left"]], "示": [["礻", "on the left"]], "衣": [["衤", "on the left"]],
  "玉": [["⺩", "on the left"]], "肉": [["⺼", "on the left, drawn like 月"]], "阜": [["阝", "on the left"]], "邑": [["阝", "on the right"]],
  "金": [["钅", "on the left"], ["釒", "on the left, traditional"]], "食": [["饣", "on the left"], ["飠", "on the left, traditional"]],
  "糸": [["纟", "on the left"], ["糹", "on the left, traditional"]], "竹": [["⺮", "at the top"]], "艸": [["艹", "at the top"]], "网": [["罒", "at the top"], ["⺲", "at the top"]],
  "足": [["⻊", "on the left"]], "辵": [["辶", "wrapping the bottom left"]], "攴": [["攵", "on the right"]], "爪": [["爫", "at the top"]], "牛": [["牜", "on the left"]],
  "羊": [["⺶", "at the top"], ["⺷", "at the top"]], "老": [["耂", "at the top"]], "雨": [["⻗", "at the top"]], "冰": [["冫", "on the left"]], "乙": [["乚", "as a hook"]], "彐": [["⺕", "inside"]]};
const VBASE = {}; Object.entries(VAR).forEach(([b, fs]) => fs.forEach(([f, w]) => (VBASE[f] = VBASE[f] || []).push([b, w])));
const family = c => new Set([c, ...(VAR[c] || []).map(x => x[0])]);
const badSplit = r => !r || !r.k || !r.k.length || r.k.every(k => !pieces(k).length);
const shapeOf = (r, i) => { const n = r && r.u && r.u[i]; return n ? `a ${n}-stroke shape` : "a small shape"; };   // a part with no name of its own
const STROKE = new Set([..."一丨丿丶乙乚亅乛㇒㇏𠃍𠃌⺄"]);
function gloss1(ch) { const e = DMAP && DMAP.get(ch), r = P && (P.c[ch] || P.k[ch]); return short(e ? e.en[0] : r ? r.d : "").replace(/\s*\([^)]*\)/g, "").split(",")[0].trim(); }
function pyOf(ch) { const e = DMAP && DMAP.get(ch), r = P && (P.c[ch] || P.k[ch]); return e ? e.jp : r ? String(r.p || "").split(",")[0] : ""; }
function variantsBlock(z, chars) {
  const box = $("in-var"); if (!box || chars.length !== 1) return;
  const c = chars[0], out = [];
  if (VAR[c]) out.push(`<p class="vrow"><span class="vlab">Squeezed forms</span>${VAR[c].map(([f, w]) => `<button type="button" class="vchip" data-look="${esc(f)}"><b lang="zh-Hans">${esc(f)}</b><span>${esc(w)}</span></button>`).join("")}</p>`);
  if (VBASE[c]) out.push(`<p class="vrow"><span class="vlab">A squeezed form of</span>${VBASE[c].map(([b, w]) => `<button type="button" class="vchip" data-look="${esc(b)}"><b lang="zh-Hans">${esc(b)}</b><span>${esc(pyOf(b))} ${esc(gloss1(b))}, ${esc(w)}</span></button>`).join("")}</p>`);
  if (out.length) { box.innerHTML = out.join(""); box.hidden = false; }
}
// the full breakdown: each character down to its smallest parts
function treeBlock(z, chars) {
  const d = $("in-tree"); if (!d) return;
  const node = (c, depth, seen) => {
    const r = P.c[c] || P.k[c]; const kids = !badSplit(r) && depth < 5 && !seen.has(c) ? [...new Set(r.k.flatMap(pieces))].filter(x => x !== c) : [];
    const vb = VBASE[c] ? ` <small lang="zh-Hans">${esc(VBASE[c][0][0])}</small>` : "";
    return `<li><span class="tn" data-look="${esc(c)}" role="button" tabindex="0"><b lang="zh-Hans">${esc(c)}</b>${vb}<i>${esc(pyOf(c))}</i><span>${esc(gloss1(c))}</span></span>${kids.length ? `<ul>${kids.map(k => node(k, depth + 1, new Set([...seen, c]))).join("")}</ul>` : ""}</li>`;
  };
  const roots = [...new Set(chars)];
  if (!roots.some(c => !badSplit(P.c[c]))) return;
  d.querySelector("div").innerHTML = `<ul class="tree">${roots.map(c => node(c, 0, new Set())).join("")}</ul>`;
  d.hidden = false;
}
function detailBlock(z, d, o) {
  const sv = $("in-senses");
  if (d && d.r && d.r.length && sv) {
    const many = d.r.length > 1;
    sv.innerHTML = `<p class="eyebrow k">Meanings${many ? ` · ${d.r.length} readings` : ""}</p>${d.r.map(([py, trad, ms]) => `${many || trad ? `<p class="rd"><b>${esc(joinPy(py))}</b>${trad ? `<span>Traditional <b lang="zh-Hant">${esc(trad)}</b></span>` : ""}</p>` : ""}<ol class="dsense">${ms.map(m => `<li>${esc(m)}</li>`).join("")}</ol>`).join("")}`;
    sv.hidden = false;
  }
  const ex = $("in-ex");
  if (d && d.x && d.x.length && ex) {
    ex.innerHTML = `<p class="eyebrow k">Example sentences</p>${d.x.map(([zh, py, en]) => `<div class="exs"><button type="button" class="lk say mini" data-tts="${esc(zh)}" aria-label="Listen">${SAY}</button><div><p class="zh" lang="zh-Hans">${esc(zh).split(esc(z)).join(`<mark>${esc(z)}</mark>`)}</p><p class="py">${esc(py)}</p><p class="e">${esc(en)}</p></div></div>`).join("")}`;
    ex.hidden = false;
  }
}
function freqRows(z, kind) {
  const r = fq(z); if (!r) return "";
  const row = (lab, rank, pm, what) => `<div class="fqr"><span class="fql">${lab}</span><div class="fqv">${rank && rank <= 60000 && pm >= .05 ? `<b>${ordinal(rank)} most common ${what}</b><span class="fqb"><i style="width:${barW(pm)}%"></i></span><span class="fqn">${perM(pm)} per million</span>` : `<span class="fqn">Rare${lab === "Written" ? " in writing" : lab === "Spoken" ? " in speech" : ""}</span><span class="fqb"><i style="width:3%"></i></span>`}</div></div>`;
  return (r[4] ? row("Overall", r[4], r[5], "word") : "") + row("Written", r[0], r[1], kind) + row("Spoken", r[2], r[3], kind);
}
function freqBlock(z, chars) {
  const box = $("in-freq"); if (!box) return;
  const kind = z.length > 1 ? "word" : "character", r = fq(z);
  if (!r || !DMAP || !DMAP.get(z) || VBASE[z]) return;
  const sp = r[3], wr = r[1];
  const lean = sp > wr * 2.5 ? `Heard far more than read: an everyday spoken ${kind}.` : wr > sp * 2.5 ? "Read far more than heard: more at home in writing." : "About as common in speech as in writing.";
  box.innerHTML = `<p class="eyebrow k">How common</p>${freqRows(z, kind)}<p class="rnote">${esc(lean)} Overall: Shiberu (web, forums, film and Wikipedia)${kind === "character" ? ", counting the character as a word on its own" : ""}. Written: Chinese Wikipedia. Spoken: film and TV subtitles.</p>`;
  box.hidden = false;
}
// common words with this character, most common first, each with its bar
function kinWords(z, chars) {
  const k = $("in-kin"); if (!k) return;
  k.innerHTML = [...new Set(chars)].map(c => {
    const list = DJ.filter(x => x.zh !== z && x.zh.length > 1 && x.lv >= 0 && x.zh.includes(c)).map(x => [x, fscore(x.zh)]).sort((a, b) => b[1] - a[1]).slice(0, 8);
    if (!list.length) return "";
    const top = list[0][1] || 1;
    return `<div class="dblock"><p class="eyebrow k">Common words with <span lang="zh-Hans">${esc(c)}</span></p><ul class="kinl">${list.map(([x, f]) => `<li><button type="button" data-entry="${esc(x.zh)}"><b lang="zh-Hans">${esc(x.zh)}</b><i>${esc(x.jp)}</i><span class="kg">${esc(short(x.en[0]))}</span><span class="fqb"><i style="width:${f ? barW(f) : 3}%"></i></span></button></li>`).join("")}</ul></div>`;
  }).join("");
}
// characters built from this one, by the role it plays in them
function builtWith(box, c) {
  Promise.all([loadParts(), loadDict(), loadFreq()]).then(([P]) => {
    const w = box.querySelector("#in-with"); if (!w || curZ !== c || STROKE.has(c)) return;
    const T = family(c), G = {m: [], s: [], o: []};
    Object.entries(P.c).forEach(([ch, r]) => {
      if (ch === c || badSplit(r)) return;
      const ps = r.k.flatMap(pieces); if (!ps.some(x => T.has(x))) return;
      const e = r.e || {};
      const role = e.t === "pictophonetic" ? (T.has(e.s) ? "m" : T.has(e.f) ? "s" : "o") : e.t === "ideographic" ? "m" : "o";
      G[role].push(ch);
    });
    const n = G.m.length + G.s.length + G.o.length; if (!n) return;
    const NAMES = {m: ["Meaning", `gives the meaning`], s: ["Sound", `gives the sound`], o: ["Form", `gives the shape`]};
    w.innerHTML = `<p class="eyebrow k">Characters built from <span lang="zh-Hans">${esc(c)}</span> · ${n}</p>` + ["m", "s", "o"].filter(k => G[k].length).map(k => {
      const L = G[k].sort((a, b) => fscore(b) - fscore(a));
      return `<div class="bwg"><p class="bwh"><span class="dot d-${k}"></span>${NAMES[k][0]} <i>${L.length}</i><span class="bwn">${esc(c)} ${NAMES[k][1]}</span></p><ul class="bwl">${L.map((ch, i) => `<li${i >= 6 ? " hidden" : ""}><button type="button" data-look="${esc(ch)}"><b lang="zh-Hans">${esc(ch)}</b><i>${esc(pyOf(ch))}</i><span>${esc(gloss1(ch))}</span></button></li>`).join("")}</ul>${L.length > 6 ? `<button type="button" class="lk mini bwm" data-bwmore>Show ${L.length - 6} more</button>` : ""}</div>`;
    }).join("");
    w.hidden = false;
  }).catch(() => {});
}
// look a character or part up from inside the inspector or the parts panel, with a way back
function lookup(z, push) {
  Promise.all([loadDict(), loadParts()]).then(([, P]) => {
    if (push && curZ && curZ !== z) ihist.push(curZ);
    if (DMAP.get(z)) { dentry(z, true); return; }
    const vb = VBASE[z] && VBASE[z][0][0], r = P.c[z] || (P.t && P.t[z]) || (P.k[z] && P.k[z].d ? P.k[z] : null) || (vb ? {p: pyOf(vb), d: `squeezed form of ${vb}, ${gloss1(vb)}`} : P.k[z]);
    if (!r) { if (push) ihist.pop(); toast(`No entry for ${z} yet`); return; }
    inspect(z, {py: String(r.p || "").split(",")[0], gloss: short(r.d), lv: P.c[z] ? "Character" : P.t && P.t[z] ? "Traditional" : "Part", canWrite: DSTROKES.has(z), nav: true});
  }).catch(() => {});
}
document.addEventListener("click", ev => {
  const bm = ev.target.closest("[data-bwmore]"); if (bm) { bm.parentElement.querySelectorAll(".bwl li[hidden]").forEach(li => (li.hidden = false)); bm.remove(); return; }
  const bk = ev.target.closest("[data-back]"); if (bk) { ev.preventDefault(); const z = ihist.pop(); if (z) lookup(z, false); return; }
  const lk = ev.target.closest("[data-look]"); if (lk) { ev.preventDefault(); ev.stopPropagation(); lookup(lk.dataset.look, true); return; }
  // in the parts panel: the character, each part, and the parts named in its notes open their own entries
  const pp = ev.target.closest(".cyparts .pp-eq span, .cyparts .pp-parts li b, .cyparts .pp-note b, .cyparts .pp-c b");
  if (pp) { const t = [...pp.textContent.trim()].filter(c => HAN.test(c) || /[\u2e80-\u2fdf\u31c0-\u31ef]/.test(c)); if (!t.length) return;
    ev.preventDefault(); ev.stopPropagation(); const z = t.join(""); dispatchEvent(new KeyboardEvent("keydown", {key: "Escape"}));
    if ($("sheet").hidden) ihist = [];
    lookup(DMAP && DMAP.get(z) ? z : t[0], !$("sheet").hidden); }
}, true);
function fillChars(box, chars, fillLit) {
  const part = x => `<span class="in-part" data-look="${esc(x)}" role="button" tabindex="0" lang="zh-Hans" aria-label="Look up ${esc(x)}">${esc(x)}${VBASE[x] ? `<small title="a squeezed form of ${esc(VBASE[x].map(b => b[0]).join(" or "))}">${esc(VBASE[x].map(b => b[0]).join("/"))}</small>` : ""}</span>`;
  loadParts().then(p => chars.forEach(c => {
    const r = p.c[c] || (p.t && p.t[c]) || {}, q = sel => box.querySelector(`[${sel}="${CSS.escape(c)}"]`);
    const d = q("data-def"); if (d) d.textContent = short(r.d) || "";
    const l = q("data-lit"); if (l && fillLit && !l.textContent) l.textContent = short(r.d).split(",")[0] || "";
    const k = q("data-kids");
    if (k) k.insertAdjacentHTML("afterbegin", r.k && r.k.length ? `Built from ${r.k.map((x, i) => { const ps = pieces(x), lab = shapeOf(r, i); return ps.length ? ps.map(part).join("") + (x.includes("？") ? ` <span class="in-old">+ ${lab}</span>` : "") : `<span class="in-old">${lab}</span>`; }).join(" + ")}` : "Drawn as a single form, not split into parts");
    // the traditional form, with its own parts, where it differs
    const t = p.s && p.s[c], tr = t && (p.t[t] || p.c[t]);
    if (k && t && !k.parentElement.querySelector(".in-trad")) k.insertAdjacentHTML("afterend", `<p class="in-trad">Traditional <span class="in-part" data-look="${esc(t)}" role="button" tabindex="0" lang="zh-Hant">${esc(t)}</span>${tr && tr.k && tr.k.length ? ` = ${tr.k.map((x, i) => pieces(x).map(part).join("") || `<span class="in-old">${shapeOf(tr, i)}</span>`).join(" + ")}` : ""}${tr && tr.e && tr.e.h ? ` · ${esc(tr.e.h.replace(/\u00a0/g, " "))}` : ""}</p>`);
    const et = q("data-ety"), e = r.e || {}, kd = x => (p.k[x] || p.c[x] || {}), m = x => short(kd(x).d).split(",")[0];
    if (et) {
      const bits = [];
      if (e.t) bits.push(`<span class="in-tag">${esc(FORM[e.t] || e.t)}</span>`);
      if (e.t === "pictophonetic" && (e.s || e.f)) bits.push(`${e.s ? `${part(e.s)} ${esc(m(e.s) || "")} gives the meaning` : ""}${e.s && e.f ? ", " : ""}${e.f ? `${part(e.f)} ${esc((kd(e.f).p || "").split(",")[0])} gives the sound` : ""}.`);
      else if (e.h) bits.push(esc(e.h.replace(/\.?$/, ".")));
      if (r.r && r.r !== c && r.r !== e.s) bits.push(`Radical ${part(r.r)}`);
      et.innerHTML = bits.join(" ");
    }
  })).catch(() => {});
  loadDict().then(() => chars.forEach(c => {
    const w = WLV.get(c), l = box.querySelector(`[data-def="${CSS.escape(c)}"]`);
    if (w && l && !l.parentElement.querySelector(".mw")) l.insertAdjacentHTML("afterend", ` <a class="mw" href="#write/${w.l}/${encodeURIComponent(c)}" title="The HSK exam asks you to write this by hand">Read &amp; write · ${esc(WLAB(w.l))}</a>`);
  })).catch(() => {});
  if (window.CYX) chars.forEach(c => CYX.hw.data(c).then(g => {
    const k = box.querySelector(`[data-kids="${CSS.escape(c)}"]`); if (k && g) k.insertAdjacentHTML("beforeend", ` · ${g.strokes.length} strokes`);
  }).catch(() => {}));
}
function shut() {
  $("sheet").hidden = true; unlockPage();
  document.querySelectorAll(".tk.cur").forEach(x => x.classList.remove("cur"));
  if (back && back.focus) back.focus();
  if (location.hash.startsWith("#dict/")) history.replaceState(null, "", "#dict");
}
$("sheet").addEventListener("click", ev => { if (ev.target === $("sheet") || ev.target.closest("#sh-x") || ev.target.closest("a[href^='#']")) shut(); });

/* ---------------------------------------------- quiz: three questions from the story's pool */
let qset = [], picks = {}, seen = new Set();
const passAt = n => n <= 3 ? n - 1 : Math.ceil(n * 0.8);   // a seal takes 2 of 3, or 8 of 10 in a long piece
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
let qmode = "std", recorded = false;
function newSet() {
  recorded = false; peeks = 0; paintPeeks();
  document.querySelectorAll(".sen.peek").forEach(x => { x.classList.remove("peek"); const b = x.querySelector("[data-peek]"); if (b) b.setAttribute("aria-pressed", "false"); });
  const pool = (S.quizPool || S.quiz || []).map((q, i) => ({...q, i}));
  if (S.qn && S.qn >= pool.length) { qset = pool.map(q => { const order = shuffle(q.a.map((_, k) => k)); return {...q, a: order.map(k => q.a[k]), ok: order.indexOf(q.ok)}; }); picks = {}; quiz(); return; }
  if (qmode === "full") { qset = shuffle(pool).map(q => { const order = shuffle(q.a.map((_, k) => k)); return {...q, a: order.map(k => q.a[k]), ok: order.indexOf(q.ok)}; }); picks = {}; quiz(); return; }
  if (pool.every(q => seen.has(q.i))) seen = new Set();
  const fresh = shuffle(pool.filter(q => !seen.has(q.i))), pick = [];
  for (const ty of ["detail", "inference", "vocab"]) { const q = fresh.find(x => x.type === ty && !pick.includes(x)); if (q) pick.push(q); }
  for (const q of fresh.concat(shuffle(pool))) { if (pick.length >= 3) break; if (!pick.some(x => x.i === q.i)) pick.push(q); }
  qset = shuffle(pick.slice(0, 3)).map(q => { const order = shuffle(q.a.map((_, k) => k)); return {...q, a: order.map(k => q.a[k]), ok: order.indexOf(q.ok)}; });
  qset.forEach(q => seen.add(q.i));
  picks = {}; quiz();
}
function quiz() {
  const done = qset.length && Object.keys(picks).length === qset.length;
  const right = Object.entries(picks).filter(([qi, a]) => qset[qi].ok === a).length;
  if (done && !recorded) { recorded = true; record(right === qset.length, right >= passAt(qset.length)); fresh = true;
    const qz = jget("rd-quiz", {r: 0, n: 0, k: 0}); qz.r += right; qz.n += qset.length; qz.k++; store.set("rd-quiz", JSON.stringify(qz));
    const ql = jget("rd-qlog", {}), o = ql[S.id] || {k: 0}; if (!o.n || right / qset.length >= o.b / o.n) { o.b = right; o.n = qset.length; }
    o.l = right; o.ln = qset.length; o.k++; o.t = Date.now(); ql[S.id] = o; store.set("rd-qlog", JSON.stringify(ql)); act(); }
  $("quiz").innerHTML = qset.map((q, qi) => `<div class="q"><p>${qi + 1}. ${esc(q.q)}${q.type ? ` <span class="qt">${esc(q.type)}</span>` : ""}</p>${q.a.map((a, ai) => {
      const p = picks[qi], cls = p == null ? "" : ai === q.ok ? " ok" : ai === p ? " no" : "";
      return `<button type="button" class="opt${cls}" data-a="${qi}.${ai}"${p != null ? ` aria-disabled="true"` : ""}>${esc(a)}</button>`; }).join("")}
    ${picks[qi] != null ? `<p class="why">${picks[qi] === q.ok ? "Right." : "Not quite."} The story says: <b lang="zh-Hans">${esc(q.why)}</b></p>` : ""}</div>`).join("") +
    (done ? finish(right) : "");
  window.CYX && CYX.paintAll();
  $("score").textContent = right; $("of").textContent = qset.length;
  document.querySelectorAll("[data-qm]").forEach(b => b.setAttribute("aria-pressed", b.dataset.qm === qmode));
  const fq = $("qfull"), np = (S.quizPool || []).length, long = S.qn && S.qn >= np;
  if (fq) { fq.textContent = `Full Run · all ${np}`; fq.hidden = !!long; }
  const sq = document.querySelector('[data-qm="std"]'); if (sq) sq.textContent = long ? `${np} questions` : "Standard · 3 questions";
  if (done) { setState(S.id, "done"); if (marks[S.id]) { delete marks[S.id]; store.set("rd-mark", JSON.stringify(marks)); } if (fresh) { fresh = false; chime(); const f = $("quiz").querySelector(".fin"); if (f) requestAnimationFrame(() => { f.classList.add("go"); f.scrollIntoView({block: "nearest", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth"}); }); } }
}
// the finish moment's sound: a soft two-note chime, made in the browser (as in effrtlss / korean)
let ACX = null;
function chime() {
  try { ACX = ACX || new (window.AudioContext || window.webkitAudioContext)(); const t = ACX.currentTime;
    [[659.3, 0], [987.8, 0.12]].forEach(([f, d]) => { const o = ACX.createOscillator(), g = ACX.createGain(); o.type = "sine"; o.frequency.value = f;
      g.gain.setValueAtTime(0, t + d); g.gain.linearRampToValueAtTime(0.07, t + d + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.55);
      o.connect(g); g.connect(ACX.destination); o.start(t + d); o.stop(t + d + 0.6); }); } catch {}
}
// what a finished round earns
let earned = [];
function record(all, pass) {   // a reading seal takes all but one right; Mastered takes all, with no Peek
  const p = pOf(S.id); earned = [];
  const was = k => !!p.m[k];
  if (set.mode === "li") {
    if (all && peeks === 0) { if (!was("li")) earned.push("Mastered"); p.m.li = 1; if (!p.clean) earned.push("Clean Listen"); p.clean = 1; }
    else if (all && peeks <= 2) { if (!p.assisted) earned.push("Assisted Listen"); p.assisted = 1; }
  } else if (pass && ["bi", "py", "zh"].includes(set.mode)) { const n = LADDER.find(([k]) => k === set.mode)[1]; if (!was(set.mode)) earned.push(n); p.m[set.mode] = 1; }
  if (qmode === "full" && all) { if (!p.full) earned.push("Full Pool Cleared"); p.full = 1; }
  saveProg(); ladderLine();
}
/* The finish: the score, what the round earned (the seal stamps in), this story's seals, the words worth another
   look with Save, and where to go next. */
let fresh = false;
function reviewWords() {
  const missed = Object.entries(picks).filter(([qi, a]) => qset[qi].ok !== a).map(([qi]) => qset[qi].why || "");
  const kw = S.words || {}, out = [], add = (z, w) => { if (!out.some(x => x.z === z) && out.length < 6) out.push({z, py: w.py || w.d || "", en: w.en || w.g || ""}); };
  missed.forEach(why => S.sentences.filter(x => why.includes(sentText(S.sentences.indexOf(x)).replace(/[。！？]$/, ""))).forEach(x => x.t.forEach(t => { if (t.d && kw[t.z]) add(t.z, kw[t.z]); })));
  missed.forEach(why => Object.entries(kw).forEach(([z, w]) => { if (why.includes(z)) add(z, w); }));
  if (!out.length) Object.entries(kw).filter(([z]) => !isSaved(z)).slice(0, 4).forEach(([z, w]) => add(z, w));
  return {list: out, missed: missed.length};
}
function finish(right) {
  const n = qset.length, all = right === n, li = set.mode === "li";
  const m = (prog[S.id] || {}).m || {}, have = LADDER.filter(([k]) => m[k]).length;
  const rv = reviewWords();
  const nx = nextInTrack() || IDX[IDX.findIndex(e => e.id === S.id) + 1];
  const sealName = (LADDER.find(([k]) => k === set.mode) || [, ""])[1];
  const head = all ? "All right. Well read." : right ? "Good going." : "A tricky one.";
  const marks = qset.map((q, qi) => `<span class="fm${picks[qi] === q.ok ? " ok" : ""}" aria-label="Question ${qi + 1} ${picks[qi] === q.ok ? "right" : "missed"}">${picks[qi] === q.ok ? "✓" : "✕"}</span>`).join("");
  const earnedHtml = earned.length
    ? `<div class="fearn"><p class="eyebrow k">Earned</p>${earned.map(e => `<span class="stamp">${esc(e)}</span>`).join("")}</div>`
    : `<p class="fnote">${li ? (all ? "Answer with no Peek to earn Mastered." : `Get all ${n} with no Peek to earn Mastered.`) : set.mode === "custom" ? "Pick a reading mode to earn its seal." : m[set.mode] ? `You already hold the ${esc(sealName)} seal for this story.` : `Get ${passAt(n)} of ${n} right to earn the ${esc(sealName)} seal. ${qn() > 3 ? "Run it again when you're ready." : "Try another set when you're ready."}`}</p>`;
  const nextMode = LADDER.find(([k]) => !m[k]);
  const nDone = IDX.filter(e => state[e.id] === "done" || e.id === S.id).length, pc = Math.round(100 * nDone / Math.max(1, IDX.length));
  const MODEN = {bi: "Bilingual", py: "Guided Pinyin", zh: "Character Only", li: "Listening Only"};
  return `<div class="fin${right ? "" : " soft"}" role="status">
    <svg class="kd-mark" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="17"/><path d="M12.5 20.5l5 5 10-11"/></svg>
    <p class="fhead">${esc(head)}</p>
    <div class="fscore"><b>${right}</b><span>of ${n} right</span><span class="fmarks">${marks}</span></div>
    ${earnedHtml}
    <div class="kd-prog"><div class="kd-bar" role="img" aria-label="${nDone} of ${IDX.length} stories read"><i style="width:${pc}%"></i></div><p class="kd-p">${nDone} of ${IDX.length} stories read</p></div>
    <div class="fladder"><p class="eyebrow k">Seals for this story · ${have} of ${LADDER.length}</p><div class="frow">${LADDER.map(([k, nm]) => `<span class="fseal${m[k] ? " on" : ""}${earned.includes(nm) ? " new" : ""}"><i></i>${esc(nm)}</span>`).join("")}</div>
      ${nextMode ? `<p class="fnote">Next seal: <b>${esc(nextMode[1])}</b>. ${nextMode[0] === "li" ? "Listen with the text hidden and answer with no Peek." : nextMode[0] === "py" ? "Read in Guided Pinyin, with meanings off." : nextMode[0] === "zh" ? "Read in Character Only." : "Read in Bilingual."}</p>` : `<p class="fnote">Every seal for this story is yours.</p>`}</div>
    ${rv.list.length ? `<div class="frev"><p class="eyebrow k">${rv.missed ? "Words to look at again" : "Words to keep"}</p><ul>${rv.list.map(w => `<li><button type="button" class="fw" data-lx="${esc(w.z)}"><b lang="zh-Hans">${esc(w.z)}</b><i>${esc(w.py)}</i><span>${esc(w.en)}</span></button><button type="button" class="lk mini" data-save="${esc(w.z)}"></button></li>`).join("")}</ul></div>` : ""}
    ${li ? `<p class="racts"><button type="button" class="lk solid" data-reveal="zh">Show Character Only</button><button type="button" class="lk" data-reveal="py">Show Guided Pinyin</button></p>` : ""}
    ${nx ? `<a class="nexttrack fnext" href="#${esc(nx.id)}"><span>Next story</span><b lang="zh-Hans">${esc(nx.title)}</b><i>${esc(nx.subtitle)} · ${esc(nx.level)}</i></a>` : ""}
    <p class="racts fgo">${nextMode && nextMode[0] !== set.mode && !li ? `<button type="button" class="lk" data-harder="${nextMode[0]}">Try it in ${esc(MODEN[nextMode[0]])}</button>` : ""}<a class="lk solid" href="#">Back to library</a><button type="button" class="lk" id="qmore">${qmode === "full" || qn() > 3 ? "Run it again" : "Try another set"}</button></p>
  </div>`;
}
const qn = () => S && S.qn && S.qn >= (S.quizPool || []).length ? S.qn : 3;
function ladderLine() {
  const el = $("ladder"); if (!el || !S) return;
  const p = prog[S.id] || {m: {}};
  const have = LADDER.find(([k]) => k === set.mode);
  const need = have && p.m[set.mode] ? `${have[1]} earned in this mode.${set.mode !== "li" ? " Climb on: try the next mode." : p.full ? "" : " Try a Full Run to clear the whole pool."}` : set.mode === "li" ? `Answer all ${qn()} with no Peek to earn Mastered.` : set.mode === "custom" ? "Pick a reading mode to earn its seal." : `Get ${passAt(qn())} of ${qn()} right in ${({bi: "Bilingual", py: "Guided Pinyin", zh: "Character Only"})[set.mode]} to earn ${LADDER.find(([k]) => k === set.mode)[1]}.`;
  el.innerHTML = `${seals(S.id, true)}<span class="lneed">${esc(need)}</span>${p.m && p.m.li ? `<span class="badge2 solid">Mastered</span>` : ""}${p.clean ? `<span class="badge2">Clean Listen</span>` : p.assisted ? `<span class="badge2" style="border-color:var(--hair-strong);color:var(--ink-muted);background:none">Assisted Listen</span>` : ""}${p.full ? `<span class="badge2" style="border-color:var(--hair-strong);color:var(--ink-carbon);background:none">Full Pool Cleared</span>` : ""}`;
}
$("quiz").addEventListener("click", ev => {
  const r = ev.target.closest("[data-reveal]"); if (r) { mode(r.dataset.reveal); $("story").scrollIntoView({behavior: "smooth"}); quiz(); return; }
  const hd = ev.target.closest("[data-harder]"); if (hd) { mode(hd.dataset.harder); newSet(); $("story").scrollIntoView({behavior: "smooth"}); return; }
  if (ev.target.closest("#qmore")) { newSet(); return; }
  const b = ev.target.closest("[data-a]"); if (!b) return;
  const [qi, ai] = b.dataset.a.split(".").map(Number);
  if (picks[qi] != null) return;
  picks[qi] = ai; quiz();
});
$("qreset").addEventListener("click", () => { newSet(); });
document.querySelectorAll("[data-qm]").forEach(b => b.addEventListener("click", () => { qmode = b.dataset.qm; newSet(); }));

/* ---------------------------------------------- story words and the Word Bank */
let onlySaved = false;
function lexicon() {
  const W = Object.entries(S.words || {});
  const list = onlySaved ? W.filter(([z]) => isSaved(z)) : W;
  $("lexn").textContent = W.length;
  $("lex").innerHTML = list.map(([z, w]) => `<li><div class="lx" data-lx="${esc(z)}" role="button" tabindex="0"><span class="z" lang="zh-Hans">${esc(z)}<i>${esc(w.py)}</i></span><span class="g">${esc(w.en)}</span>
    <span class="side">${w.hsk ? `<span class="lv">HSK ${esc(w.hsk)}</span>` : ""}<button type="button" class="star" data-save="${esc(z)}" aria-pressed="${isSaved(z)}" aria-label="Save ${esc(z)} to the ${esc(LIST)}">${isSaved(z) ? "★" : "☆"}</button></span></div></li>`).join("")
    || `<li class="empty">No saved words from this story yet. Tap ☆ on a word to save it.</li>`;
  $("onlysaved").textContent = `Saved (${W.filter(([z]) => isSaved(z)).length})`; $("onlysaved").setAttribute("aria-pressed", onlySaved);
}
$("onlysaved").addEventListener("click", () => { onlySaved = !onlySaved; lexicon(); });
function count() { $("myn").textContent = window.CYX ? CYX.saved().length : 0; }
addEventListener("cy-saved", ev => {
  const d = ev.detail || {}; if (d.on && S && !$("rd").hidden && !origin[d.zh]) { origin[d.zh] = S.id; saveProg(); }
  count(); if (S && !$("rd").hidden) lexicon(); else if (!$("lib").hidden) library();
  document.querySelectorAll(".star[data-save]").forEach(b => { const on = isSaved(b.dataset.save); b.textContent = on ? "★" : "☆"; b.setAttribute("aria-pressed", on); });
});
// cyx paints every [data-save] as "☆ Save"; the stars keep their own look
new MutationObserver(() => document.querySelectorAll(".star[data-save]").forEach(b => { const t = isSaved(b.dataset.save) ? "★" : "☆"; if (b.textContent !== t) b.textContent = t; })).observe(document.body, {subtree: true, childList: true, characterData: true});
// what the Word Bank knows about a saved item: from a loaded story, else from the catalogue
const loaded = {};
function info(z) {
  for (const st of Object.values(loaded)) {
    const kw = (st.words || {})[z];
    for (const s of st.sentences) for (const t of s.t) if (t.z === z) return {py: t.d, en: kw ? kw.en : t.g, sen: s.t.map(x => x.z).join(""), story: st};
  }
  const d = DMAP && DMAP.get(z); if (d) return {py: d.jp, en: d.en[0] || "", sen: "", story: null};
  const e = IDX.find(x => x.vocab.includes(z)); return e ? {py: "", en: "", sen: "", story: {id: e.id, zh: e.title}} : null;
}
const csvCell = v => /[",\n]/.test(v) ? `"${String(v).replace(/"/g, '""')}"` : String(v);
function ankiCsv(items) {
  return ["Front,Back,Tags"].concat(items.map(z => { const f = info(z) || {};
    const back = [f.py, f.en, f.sen].filter(Boolean).join("<br>");
    return [z, back, `effrtlss mandarin ${f.story ? f.story.id : "dictionary"}`].map(csvCell).join(","); })).join("\n");
}
$("mylist").addEventListener("click", ev => { const from = ev.currentTarget; loadDict().catch(() => {}).then(() => wordBank(from)); });
function wordBank(from) {
  back = from;
  const all = window.CYX ? CYX.saved() : [];
  const words = all.filter(z => info(z)), other = all.length - words.length;
  $("sh-h").textContent = LIST;
  $("sh-body").innerHTML = `<p class="wd-en">Words you save share one list with your saved chengyu, and come back as flash cards just before you would forget them.</p>
    ${words.length ? `<ul class="rmine">${words.map(z => { const f = info(z); return `<li><button type="button" class="in-open" data-entry="${esc(z)}" lang="zh-Hans" aria-label="Open ${esc(z)} in the Word Inspector">${esc(z)}</button><span>${esc(f.en || (f.story && f.story.zh) || "")}</span>${DMAP && DMAP.get(z) && [...z].every(c => !HAN.test(c) || DSTROKES.has(c)) ? `<button type="button" class="pen" data-write="${esc(z)}" data-py="${esc(DMAP.get(z).py)}" aria-label="Write ${esc(z)}">✎</button>` : ""}<button type="button" class="star" data-save="${esc(z)}" aria-pressed="true" aria-label="Take ${esc(z)} off the ${esc(LIST)}">★</button></li>`; }).join("")}</ul>`
      : `<p class="empty">No saved words yet. Tap a word in a story or the dictionary, then ☆ Save.</p>`}
    ${other > 0 ? `<p class="rnote">Also in your ${esc(LIST)}: ${other} ${other === 1 ? "item" : "items"} saved elsewhere, such as chengyu.</p>` : ""}
    <p class="racts" style="margin-top:12px"><a class="lk solid" href="#cards/bank">Open flash cards</a>${words.length ? `<a class="lk" href="#write/bank">✎ Write them from memory</a>` : ""}<button type="button" class="lk" id="csvcopy"${words.length ? "" : " disabled"}>Copy Anki CSV</button><button type="button" class="lk" id="csvsave"${words.length ? "" : " disabled"}>Download CSV</button><button type="button" class="lk" data-skritter>Copy for Skritter</button></p>
    <p class="rnote">Anki: File › Import, pick the file or paste into a text file, with the first row as field names.</p>`;
  $("csvcopy") && $("csvcopy").addEventListener("click", () => { const t = ankiCsv(words); (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => toast(`Copied ${words.length} ${words.length === 1 ? "card" : "cards"} for Anki`), () => toast("Copying is not allowed here")); });
  $("csvsave") && $("csvsave").addEventListener("click", () => { try { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["\ufeff" + ankiCsv(words)], {type: "text/csv"})); a.download = "effrtlss-mandarin-word-bank.csv"; document.body.appendChild(a); a.click(); a.remove(); } catch { toast("Downloads are not allowed here; use Copy Anki CSV"); } });
  $("sheet").hidden = false; lockPage(); $("sh-x").focus();
}
document.addEventListener("click", ev => { if (ev.target.closest("[data-deck]")) store.set("cy-psrc", "saved"); const j = ev.target.closest("[data-jump]"); if (j) store.set("rd-jump", j.dataset.jump); });

/* ---------------------------------------------- the library */
const lib = {hsk: "all", track: "all", len: "all", st: "all", sort: "level", q: ""};
const statusOf = e => state[e.id] === "done" ? "Completed" : state[e.id] === "reading" ? "In Progress" : "Unread";
const savedIn = e => (window.CYX ? CYX.saved() : []).filter(z => e.vocab.includes(z)).length;
const fold = s => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ü/g, "u").replace(/\s+/g, "");
let shards = {}, hits = null;
const LVN = n => +n === 0 ? "Starter" : "HSK " + n, LVS = n => +n === 0 ? "starter" : "hsk" + n;
const onList = e => e.onList == null ? "" : e.onList === 100 ? `Every word on the ${LVN(e.ceiling)} list` : `${e.onList}% ${LVN(e.ceiling)} words`;
const shard = n => shards[n] || (shards[n] = fetch(RD + `data/search-index-${LVS(n)}.json`).then(r => r.json()).catch(() => []));
function search(q) {
  lib.q = q.trim();
  if (!lib.q) { hits = null; library(); return; }
  const f = fold(lib.q), zh = HAN.test(lib.q);
  Promise.all([...new Set(IDX.map(e => e.hsk))].map(shard)).then(all => {
    hits = new Set();
    for (const e of all.flat()) {
      const words = s => " " + String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9ü' ]+/g, " ") + " ";
      const ok = zh ? [e.title, ...e.vocab].some(x => String(x).includes(lib.q))
        : words([e.subtitle, e.en, e.track].join(" ")).includes(" " + words(lib.q).trim())
          || String(e.pinyinPlain).split(" ").concat(String(e.pinyinMarked).split(" ").map(fold)).some(w => w.startsWith(f))
          || words(e.pinyinMarked).includes(" " + words(lib.q).trim() + " ");
      if (ok) hits.add(e.id);
    }
    library();
  });
}
function allLevels() { const lv = IDX.map(e => e.hsk); if (lv.length) $("lvl").textContent = Math.min(...lv) === Math.max(...lv) ? LVN(lv[0]) : `${LVN(Math.min(...lv))} to ${LVN(Math.max(...lv))}`; }
function library() {
  document.title = "effrtlss / mandarin";
  allLevels();
  const tracks = [...new Set(IDX.map(e => e.track))], levels = [...new Set(IDX.map(e => e.hsk))].sort();
  const chip = (k, v, label) => `<button type="button" class="chip" data-f="${k}" data-v="${esc(v)}" aria-pressed="${String(lib[k]) === String(v)}">${esc(label)}</button>`;
  $("facets").innerHTML = `<div class="frow">${chip("hsk", "all", "All levels")}${levels.map(n => chip("hsk", n, LVN(n))).join("")}</div>
    <div class="frow">${chip("track", "all", "All tracks")}${tracks.map(t => chip("track", t, t)).join("")}</div>
    <div class="frow">${chip("len", "all", "Any length")}${chip("len", "short", "Under 3 min")}${chip("len", "long", "3 min or more")}</div>
    <div class="frow">${["all", "Unread", "In Progress", "Completed", "Has Saved Words"].map(s => chip("st", s, s === "all" ? "Any status" : s)).join("")}</div>`;
  const nf = ["hsk", "track", "len", "st"].filter(k => lib[k] !== "all").length;
  $("fcount").textContent = nf ? ` · ${nf}` : "";
  $("sort").value = lib.sort;
  let L = IDX.filter(e => (lib.hsk === "all" || String(e.hsk) === String(lib.hsk)) && (lib.track === "all" || e.track === lib.track)
    && (lib.len === "all" || (lib.len === "short" ? e.readTimeMin < 3 : e.readTimeMin >= 3))
    && (lib.st === "all" || (lib.st === "Has Saved Words" ? savedIn(e) > 0 : statusOf(e) === lib.st))
    && (!hits || hits.has(e.id)));
  L = L.slice().sort(lib.sort === "title" ? (a, b) => a.subtitle.localeCompare(b.subtitle) : lib.sort === "short" ? (a, b) => a.charCount - b.charCount : (a, b) => a.hsk - b.hsk || a.id.localeCompare(b.id));
  $("libn").textContent = `${L.length} ${L.length === 1 ? "story" : "stories"}`;
  const doneIn = list => list.filter(e => state[e.id] === "done").length;
  const P2 = Object.values(prog);
  // one quiet line of progress; badges and track stamps appear only once earned
  const done = doneIn(IDX), extra = [[P2.filter(p => p.m && p.m.li).length, "Mastered"], [P2.filter(p => p.clean).length, "Clean Listens"],
    [recycled.size, "Word Bank Recycled"], [P2.filter(p => p.full).length, "Full Pools Cleared"]].filter(x => x[0]);
  const stamps = tracks.map(t => { const l = IDX.filter(e => e.track === t), d = doneIn(l); return d ? `<span class="stamp${d === l.length ? " full" : ""}">${d}/${l.length} · ${esc(t)}</span>` : ""; }).join("");
  $("miles").innerHTML = `<span class="pg"><b>${done}</b> of ${IDX.length} stories read<span class="pgbar"><i style="width:${Math.round(100 * done / Math.max(1, IDX.length))}%"></i></span></span>${(sub => sub ? `<span class="psub">${sub}</span>` : "")((levels.map(n => { const l = IDX.filter(e => e.hsk === n), d = doneIn(l); return d ? ` · ${LVN(n)}: ${d} of ${l.length}` : ""; }).join("") + extra.map(([n, t]) => ` · ${n} ${t}`).join("")).replace(/^ · /, ""))}${stamps ? `<span class="stamps">${stamps}</span>` : ""}`;
  const last = Object.entries(marks).filter(([id]) => state[id] !== "done" && IDX.some(e => e.id === id)).sort((a, b) => b[1].t - a[1].t)[0];
  const ce = last && IDX.find(e => e.id === last[0]);
  $("miles").insertAdjacentHTML("beforeend", ce ? `<a class="cont" href="#${esc(ce.id)}" data-jump="${esc(ce.id)}"><span>Continue reading</span><b lang="zh-Hans">${esc(ce.title)}</b><i>${esc(ce.series ? `${ce.series.en} · Chapter ${ce.series.ch}` : ce.subtitle)} · sentence ${last[1].si + 1} of ${ce.sentences}</i></a>` : "");
  $("shelf").innerHTML = L.map(e => { const n = savedIn(e), st = statusOf(e); return `<li><a class="card" href="#${esc(e.id)}">
      <span class="ctop"><span class="pill">${esc(e.level)}</span><span class="tr">${esc(e.series ? `${e.series.en} · Chapter ${e.series.ch}` : e.track)}</span></span>
      <b lang="zh-Hans">${esc(e.title)}</b><i>${esc(e.subtitle)}</i><span class="cs">${esc(e.summary)}</span>
      <span class="cfoot"><span>~${esc(e.readTimeMin)} min · ${esc(e.charCount)} characters${e.uniqueChars ? ` · ${esc(e.uniqueChars)} unique · ${esc(e.wordCount)} words` : ""}</span>${e.onList != null && e.onList < 100 ? `<span class="stt off">${esc(onList(e))}</span>` : ""}${st !== "Unread" ? `<span class="stt ${st === "Completed" ? "done" : "mid"}">${st === "Completed" ? "✓ Read" : esc(st)}</span>` : ""}${(prog[e.id] && Object.keys(prog[e.id].m || {}).length) ? `<span class="cseal">${seals(e.id, true)}</span>` : ""}${n ? `<span class="stt sv">★ ${n} saved</span>` : ""}</span></a></li>`; }).join("")
    || `<li class="empty">No stories match. Try another level or track.</li>`;
}
$("facets").addEventListener("click", ev => { const c = ev.target.closest("[data-f]"); if (!c) return; lib[c.dataset.f] = c.dataset.v; library(); });
$("sort").addEventListener("change", ev => { lib.sort = ev.target.value; library(); });
$("fbtn").addEventListener("click", () => { const f = $("facets"), open = f.hidden; f.hidden = !open; $("fbtn").setAttribute("aria-expanded", open); });
let qt = 0; $("q").addEventListener("input", ev => { clearTimeout(qt); qt = setTimeout(() => search(ev.target.value), 160); });

/* ---------------------------------------------- views */
function route() {
  stopAll(); whole = false; paused = false; cur = -1;
  const id = decodeURIComponent(location.hash.slice(1));
  const e = IDX.find(x => x.id === id);
  const isDict = id === "dict" || id.startsWith("dict/"), isWrite = id === "write" || id.startsWith("write/"), isCards = id === "cards" || id.startsWith("cards/"), isProg = id === "progress";
  if (!isWrite) wstop();
  $("lib").hidden = !!e || isDict || isWrite || isCards || isProg; $("progress").hidden = !isProg; $("pgbtn").setAttribute("aria-current", isProg ? "page" : "false"); $("dict").hidden = !isDict; $("write").hidden = !isWrite; $("cards").hidden = !isCards; document.body.classList.toggle("on-cards", isCards || isWrite || isProg); DS.close(); $("rd").hidden = !e; $("bar").hidden = !e; $("tabs").hidden = !!e;
  document.querySelectorAll("[data-tab]").forEach(a => a.toggleAttribute("aria-current", a.dataset.tab === (isDict ? "dict" : isWrite ? "write" : isCards ? "cards" : isProg ? "" : "lib")));
  if (document.querySelector(".wr")) dispatchEvent(new KeyboardEvent("keydown", {key: "Escape"}));   // close an open parts or Write it panel
  if (!$("sheet").hidden) shut();
  if (isDict) { allLevels(); dictView(id.slice(5)); scrollTo(0, 0); return; }
  if (isWrite) { writeView(id.split("/").slice(1)); scrollTo(0, 0); return; }
  if (isCards) { cardsView(id.split("/").slice(1)); scrollTo(0, 0); return; }
  if (isProg) { progressView(); scrollTo(0, 0); return; }
  if (!e) { library(); scrollTo(0, 0); return; }
  const go = st => { S = st; loaded[st.id] = st; renderStory(); scrollTo(0, 0); };
  if (loaded[e.id]) go(loaded[e.id]);
  else { $("story").innerHTML = `<p class="hint">Loading the story…</p>`; fetch(RD + e.path, {cache: "no-cache"}).then(r => r.json()).then(go).catch(() => { $("story").innerHTML = `<p class="hint">The story could not load just now. Please try again in a moment.</p>`; }); }
}
addEventListener("hashchange", route);
/* The wordmark stays on one line at any width and any text size the phone sets: shrink it until it fits. */
function fitMark() {
  const h = $("wm"); if (!h) return;
  h.style.fontSize = ""; h.style.whiteSpace = "nowrap";
  const room = h.parentElement.clientWidth; let fs = parseFloat(getComputedStyle(h).fontSize);
  while (h.scrollWidth > room && fs > 13) { fs -= 1; h.style.fontSize = fs + "px"; }
  if (h.scrollWidth > room) h.style.whiteSpace = "normal";
}
fitMark(); addEventListener("resize", fitMark); if (document.fonts) document.fonts.ready.then(fitMark);
if (window.visualViewport) visualViewport.addEventListener("resize", fitMark);

/* ---------------------------------------------- the dictionary
   data/dict.json: every HSK 3.0 word (level from the 2025 syllabus, reading and meanings from CC-CEDICT) and every
   character of those words (Make Me a Hanzi). Search: characters (simplified or traditional), pinyin with or without
   tones (also tone numbers), English. An entry: meanings, level, Listen, Write it, Save, character parts, words built
   from each character, and the stories that use it. */
let WRITE = {}, WLV = new Map(), wlv = "1-2";
const WLEVELS = ["1-2", "3", "4", "5", "6", "7-9"], WLAB = l => "HSK " + l.replace("-", "–");
let TOP = [], TOPR = new Map(), dgrp = "", STARTER = new Set(), DJ = null, DMAP = null, DSTROKES = new Set(), dsel = "all", dshow = 60, dq = "", CEX = null, cexLoad = null;
const LVL = n => n === 0 ? "Starter" : n === 7 ? "HSK 7–9" : n === 8 ? "Chengyu" : n === -2 ? "Beyond HSK" : n > 0 ? "HSK " + n : "Character";
const lvRank = n => n === -1 ? 9 : n === -2 ? 10 : n;
const plainPy = s => s.toLowerCase().replace(/[ǖǘǚǜü]/g, "v").replace(/u:/g, "v").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const MARKS = /[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]/i;
const joinPy = py => py.split(/\s+/).map((s, i) => (i && /^[aoeāáǎàēéěèōóǒò]/i.test(s) ? "'" : "") + s).join("");
const loadDict = () => DJ ? Promise.resolve(DJ) : fetch(RD + "data/dict.json").then(r => r.json()).then(d => {
  DSTROKES = new Set([...(d.strokes || "")]); STARTER = new Set(d.starter || []);
  WRITE = d.write || {}; WLV = new Map(); Object.entries(WRITE).forEach(([l, cs]) => [...cs].forEach((c, i) => WLV.set(c, {l, i})));
  DJ = d.w.map(([zh, trad, py, lv, en, cy]) => ({zh, trad, py, lv, en, cy, jp: joinPy(py), pp: plainPy(py).replace(/[\s']/g, ""),
    mp: py.toLowerCase().replace(/[\s']/g, ""), el: en.join(" ; ").toLowerCase()}));
  DMAP = new Map(DJ.map(e => [e.zh, e]));
  TOP = d.top || []; TOPR = new Map(TOP.map(([rk, zh]) => [zh, rk]));
  for (const [, zh, py, en] of TOP) if (!DMAP.has(zh)) { const e = {zh, trad: "", py, lv: -2, en: [en], jp: joinPy(py), pp: plainPy(py).replace(/[\s']/g, ""), mp: py.toLowerCase().replace(/[\s']/g, ""), el: en.toLowerCase()}; DJ.push(e); DMAP.set(zh, e); }
  return DJ;
});
/* The rest of CC-CEDICT (about 98,000 entries not on the HSK lists, data/cedict.json, 3.5 MB on the wire): loaded the
   first time someone searches, then searched with everything else; its entries show as "Beyond HSK". */
const loadCex = () => CEX ? Promise.resolve(CEX) : cexLoad || (cexLoad = fetch(RD + "data/cedict.json").then(r => r.json()).then(d => {
  CEX = d.w.map(([zh, trad, py, en]) => ({zh, trad, py, lv: -2, en, jp: joinPy(py), pp: plainPy(py).replace(/[\s']/g, ""),
    mp: py.toLowerCase().replace(/[\s']/g, ""), el: en.join(" ; ").toLowerCase()}));
  for (const e of CEX) if (!DMAP.has(e.zh)) { DJ.push(e); DMAP.set(e.zh, e); }
  return CEX;
}));
/* Search: characters (simplified or traditional); pinyin with or without tones (also tone numbers); English as whole
   words. A Latin query can be both pinyin and English ("me", "fan"), so its hits come in two groups. */
function dsearch(q) {
  q = q.trim(); if (!q) return null;
  const pop = e => -(FQ ? fscore(e.zh) : 0);
  const byRank = (a, b) => a.s - b.s || lvRank(a.e.lv) - lvRank(b.e.lv) || pop(a.e) - pop(b.e) || a.e.zh.length - b.e.zh.length;
  if (HAN.test(q)) return DJ.filter(e => e.zh.includes(q) || (e.trad && e.trad.includes(q)))
    .map(e => ({e, s: e.zh === q || e.trad === q ? 0 : e.zh.startsWith(q) ? 1 : 2, g: "zh"})).sort(byRank);
  const ql = q.toLowerCase().replace(/\s+/g, " "), qp = plainPy(ql).replace(/[\s'1-5]/g, ""), marked = MARKS.test(q), qm = ql.replace(/[\s']/g, "");
  const word = new RegExp("(^|[^a-z])" + ql.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "($|[^a-z])");
  const py = [], en = [];
  for (const e of DJ) {
    if (qp && /^[a-zü:0-9 'āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]+$/i.test(ql) && (marked ? e.mp.startsWith(qm) : e.pp.startsWith(qp)))
      py.push({e, s: (marked ? e.mp === qm : e.pp === qp) ? 0 : 1, g: "py"});
    if (word.test(e.el)) {
      const senses = e.en.flatMap(m => m.toLowerCase().split(/;\s*/)).map(x => x.replace(/\s*\([^)]*\)/g, "").trim());
      en.push({e, s: senses.some(x => x === ql || x === "to " + ql) ? 0 : senses.some(x => x.split(/,\s*/).includes(ql)) ? 0.5 : 1, g: "en"});
    }
  }
  return py.sort(byRank).concat(en.sort((a, b) => a.s - b.s || pop(a.e) - pop(b.e) || lvRank(a.e.lv) - lvRank(b.e.lv)));
}
function dictView(entry) {
  $("dres").innerHTML = DJ ? "" : `<li class="empty">Loading the dictionary…</li>`;
  loadDict().then(() => { renderDict(); if (entry) { if (DMAP.get(entry)) dentry(entry); else loadCex().then(() => dentry(entry)).catch(() => {}); } loadFreq().then(() => { if (dq) renderDict(); }).catch(() => {}); })
    .catch(() => { $("dres").innerHTML = `<li class="empty">The dictionary could not load just now. Please try again in a moment.</li>`; });
}
function renderDict() {
  document.title = "Dictionary · effrtlss / mandarin";
  const inStories = new Set(IDX.flatMap(e => e.vocab));
  const opts = [["all", "All"], ["top", "Top 100"], ["story", "In the stories"], ["w", "Read & write"], ["8", "Chengyu"], ["0", "Starter 170"], ["1", "HSK 1"], ["2", "HSK 2"], ["3", "HSK 3"], ["4", "HSK 4"], ["5", "HSK 5"], ["6", "HSK 6"], ["7", "HSK 7–9"], ["-1", "Characters"]];
  $("dchips").innerHTML = opts.map(([v, l]) => `<button type="button" class="chip" data-dsel="${v}" aria-pressed="${dsel === v}">${esc(l)}</button>`).join("");
  $("dsub").innerHTML = (dsel === "w" ? `<p class="dnote">The characters the HSK exam asks you to read <em>and</em> write by hand: 1,200 in all, listed level by level in the 2025 syllabus. <a href="#write/${wlv}">Practise ${esc(WLAB(wlv))} from memory ›</a></p><div class="wlvrow" role="group" aria-label="Which level">${WLEVELS.map(l => `<button type="button" class="chip sm" data-wlv="${l}" aria-pressed="${wlv === l}">${esc(WLAB(l))} <b>${[...(WRITE[l] || "")].length}</b></button>`).join("")}</div>`
       : dsel === "8" ? `<p class="dnote">Our own chengyu: every four-character idiom from the effrtlss classics. Each one opens its full page in <a href="/chengyu/">Explore Chengyu</a>.</p>`
       : dsel === "all" && !dq ? `<p class="dnote">Every HSK 3.0 word and character, our chengyu, and the rest of CC-CEDICT, about 110,000 entries, as soon as you search.</p>`
       : dsel === "top" ? `<p class="dnote">The 100 words used most in Chinese, in order from #1, ranked by the Shiberu 2026 frequency list. Together they make up about ${Math.round(TOP.reduce((n, r) => n + r[4], 0) / 1e4)}% of everyday text and speech.</p>`
       : dsel === "0" ? `<p class="dnote">The Starter list: the 170 most common HSK 1 words, ranked by the Shiberu frequency list. Starter stories use only these.</p>` : "");
  const hits = dsearch(dq);
  let H = hits || DJ.map(e => ({e, g: ""}));
  const keep = e => dsel === "top" ? TOPR.has(e.zh) : dsel === "8" ? !!e.cy : dsel === "w" ? e.zh.length === 1 && WLV.has(e.zh) && WLV.get(e.zh).l === wlv : dsel === "story" ? inStories.has(e.zh) : dsel === "0" ? STARTER.has(e.zh) : dsel === "-1" ? e.zh.length === 1 : dsel === "all" ? true : String(e.lv) === dsel;
  H = H.filter(h => keep(h.e));
  let L = H.map(h => h.e);
  if (!dq && dsel === "w") { H = H.slice().sort((a, b) => WLV.get(a.e.zh).i - WLV.get(b.e.zh).i); L = H.map(h => h.e); }
  if (!dq && dsel === "top") { H = H.slice().sort((a, b) => TOPR.get(a.e.zh) - TOPR.get(b.e.zh)); L = H.map(h => h.e); }
  if (!dq && dsel === "story") { H = H.slice().sort((a, b) => lvRank(a.e.lv) - lvRank(b.e.lv) || a.e.zh.length - b.e.zh.length); L = H.map(h => h.e); }
  $("dn").textContent = `${L.length.toLocaleString()} ${L.length === 1 ? "entry" : "entries"}${dq && !CEX && cexLoad ? " · searching all of CC-CEDICT…" : ""}`;
  let both = H.some(h => h.g === "py") && H.some(h => h.g === "en");
  if (both && dgrp) { H = H.filter(h => h.g === dgrp); L = H.map(h => h.e); both = false; }
  const full = {py: H.filter(x => x.g === "py").length, en: H.filter(x => x.g === "en").length};
  if (both) { H = H.filter(h => h.g === "en").slice(0, 8).concat(H.filter(h => h.g === "py").slice(0, 8)); L = H.map(h => h.e); }
  const head = (h, i) => both && (i === 0 || H[i - 1].g !== h.g) ? `<li class="dgroup">${h.g === "py" ? `Pinyin · ${esc(dq.trim())}` : `English · “${esc(dq.trim())}”`}${full[h.g] > 8 ? `<button type="button" class="lk mini" data-dgrp="${h.g}">See all ${full[h.g]}</button>` : `<span>${full[h.g]}</span>`}</li>` : "";
  $("dres").innerHTML = L.length ? H.slice(0, dsel === "top" && !dq ? 100 : dshow).map((h, i) => [h.e, head(h, i)]).map(([e, hd]) => `${hd}<li><button type="button" class="dw${dsel === "top" ? " top" : ""}" data-entry="${esc(e.zh)}">
      ${dsel === "top" ? `<span class="rk">${TOPR.get(e.zh)}</span>` : ""}<b lang="zh-Hans">${esc(e.zh)}</b><span class="dmid"><i>${esc(e.jp)}</i><span class="den">${esc(e.en[0] || "")}</span></span><span class="lv">${esc(LVL(e.lv))}${e.zh.length === 1 && WLV.has(e.zh) ? `<b class="mwd" title="Read and write: ${esc(WLAB(WLV.get(e.zh).l))}">✎</b>` : ""}</span></button></li>`).join("")
    : `<li class="empty">${dq ? `Nothing matches “${esc(dq)}”${dsel !== "all" ? " here. Try All." : "."}` : "No entries here yet."}</li>`;
  $("dmore").hidden = L.length <= (dsel === "top" && !dq ? 100 : dshow);
}
function dentry(zh, nav) {
  const e = DMAP && DMAP.get(zh); if (!e) return;
  const chars = [...zh].filter(c => HAN.test(c));
  inspect(zh, {py: e.jp, syl: e.py.split(/\s+/), gloss: e.en[0] || "", senses: e.en, lv: e.cy && e.lv !== 8 ? LVL(e.lv) + " · Chengyu" : LVL(e.lv), trad: e.trad, canWrite: chars.every(c => DSTROKES.has(c)), cy: e.cy, nav});
}
$("dq").addEventListener("input", ev => { clearTimeout(qt); qt = setTimeout(() => { dq = ev.target.value; dshow = 60; dgrp = ""; if (dq.trim() && dsel === "story") dsel = "all";
  if (DJ) { if (dq.trim() && !CEX) loadCex().then(() => { if (dq.trim()) renderDict(); }).catch(() => {}); renderDict(); } }, 160); });
$("dres").addEventListener("click", ev => { const g = ev.target.closest("[data-dgrp]"); if (g) { ev.stopPropagation(); dgrp = g.dataset.dgrp; dshow = 60; renderDict(); } });
$("dsub").addEventListener("click", ev => { const w = ev.target.closest("[data-wlv]"); if (w) { wlv = w.dataset.wlv; dshow = 60; renderDict(); } });
$("dchips").addEventListener("click", ev => {
  const c = ev.target.closest("[data-dsel]"); if (!c) return; dsel = c.dataset.dsel; dshow = 60; renderDict(); });
$("dmore").addEventListener("click", () => { dshow += 120; renderDict(); });
document.addEventListener("click", ev => { const t = ev.target.closest("[data-entry]"); if (!t || !DJ) return; ev.preventDefault();
  const inSheet = !!t.closest("#sh-body") && !$("sheet").hidden && curZ; if (inSheet) { ihist.push(curZ); dentry(t.dataset.entry, true); } else dentry(t.dataset.entry); });
/* ---------------------------------------------- Cards: meaning cards with spaced review
   Decks: your Word Bank (the words you saved) and premade topic decks of everyday words (numbers, colors, school,
   sports, tech and more), each word with its reading, meaning and HSK level from the dictionary. Two ways round:
   Chinese first (say what it means) or English first (recall the word). Again / Hard / Good / Easy spaces each card
   out; progress lives in this browser: localStorage "rd-srs" {word: {iv: days, n: answers, due: time}}, deck "rd-cdeck",
   direction "rd-cdir". Chengyu keep their own flash cards (CARDS). */
const DECKS = [["numbers","Numbers","数字",["一","二","三","四","五","六","七","八","九","十","零","百","千","万","两","第","半","几","多少"]],["colors","Colors","颜色",["颜色","红色","白色","黑色","黄色","绿色","红","白","黑","黄","蓝","绿","灰色","深","浅"]],["family","Family","家人",["家","爸爸","妈妈","哥哥","姐姐","弟弟","妹妹","儿子","女儿","爷爷","奶奶","丈夫","妻子","孩子","家人","父母","叔叔","阿姨"]],["time","Time & days","时间",["今天","明天","昨天","现在","早上","上午","中午","下午","晚上","星期","周末","月","年","点","分钟","小时","时候","生日"]],["food","Food & drink","吃喝",["饭","米饭","面","包子","菜","水果","苹果","鸡蛋","肉","鱼","面包","蛋糕","茶","咖啡","水","牛奶","饭店","好吃","饿","渴"]],["school","School","学校",["学校","学生","老师","同学","教室","上课","下课","书","本子","笔","考试","作业","学习","问题","回答","汉字","大学","年级","数学","历史","黑板"]],["sports","Sports & hobbies","运动",["运动","跑步","游泳","足球","篮球","网球","比赛","赢","输","队","球","体育","爱好","跳舞","音乐","电影","游戏"]],["tech","Tech","科技",["手机","电脑","电视","电话","网","上网","网站","邮件","打电话","发","照片","视频","号码","密码","短信","充电","软件","下载","屏幕","电池","机器人"]],["weather","Weather & seasons","天气",["天气","下雨","冷","热","晴","阴","风","雨","雪","云","太阳","温度","春天","夏天","秋天","冬天","季节"]],["body","The body","身体",["头","眼睛","耳朵","鼻子","嘴","手","脚","腿","头发","脸","肚子","牙","心","身体","生病","医生","医院","疼"]],["animals","Animals","动物",["动物","狗","猫","鸟","鱼","马","牛","羊","猪","鸡","老虎","猴子","兔子","蛇"]],["nature","Nature","大自然",["山","河","海","树","花","草","太阳","月亮","星星","天","地","石头","森林","湖"]],["travel","Getting around","交通",["车","汽车","出租车","公交车","地铁","火车","飞机","自行车","船","机场","车站","路","开车","坐","走","左边","右边","前面","后面","地图"]],["town","Places in town","地方",["商店","超市","银行","医院","饭馆","公园","图书馆","邮局","酒店","宾馆","电影院","学校","公司","洗手间","街"]],["home","At home","家里",["房子","房间","门","窗户","桌子","椅子","床","电视","冰箱","厨房","洗澡","睡觉","起床","钥匙","灯","沙发"]],["clothes","Clothes","衣服",["衣服","裤子","裙子","鞋","帽子","衬衫","大衣","袜子","穿","戴"]],["jobs","Jobs","工作",["工作","医生","老师","司机","警察","律师","经理","记者","工人","农民","厨师","公司","上班","下班","同事"]],["feelings","Feelings","心情",["高兴","快乐","难过","生气","害怕","着急","累","开心","喜欢","爱","担心","紧张","舒服","失望","笑","哭"]],["shopping","Shopping","买东西",["买","卖","钱","块","元","贵","便宜","商店","东西","打折","付","信用卡","现金"]]];
const DGL = {"一":"one","零":"zero","两":"two (of something)","第":"makes order words: 第一 first, 第二 second","几":"how many; a few","深":"dark (of a color)","浅":"light (of a color)","爸爸":"dad","妈妈":"mom","爷爷":"grandpa (father's father)","奶奶":"grandma (father's mother)","叔叔":"uncle","阿姨":"aunt; auntie","家人":"family","家":"home; family","月":"month","年":"year","点":"o'clock","时候":"time; moment","早上":"morning","饭":"meal; cooked rice","面":"noodles","包子":"steamed stuffed bun","菜":"dish; vegetable","饭店":"restaurant; hotel","牛奶":"milk","咖啡":"coffee","同学":"classmate","笔":"pen","考试":"exam; to take an exam","问题":"question; problem","年级":"grade (in school)","学习":"to study; to learn","运动":"sports; to exercise","跑步":"to run; jogging","游泳":"to swim","比赛":"match; competition","赢":"to win","队":"team","爱好":"hobby","游戏":"game","网":"the internet","发":"to send","照片":"photo","号码":"number","密码":"password","屏幕":"screen","电池":"battery","充电":"to charge (a battery)","软件":"software","机器人":"robot","邮件":"mail; email","热":"hot","晴":"sunny; clear","阴":"cloudy; overcast","季节":"season","冷":"cold","春天":"spring","头发":"hair","肚子":"belly; tummy","嘴":"mouth","疼":"to hurt; sore","心":"heart","身体":"body; health","生病":"to get sick","牛":"cow; ox","兔子":"rabbit","羊":"sheep; goat","天":"sky; day","地":"earth; ground","星星":"star","月亮":"the moon","车":"car; vehicle","汽车":"car","公交车":"bus","车站":"station","路":"road","坐":"to sit; to ride (a bus, train)","走":"to walk; to go","右边":"right side","左边":"left side","前面":"in front","后面":"behind","地铁":"subway","宾馆":"hotel","洗手间":"restroom","超市":"supermarket","公园":"park","公司":"company","床":"bed","洗澡":"to bathe; to shower","灯":"lamp; light","睡觉":"to sleep","起床":"to get up","沙发":"sofa","戴":"to wear (a hat, glasses, a watch)","裤子":"pants; trousers","大衣":"coat","袜子":"socks","穿":"to wear; to put on","工作":"job; to work","司机":"driver","农民":"farmer","厨师":"chef; cook","下班":"to finish work","上班":"to go to work","快乐":"happy; joyful","难过":"sad","生气":"angry","害怕":"afraid","着急":"worried; in a hurry","开心":"happy; glad","喜欢":"to like","爱":"to love","笑":"to laugh; to smile","哭":"to cry","块":"kuai (yuan, in speech)","元":"yuan","东西":"thing; stuff","打折":"discount; on sale","付":"to pay","便宜":"cheap","贵":"expensive"};
const SRS = jget("rd-srs", {});
let CDIR = store.get("rd-cdir") === "en" ? "en" : "zh", cq = [], cdeck = "";
const srsGrade = (z, r) => { const s = SRS[z] || {iv: 0, n: 0}, day = 864e5; act();
  s.ok = r === "again" ? [] : [...new Set([...(s.ok || []), dayNo()])];   // the days it was recalled; a miss starts over
  s.iv = r === "again" ? 0 : r === "hard" ? Math.max(1, s.iv * 1.2) : r === "good" ? Math.max(1, s.iv * 2.5) : Math.max(4, s.iv * 4);
  s.n++; s.due = Date.now() + (s.iv ? s.iv * day : 60e3); SRS[z] = s; store.set("rd-srs", JSON.stringify(SRS)); };
const learned = ws => ws.filter(z => SRS[z] && SRS[z].iv >= 1).length;
const cgloss = z => DGL[z] || short((DMAP.get(z) || {en: [""]}).en[0]).replace(/^\((coll|loanword)\.?\)\s*/i, "");
const bankWords = () => (window.CYX ? CYX.saved() : []).filter(z => { const e = DMAP.get(z); return e && e.lv !== 8; });
function deckWords(k) { if (k === "bank") return bankWords(); if (k === "top") return TOP.map(r => r[1]).filter(z => DMAP.has(z)); const d = DECKS.find(x => x[0] === k); return d ? d[3].filter(z => DMAP.has(z)) : []; }
function cardsView(args) {
  document.title = "Cards · effrtlss / mandarin"; allLevels();
  $("cbody").innerHTML = `<p class="hint">Loading the cards…</p>`;
  loadDict().then(() => {
    const want = args[0] || store.get("rd-cdeck") || (bankWords().length ? "bank" : "numbers");
    cdeck = want === "bank" || want === "top" || DECKS.some(d => d[0] === want) ? want : "numbers"; store.set("rd-cdeck", cdeck);
    const now = Date.now(), ws = deckWords(cdeck);
    cq = shuffle(ws.filter(z => !SRS[z] || SRS[z].due <= now)).slice(0, 20);
    drawCards();
  }).catch(() => { $("cbody").innerHTML = `<p class="hint">The cards could not load just now. Please try again in a moment.</p>`; });
}
function drawCards() {
  const d = DECKS.find(x => x[0] === cdeck), ws = deckWords(cdeck), l = learned(ws);
  const name = d ? d[1] : cdeck === "top" ? "Top 100" : "Word Bank", sub = d ? d[2] : cdeck === "top" ? "最常用" : "";
  $("cards-h").innerHTML = `<button type="button" class="dkname" data-decks aria-haspopup="dialog" aria-expanded="false"><span>${esc(name)}</span>${sub ? `<span class="dkn" lang="zh-Hans">${esc(sub)}</span>` : ""}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>`;
  $("cn").textContent = `${l} of ${ws.length} learned`;
  $("cbody").innerHTML = `<div class="fcard" id="fcard" aria-live="polite"></div>
    <p class="cside" role="group" aria-label="Which side first"><button type="button" data-cdir="zh" aria-pressed="${CDIR === "zh"}">Chinese first</button><span aria-hidden="true">/</span><button type="button" data-cdir="en" aria-pressed="${CDIR === "en"}">English first</button></p>
    ${ws.length ? `<details class="cwords"><summary>See all ${ws.length} words</summary><ul class="dres">${ws.map(z => { const e = DMAP.get(z); return `<li><button type="button" class="dw" data-entry="${esc(z)}"><b lang="zh-Hans">${esc(z)}</b><span class="dmid"><i>${esc(e.jp)}</i><span class="den">${esc(cgloss(z))}</span></span><span class="lv">${esc(LVL(e.lv))}${SRS[z] && SRS[z].iv >= 1 ? " ✓" : ""}</span></button></li>`; }).join("")}</ul></details>` : ""}
    <p class="cfoot"><a href="${esc(CARDS)}" data-deck>Chengyu cards</a><a href="credits/">Sources and credits</a></p>`;
  document.querySelectorAll("[data-cdir]").forEach(b => b.addEventListener("click", () => { CDIR = b.dataset.cdir; store.set("rd-cdir", CDIR); drawCards(); }));
  showCard();
}
/* the deck sheet (shared shape with the other reader): open(groups, current, onPick) */
const DS = {
  open(groups, cur, pick, label) {
    const m = $("deckmenu");
    m.innerHTML = `<div class="dsback" data-dsclose></div><div class="dsbox" role="dialog" aria-modal="true" aria-label="${esc(label || "Pick a deck")}"><span class="dsgrab" aria-hidden="true"></span>${groups.filter(g => g[1].length).map(([h, rows]) => `<p class="dsg">${esc(h)}</p><ul class="dslist">${rows.map(([k, n, sub, len, note]) => `<li><button type="button" data-ck="${esc(k)}"${cur === k ? ' aria-current="true"' : ""}><span class="dmn">${esc(n)}${sub ? ` <i>${esc(sub)}</i>` : ""}${note ? `<small class="dmx">${esc(note)}</small>` : ""}</span><span class="dmc">${len}</span></button></li>`).join("")}</ul>`).join("")}</div>`;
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
  const cur = location.hash.startsWith("#cards") ? cdeck : "";
  const row = k => { const d = DECKS.find(x => x[0] === k), all = deckWords(k), n = learned(all); return [k, d ? d[1] : k === "top" ? "Top 100" : "Word Bank", d ? d[2] : k === "top" ? "最常用" : "", n ? `${n}/${all.length}` : all.length]; };
  DS.open([["Your words", [row("bank")]], ["Topics", DECKS.map(x => row(x[0]))], ["Top 100", TOP.length ? [row("top")] : []]], cur, k => { location.hash = "#cards/" + k; });
}
document.addEventListener("click", ev => { if (ev.target.closest("[data-decks]")) deckMenu(); if (ev.target.closest("[data-wsets]")) wsetMenu(); });
function wsetMenu() {
  const cnt = its => { const n = its.filter(x => wknown(x.k)).length; return n ? `${n}/${its.length}` : its.length; };
  DS.open([["Characters to write", WLEVELS.map(l => [l, WLAB(l), "", cnt(witems(l))])], ["Your words", [["bank", "Word Bank", "", cnt(wbank())]]]], wdeck, k => { location.hash = "#write/" + k; });
}
function showCard() {
  const box = $("fcard"), ws = deckWords(cdeck), z = cq[0];
  if (cdeck === "bank" && !ws.length) { box.innerHTML = `<p class="fdone">Save words from the stories or the dictionary with ☆ Save, and they come back here as flash cards, spaced out so you see each one just before you'd forget it. Until then, try a topic deck.</p>`; return; }
  if (!z) { const l = learned(ws); box.innerHTML = `<p class="fdone">${l === ws.length ? "You've learned every word in this deck." : "Nothing more to review in this deck right now."} ${l} of ${ws.length} learned. Come back later, or pick another deck.</p>`; return; }
  const e = DMAP.get(z), lv = `<span class="lv">${esc(LVL(e.lv))}</span>`;
  const zhSide = `<button type="button" class="ffront" data-say="${esc(z)}"><b lang="zh-Hans">${esc(z)}</b><span>tap to hear</span></button>`;
  const front = CDIR === "zh" ? zhSide : `<p class="fe big">${esc(cgloss(z))}</p>`;
  const back = CDIR === "zh" ? `<p class="fr">${esc(e.jp)}</p><p class="fe">${esc(cgloss(z))}</p>` : `${zhSide}<p class="fr">${esc(e.jp)}</p>`;
  box.innerHTML = `<p class="fprog">${cq.length} to go</p>${front}<div class="fback" hidden>${back}<p class="fmeta">${lv}<button type="button" class="lnk" data-save="${esc(z)}">☆ Save</button><button type="button" class="lnk" data-entry="${esc(z)}">More ›</button></p></div>
    <p class="fbtns"><button type="button" class="lk solid" id="fshow">Show</button></p>`;
  $("fshow").addEventListener("click", () => {
    box.querySelector(".fback").hidden = false; if (CDIR === "en") tts.say(z, 0.9);
    box.querySelector(".fbtns").innerHTML = [["again", "Again"], ["hard", "Hard"], ["good", "Good"], ["easy", "Easy"]].map(([k, n]) => `<button type="button" class="lk${k === "good" ? " solid" : ""}" data-r="${k}">${n}</button>`).join("");
    box.querySelectorAll("[data-r]").forEach(x => x.addEventListener("click", () => { const r = x.dataset.r; srsGrade(z, r); cq.shift(); if (r === "again") cq.push(z); drawCards(); }));
  });
}
document.addEventListener("click", ev => { const t = ev.target.closest("[data-say]"); if (t) tts.say(t.dataset.say, 0.9); });

/* ---------------------------------------------- Progress: one calm page for how it's going (all in this browser)
   Words: Met = in a story you opened; Learning = studied in Cards, looked up, or written; Known = recalled in Cards on
   two days at least two days apart (a miss starts that over), or last written from memory with no help (Joel, Jan 2). */
const wlast = r => r && (r.l ? r.l === "m" : r.m > 0);
function streak() {
  const d = new Set(jget("rd-days", [])); let t = dayNo(); if (!d.has(t)) t--; let n = 0; while (d.has(t)) { n++; t--; } return n;
}
function progressView() {
  document.title = "Progress · effrtlss / mandarin"; allLevels();
  $("pgbody").innerHTML = `<p class="hint">Loading…</p>`;
  loadDict().catch(() => {}).then(() => {
    const W = wget(), looked = jget("rd-looked", []), qz = jget("rd-quiz", {r: 0, n: 0, k: 0});
    const dd = new Set(jget("rd-days", [])); [...Object.values(W), ...Object.values(marks)].forEach(r => r && r.t && dd.add(dayNo(r.t))); store.set("rd-days", JSON.stringify([...dd].sort((a, b) => a - b).slice(-800)));   // days already studied before this page existed
    const read = IDX.filter(e => state[e.id] === "done"), opened = IDX.filter(e => state[e.id]);
    const met = new Set(opened.flatMap(e => e.vocab));
    const cardKnown = z => { const ok = (SRS[z] || {}).ok || []; return ok.length >= 2 && Math.max(...ok) - Math.min(...ok) >= 2; };
    const known = new Set([...Object.keys(SRS).filter(cardKnown), ...Object.keys(W).filter(k => wlast(W[k]))]);
    const learning = new Set([...Object.keys(SRS).filter(z => SRS[z].n), ...looked, ...Object.keys(W)].filter(z => !known.has(z)));
    const studied = Object.keys(SRS).filter(z => SRS[z].n), end = (dayNo() + 1) * 864e5 + new Date().getTimezoneOffset() * 6e4;
    const due = studied.filter(z => SRS[z].due < end).length;
    const wk = Object.keys(W), wm = wk.filter(k => wlast(W[k])), wh = wk.filter(k => !wlast(W[k]));
    const lv = [...new Set(IDX.map(e => e.hsk))].sort((a, b) => a - b);
    const row = (l, v) => `<li><span>${l}</span><b>${v}</b></li>`;
    const ql = jget("rd-qlog", {}), qids = Object.keys(ql).filter(id => IDX.some(e => e.id === id));
    const qavg = qids.length ? Math.round(100 * qids.reduce((a, id) => a + ql[id].b / ql[id].n, 0) / qids.length) : 0;
    $("pgbody").innerHTML = `<div class="pgtop"><div><b>${read.length}</b><span>Stories read</span></div><div><b>${known.size}</b><span>Words known</span></div><div><b>${streak()}</b><span>Days in a row</span></div></div>
      <p class="pgh">Reading</p><ul class="pgl">${lv.map(n => row(LVN(n), `${read.filter(e => e.hsk === n).length} of ${IDX.filter(e => e.hsk === n).length}`)).join("")}${qids.length ? `<li class="pgtap"><button type="button" data-qscores><span>Quiz average<small>best score on ${qids.length} ${qids.length === 1 ? "story" : "stories"}</small></span><b>${qavg}%<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></b></button></li>` : row("Quiz average", `<i>No quizzes yet</i>`)}</ul>
      <p class="pgh">Words</p><ul class="pgl">${row("Met in stories", met.size)}${row("Learning", learning.size)}${row("Known", known.size)}</ul>
      <p class="pgnote">Known means recalled in Cards on two days at least two days apart, or written from memory with no help. A later miss moves a word back to Learning.</p>
      <p class="pgh">Cards</p><ul class="pgl">${row("Words studied", studied.length)}${row("Due today", due)}</ul>
      <p class="pgh">Writing</p><ul class="pgl">${row("From memory", wm.length)}${row("With help", wh.length)}</ul>
      ${wk.length ? `<details class="cwords pgw"><summary>Reset a written character</summary><ul class="pgr">${wk.sort((a, b) => (W[b].t || 0) - (W[a].t || 0)).map(k => `<li><b lang="zh-Hans">${esc(k)}</b><span>${wlast(W[k]) ? "From memory" : "With help"}</span><button type="button" class="lnk" data-wreset="${esc(k)}">Reset</button></li>`).join("")}</ul></details>` : ""}
      <p class="pgfoot">Saved on this device only. Another phone or computer keeps its own count.</p>
      <p class="cfoot"><a href="credits/">Sources and credits</a></p>`;
  });
}
function titlePy(t) {   // longest dictionary match first, so 银行 reads yínháng
  const out = []; for (let i = 0; i < t.length;) { let j = Math.min(t.length, i + 4); while (j > i + 1 && !(DMAP && DMAP.get(t.slice(i, j)))) j--;
    const w = t.slice(i, j), e = DMAP && DMAP.get(w); out.push(e ? e.jp : [...w].map(pyOf).join("")); i = j; } return out.filter(Boolean).join(" ");
}
function quizSheet() {
  const ql = jget("rd-qlog", {}), md = t => new Date(t).toLocaleDateString("en-US", {month: "short", day: "numeric"});
  const rows = Object.keys(ql).map(id => [IDX.find(e => e.id === id), ql[id]]).filter(([e]) => e).sort((a, b) => b[1].t - a[1].t)
    .map(([e, o]) => [e.id, e.title, titlePy(e.title), `${o.b} of ${o.n}`, `${e.subtitle} · ${e.level} · ${md(o.t)} · ${o.k === 1 ? "1 try" : `${o.k} tries, last ${o.l} of ${o.ln}`}`]);
  DS.open([["Best score on each story", rows]], "", id => { location.hash = "#" + id; }, "Quiz scores");
}
document.addEventListener("click", ev => {
  if (ev.target.closest("[data-qscores]")) { quizSheet(); return; }
  const r = ev.target.closest("[data-wreset]"); if (r) { const d = wget(); delete d[r.dataset.wreset]; store.set("rd-write", JSON.stringify(d)); toast(`Reset ${r.dataset.wreset}`); progressView(); return; }
  if (ev.target.closest("#pgbtn")) location.hash = "#progress";
});
/* ---------------------------------------------- Write: practice and test
   The HSK exam asks you to write 1,200 characters by hand (the 书写字 of the November 2025 syllabus): 100 shared by
   levels 1 and 2, 150 each for levels 3 to 6, and 500 for 7–9. Two modes, each going from more help to less, like the
   reader's Bilingual → Guided Pinyin → Character Only → Listening Only:
   - Practice: for each character, Watch (the strokes drawn), Trace (over the outline), With hints (no outline, a hint
     after 2 misses), From memory (the character hidden).
   - Test: as in the exam, the character is only pinyin in a sentence (or a word, where no sentence is written yet),
     with an assist level: With outline, With hints (a hint after 1 miss) or On your own (after 3).
   "From memory" means the last step, or the test On your own or With hints, done with no hint and no Show me; anything
   else counts as written with help and comes round again first. The Word Bank deck does the same with saved words.
   Progress: localStorage "rd-write" {key: {m: from memory, h: with help, t: last time}}; mode "rd-wmode", assist "rd-wassist". */
let WJ = null, wdeck = store.get("rd-wdeck") || "1-2", wq = [], wcur = null, wgen = 0, wwr = null, wpos = 0, whelp = false, wstage = 0, wmiss = 0;
let wmode = store.get("rd-wmode") === "test" ? "test" : "practice", wassist = ["outline", "hints", "own"].includes(store.get("rd-wassist")) ? store.get("rd-wassist") : "own";
const WSTEPS = ["Watch", "Trace", "With hints", "From memory"];
const WASSIST = [["outline", "With outline"], ["hints", "With hints"], ["own", "On your own"]];
const loadWriting = () => WJ ? Promise.resolve(WJ) : fetch(RD + "data/writing.json").then(r => r.json()).then(d => (WJ = d));
const wget = () => { try { return JSON.parse(store.get("rd-write") || "{}"); } catch { return {}; } };
function wmark(k, how) { const d = wget(), r = d[k] || {m: 0, h: 0}; r[how] = (r[how] || 0) + 1; r.l = how; r.t = Date.now(); d[k] = r; store.set("rd-write", JSON.stringify(d)); act(); }
const wknown = k => { const r = wget()[k]; return !!(r && r.m); };
function wstop() { wgen++; if (wwr) try { wwr.cancelQuiz(); } catch {} wwr = null; }
function wbank() {
  return (window.CYX ? CYX.saved() : []).filter(z => DMAP && DMAP.get(z) && [...z].every(c => HAN.test(c) && DSTROKES.has(c)))
    .map(z => { const e = DMAP.get(z); return {k: z, zh: z, at: [...z].map((_, i) => i), syl: e.py.toLowerCase().split(/\s+/), en: e.en[0] || "", word: true}; });
}
function witems(deck) {
  if (deck === "bank") return wbank();
  return [...(WJ.levels[deck] || "")].map(c => { const x = WJ.x[c]; if (!x) return null; const [zh, py, en, at, syl, kind] = x;
    return {k: c, zh, at: [at], syl: [syl], en, py, word: kind === "w"}; }).filter(Boolean);
}
function wmodes() {
  const sw = (attr, cur, opts, label) => `<p class="wsw" role="group" aria-label="${label}">${opts.map(([v, l], i) => `${i ? `<span aria-hidden="true">/</span>` : ""}<button type="button" data-${attr}="${v}" aria-pressed="${cur === v}">${l}</button>`).join("")}</p>`;
  $("wmodes").innerHTML = sw("wmode", wmode, [["practice", "Practice"], ["test", "Test"]], "Practice or test") + (wmode === "test" ? sw("wassist", wassist, WASSIST, "How much help") : "");
}
function writeView(args) {
  wstop();
  const [deck, start] = [args[0] || wdeck, args[1] ? decodeURIComponent(args[1]) : ""];
  document.title = "Write · effrtlss / mandarin"; allLevels();
  $("wcard").innerHTML = `<p class="hint">Loading…</p>`;
  Promise.all([loadDict(), loadWriting()]).then(() => {
    wdeck = deck === "bank" || WJ.levels[deck] ? deck : "1-2"; store.set("rd-wdeck", wdeck);
    const items = witems(wdeck);
    $("write-h").innerHTML = `<button type="button" class="dkname" data-wsets aria-haspopup="dialog" aria-expanded="false"><span>${esc(wdeck === "bank" ? "Word Bank" : WLAB(wdeck))}</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>`;
    wmodes(); $("wchips").innerHTML = "";
    $("wintro").textContent = wmode === "practice"
      ? (wdeck === "bank" ? "Four steps for each saved word: watch, trace, with hints, then from memory." : "Four steps for each character: watch, trace, with hints, then from memory.")
      : (wdeck === "bank" ? "You see the pinyin and the meaning, and write the whole word." : items.every(x => !x.word) ? "As in the exam: each character hides in a sentence as pinyin. Write it." : "Each character hides in a word as pinyin. Write it.");
    if (!items.length) {
      $("wcard").innerHTML = `<p class="empty">${wdeck === "bank" ? "No saved words to write yet. Tap a word in a story or the dictionary, then ☆ Save." : "Nothing to write here yet."}</p>`;
      $("wprog").innerHTML = ""; $("wall").hidden = true; return;
    }
    $("wall").hidden = false;
    const todo = items.filter(x => !wknown(x.k)), done = items.filter(x => wknown(x.k));
    wq = todo.concat(done);
    const s0 = start ? wq.findIndex(x => x.k === start) : -1;
    if (s0 > 0) wq.unshift(wq.splice(s0, 1)[0]);
    wpos = 0; wtiles(items); wprog(items); wshow(wq[0]);
  }).catch(() => { $("wcard").innerHTML = `<p class="empty">This could not load just now. Please try again in a moment.</p>`; });
}
function wprog(items) {
  items = items || witems(wdeck);
  $("wprog").innerHTML = ""; $("wn").textContent = `${items.filter(x => wknown(x.k)).length} of ${items.length} from memory`;
}
// the label of the next one: the character in practice, its pinyin in a test (so it isn't given away)
function wnextLab() { if (!wq.length) return ""; const x = wq[(wpos + 1) % wq.length]; return wmode === "practice" ? `<span lang="zh-Hans">${esc(x.k)}</span>` : esc(x.syl.join(" ")); }
function wtiles(items) {
  items = items || witems(wdeck);
  $("wall-h").textContent = wdeck === "bank" ? `See all ${items.length} words` : `See all ${items.length} characters`;
  const gl = x => { const a = short(DMAP && DMAP.get(x.k) ? DMAP.get(x.k).en[0] : ""); return a.replace(/\s*\([^)]*\)/g, "").split(",")[0].trim() || a.replace(/[()]/g, "").split(",")[0].trim(); };
  $("wtiles").innerHTML = items.map(x => `<button type="button" class="wt${wknown(x.k) ? " ok" : ""}" data-wgo="${esc(x.k)}" aria-label="${esc(x.syl.join(" "))}${wknown(x.k) ? ", written from memory" : ""}">${wknown(x.k) || wmode === "practice" ? `<b lang="zh-Hans">${esc(x.k)}</b>` : `<i>${esc(x.syl.join(" "))}</i>`}<small>${esc(gl(x))}</small></button>`).join("");
}
function wshow(it) {
  wstop(); wcur = it; whelp = false; wmiss = 0; wstage = 0; const g = wgen;
  const chars = [...it.zh], pr = wmode === "practice";
  const blank = new Map(it.at.map((a, j) => [a, j]));
  $("wcard").innerHTML = `${pr ? `<ol class="wsteps" aria-label="Steps">${WSTEPS.map((l, i) => `<li><button type="button" data-wstep="${i}">${l}</button></li>`).join("")}</ol>` : ""}
    <p class="wq" lang="zh-Hans">${chars.map((c, i) => blank.has(i) ? `<span class="wb${blank.get(i) === 0 ? " on" : ""}${pr ? " show" : ""}" data-wb="${blank.get(i)}"><i>${esc(it.syl[blank.get(i)] || "")}</i><b>${pr ? esc(c) : ""}</b></span>` : esc(c)).join("")}</p>
    <div class="wtools"><button type="button" class="lk say mini" data-tts="${esc(it.zh)}">${SAY}Listen</button>${it.word || pr ? "" : `<button type="button" class="lk mini" data-wen aria-expanded="false">Show the English</button>`}</div>
    <p class="we"${it.word || pr ? "" : " hidden"}>${esc(it.en)}</p>
    <div class="wr-stage wstage"><svg class="wr-grid" viewBox="0 0 100 100" aria-hidden="true"><path d="M0 0L100 100M100 0L0 100M50 0V100M0 50H100"/></svg><div class="wr-hw" id="whw"></div></div>
    <p class="wr-msg" id="wmsg" aria-live="polite"></p>
    <div class="wacts">${pr ? "" : `<button type="button" class="lk" data-wact="hint">Show me</button>`}<button type="button" class="lk ac" data-wact="next">Next: ${wnextLab()} ›</button></div>`;
  wwrite(it, 0, g);
}
const wmsg = h => { const m = $("wmsg"); if (m) m.innerHTML = h; };
function wwrite(it, j, g) {
  const c = it.zh[it.at[j]], host = $("whw"); if (!host) return;
  document.querySelectorAll(".wb").forEach(b => b.classList.toggle("on", +b.dataset.wb === j));
  host.innerHTML = ""; wmsg("Loading the strokes…"); wstage = 0;
  const stage = host.parentElement, size = Math.round(stage.clientWidth) || Math.min(320, innerWidth - 72);   // clientWidth: the stage's own width, before the page text size scales it
  const col = (n, f) => (window.CYX && CYX.hw.css(n)) || f;
  (window.CYX ? CYX.hw.load().then(() => CYX.hw.data(c)) : Promise.reject()).then(data => {
    if (g !== wgen) return;
    wwr = HanziWriter.create(host, c, {width: size, height: size, padding: Math.round(size * 0.1), showOutline: false, showCharacter: false,
      strokeColor: col("--ink", "#1A1A1A"), radicalColor: col("--ink", "#1A1A1A"), outlineColor: "rgba(26,26,26,.16)", drawingColor: col("--ink", "#1A1A1A"),
      drawingWidth: 48, highlightColor: col("--ver", "#C84B31"), strokeAnimationSpeed: 1.2, delayBetweenStrokes: 180, charDataLoader: (_, ok) => ok(data)});
    it.n = data.strokes.length;
    if (wmode === "practice") { wstep(it, j, g, it.startAt || 0); return; }
    const opt = wassist === "outline" ? {outline: true, hint: 1} : wassist === "hints" ? {hint: 1} : {hint: 3};
    if (opt.outline) { wwr.showOutline(); whelp = true; }
    wmsg(`${it.at.length > 1 ? `Character ${j + 1} of ${it.at.length}: write` : "Write"} <b>${esc(it.syl[j])}</b>${opt.outline ? " over the outline" : wassist === "own" ? " from memory" : ""}. It has ${it.n} strokes.`);
    wquiz(it, j, g, opt);
  }).catch(() => { if (g === wgen) { host.innerHTML = `<p class="wr-none" lang="zh-Hans">${esc(c)}</p>`; wmsg(`There is no stroke data for ${esc(c)} yet.`); } });
}
// practice: one character through the four steps
function wstep(it, j, g, s) {
  if (g !== wgen || !wwr) return;
  wstage = s; const c = it.zh[it.at[j]];
  document.querySelectorAll(".wsteps li").forEach((li, i) => { li.classList.toggle("on", i === s); li.classList.toggle("done", i < s); });
  const b = document.querySelector(`.wb[data-wb="${j}"]`);
  if (b && !b.classList.contains("done")) b.querySelector("b").textContent = s < 3 ? c : "";
  try { wwr.cancelQuiz(); } catch {}
  wwr.hideCharacter();
  if (s === 0) {
    wwr.showOutline(); wmsg(`Watch how <b lang="zh-Hans">${esc(c)}</b> is written: ${it.n} strokes.`);
    wwr.animateCharacter({onComplete: () => setTimeout(() => { if (g === wgen && wstage === 0 && wcur === it) wstep(it, j, g, 1); }, 600)});   // only if no other step was picked meanwhile
    return;
  }
  if (s === 1) { wwr.showOutline(); wmsg(`Trace <b lang="zh-Hans">${esc(c)}</b> over the outline, stroke by stroke.`); }
  else { wwr.hideOutline(); wmsg(s === 2 ? `Now without the outline. A hint shows after 2 misses.` : `From memory: write <b>${esc(it.syl[j])}</b>.`); }
  if (s === 3 && j === 0) { whelp = false; wmiss = 0; }
  wquiz(it, j, g, {hint: s === 1 ? 1 : s === 2 ? 2 : 3, next: s < 3 ? () => setTimeout(() => { if (wstage === s) wstep(it, j, g, s + 1); }, 700) : null});
}
function wquiz(it, j, g, opt) {
  const n = it.n || 0;
  wwr.quiz({leniency: 1.3, showHintAfterMisses: opt.hint, markStrokeCorrectAfterMisses: opt.hint + 2, highlightOnComplete: true,
    onMistake: s => { if (g !== wgen) return; if (!opt.next && ++wmiss > 2) whelp = true;
      if (s.mistakesOnStroke >= opt.hint) { if (!opt.next) whelp = true; wmsg(`Here is a hint for stroke ${s.strokeNum + 1}.`); } else wmsg(`Not quite. Try stroke ${s.strokeNum + 1} again.`); },
    onCorrectStroke: s => { if (g === wgen && s.strokesRemaining) wmsg(`Good. Stroke ${s.strokeNum + 2} of ${n}.`); },
    onComplete: () => {
      if (g !== wgen) return;
      if (opt.next) { wmsg("Good."); opt.next(); return; }
      const b = document.querySelector(`.wb[data-wb="${j}"]`); if (b) { b.classList.add("done"); b.classList.remove("on", "show"); b.querySelector("b").textContent = it.zh[it.at[j]]; }
      document.querySelectorAll(".wsteps li").forEach(li => { li.classList.remove("on"); li.classList.add("done"); });
      if (j < it.at.length - 1) { setTimeout(() => g === wgen && wwrite(it, j + 1, g), 700); return; }
      it.startAt = 0; wmark(it.k, whelp ? "h" : "m");
      wmsg(whelp ? `Written with help. Try again from memory.` : `From memory, with no help. Well done.`);
      const we = document.querySelector(".we"); if (we) we.hidden = false; const wb = document.querySelector("[data-wen]"); if (wb) { wb.textContent = "Hide the English"; wb.setAttribute("aria-expanded", "true"); }
      const acts = document.querySelector(".wacts"), old = acts && acts.querySelector('[data-wact="again"]'); if (old) old.remove(); if (acts) acts.insertAdjacentHTML("afterbegin", `<button type="button" class="lk${whelp ? " solid" : ""}" data-wact="again">${whelp ? "Try again" : "Write it again"}</button>`);
      const h = document.querySelector('[data-wact="hint"]'); if (h) h.remove();
      if (whelp) { const k = wq.indexOf(it); if (k >= 0) { wq.splice(k, 1); wq.splice(Math.min(wpos + 3, wq.length), 0, it); if (k < wpos) wpos--; } }
      wprog(); wtiles();
      if (!whelp && document.querySelector(".wq")) document.querySelector(".wq").classList.add("ok");
    }});
}
$("write").addEventListener("click", ev => {
  const md = ev.target.closest("[data-wmode]"); if (md) { wmode = md.dataset.wmode; store.set("rd-wmode", wmode); writeView([wdeck, wcur ? encodeURIComponent(wcur.k) : ""]); return; }
  const as = ev.target.closest("[data-wassist]"); if (as) { wassist = as.dataset.wassist; store.set("rd-wassist", wassist); wmodes(); if (wcur) wshow(wcur); return; }
  const st = ev.target.closest("[data-wstep]"); if (st && wwr && wcur) { const j = Math.max(0, [...document.querySelectorAll(".wb")].findIndex(b => b.classList.contains("on"))); wstep(wcur, j, wgen, +st.dataset.wstep); return; }
  const en = ev.target.closest("[data-wen]"); if (en) { const p = document.querySelector(".we"); p.hidden = !p.hidden; en.setAttribute("aria-expanded", String(!p.hidden)); en.textContent = p.hidden ? "Show the English" : "Hide the English"; return; }
  const go = ev.target.closest("[data-wgo]"); if (go) { const k = wq.findIndex(x => x.k === go.dataset.wgo); if (k >= 0) { wpos = k; wshow(wq[k]); $("wcard").scrollIntoView({block: "start", behavior: "smooth"}); } return; }
  const a = ev.target.closest("[data-wact]"); if (!a || !wcur) return;
  if (a.dataset.wact === "next") { wpos = (wpos + 1) % wq.length; wshow(wq[wpos]); return; }
  if (a.dataset.wact === "again") { if (wmode === "practice" && whelp) wcur.startAt = 3; wshow(wcur); return; }   // after help, go straight back to From memory
  if (a.dataset.wact === "hint" && wwr) {   // show the strokes once, then write over the outline
    whelp = true; const g = wgen, j = Math.max(0, [...document.querySelectorAll(".wb")].findIndex(b => b.classList.contains("on")));
    try { wwr.cancelQuiz(); } catch {}
    wwr.hideCharacter(); wwr.showOutline(); wmsg("Watch the strokes.");
    wwr.animateCharacter({onComplete: () => { if (g !== wgen) return; setTimeout(() => { if (g !== wgen) return; wwr.hideCharacter(); wmsg("Now write it over the outline."); wquiz(wcur, j, g, {hint: 1}); }, 400); }});
  }
});
fetch(RD + "data/stories-index.json", {cache: "no-cache"}).then(r => r.json()).then(d => { IDX = d; count(); route(); })
  .catch(e => { $("shelf").innerHTML = `<li class="empty">The library could not load just now. Please try again in a moment.</li>`; console.error(e); });
}
