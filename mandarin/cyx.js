/* effrtlss.one/chengyu/cyx.js : the tools every chengyu shares, on the lookup page, the chengyu pages and the flash cards.
   Listen: plays /chengyu/audio/<characters>.mp3, one recording per chengyu (ElevenLabs voice "Jenny", made once and kept here).
   Write it: each character's strokes play once, then the box takes your writing (Hanzi Writer quiz), with Hanzi Writer (MIT) and the stroke data of
   Make Me a Hanzi (Arphic Public License), both kept on this site under /chengyu/vendor/ and /chengyu/strokes/.
   Save: a star that keeps a chengyu on this device's list (localStorage "cy-saved"), which feeds the flash cards
   and "Copy for Skritter" (the saved chengyu, one per line, ready to paste into a Skritter custom list). */
(() => {
const HAN = /[\u3400-\u9fff\uf900-\ufaff]/;
const BASE = document.documentElement.dataset.cy || "/chengyu/";   // previews set data-cy="./"
const slug = z => [...z].filter(c => HAN.test(c)).join("");
const esc = s => String(s).replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]));

/* ------------------------------------------------ saved list */
const SKEY = "cy-saved";
const LIST = document.documentElement.dataset.list || "My chengyu";   // a page can name the saved list (the readers call it "My list")
let saved = (() => { try { const a = JSON.parse(localStorage.getItem(SKEY) || "[]"); return Array.isArray(a) ? a.filter(x => typeof x === "string") : []; } catch { return []; } })();
let canSave = true;
function store() { try { localStorage.setItem(SKEY, JSON.stringify(saved)); } catch { canSave = false; } }
const isSaved = z => saved.includes(z);
function toggleSave(z) {
  saved = isSaved(z) ? saved.filter(x => x !== z) : [...saved, z];
  store();
  document.querySelectorAll("[data-save]").forEach(b => { if (b.dataset.save === z) paintSave(b); });
  dispatchEvent(new CustomEvent("cy-saved", {detail: {zh: z, on: isSaved(z)}}));
  toast(isSaved(z) ? `★ Added to ${LIST}, for your flash cards` : `Took ${z} off ${LIST}`, 2600);
}
function paintSave(b) {
  const on = isSaved(b.dataset.save);
  b.setAttribute("aria-pressed", on);
  b.innerHTML = on ? "★ Saved" : "☆ Save";
  b.setAttribute("aria-label", on ? `${b.dataset.save} is in ${LIST}. Tap to take it off` : `Save ${b.dataset.save} to ${LIST}`);
}
function copySkritter() {
  if (!saved.length) { toast("Save a few chengyu first (☆ Save on any chengyu)"); return; }
  const text = saved.join("\n");
  const done = () => toast(`Copied ${saved.length} chengyu. Paste them into a Skritter list`);
  (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(done, () => showText(text));
}
function showText(text) {   // when the clipboard is refused, show the list to copy by hand
  const d = panel("Copy for Skritter");
  d.body.innerHTML = `<p class="wr-note">Select the list and copy it, then paste it into a Skritter custom list.</p><textarea class="wr-ta" readonly rows="8">${esc(text)}</textarea>`;
  const ta = d.body.querySelector("textarea"); ta.focus(); ta.select();
}

/* ------------------------------------------------ listen */
let au = null, playing = null;
function play(b) {
  const s = b.dataset.say;
  if (au && playing === s) { au.pause(); au.currentTime = 0; done(); return; }
  if (au) { au.pause(); done(); }
  au = new Audio(BASE + "audio/" + encodeURIComponent(s) + ".mp3");
  playing = s; mark(true);
  au.addEventListener("ended", done);
  au.addEventListener("error", () => { done(); toast("The recording could not play just now"); });
  const pr = au.play(); if (pr && pr.catch) pr.catch(() => { done(); });
}
function mark(on) { document.querySelectorAll("[data-say]").forEach(b => { if (b.dataset.say === playing) b.classList.toggle("on", on); }); }
function done() { mark(false); playing = null; }

/* ------------------------------------------------ the panel (used by Write it and the Skritter fallback) */
let open = null;
function panel(title) {
  close();
  const w = document.createElement("div");
  w.className = "wr"; w.setAttribute("role", "dialog"); w.setAttribute("aria-modal", "true"); w.setAttribute("aria-label", title);
  w.innerHTML = `<div class="wr-box"><div class="wr-top"><p class="wr-h">${esc(title)}</p><button type="button" class="wr-x" aria-label="Close">×</button></div><div class="wr-body"></div></div>`;
  document.body.appendChild(w);
  const back = document.activeElement;
  w.addEventListener("click", ev => { if (ev.target === w || ev.target.closest(".wr-x")) close(); });
  open = {w, back, body: w.querySelector(".wr-body")};
  document.documentElement.classList.add("wr-open");
  w.querySelector(".wr-x").focus();
  return open;
}
function close() {
  if (!open) return;
  if (open.writer && open.writer.cancelQuiz) try { open.writer.cancelQuiz(); } catch {}
  if (open.inline) { open.gen = -1; open = null; return; }   // a writer set into a page stays on the page
  open.w.remove(); open.gen = -1;
  document.documentElement.classList.remove("wr-open");
  if (open.back && open.back.focus) open.back.focus();
  open = null;
}
addEventListener("keydown", ev => { if (ev.key === "Escape" && open && !open.inline) close(); });

/* ------------------------------------------------ write it */
let hwLoad = null;
function loadHW() {
  if (window.HanziWriter) return Promise.resolve();
  return hwLoad || (hwLoad = new Promise((ok, no) => {
    const s = document.createElement("script"); s.src = BASE + "vendor/hanzi-writer.min.js?v=3.7.3"; s.onload = ok; s.onerror = no; document.head.appendChild(s);
  }));
}
// one file per character; a preview can set data-strokes="strokes.json" to load them all from one file
const BUNDLE = document.documentElement.dataset.strokes;
let bundle = null;
const shards = {};   // data-strokes="strokes/": 64 files by code point, strokes/NN.json
const strokeData = c => BUNDLE && BUNDLE.endsWith("/")
  ? (shards[c.codePointAt(0) % 64] || (shards[c.codePointAt(0) % 64] = fetch(BASE + BUNDLE + String(c.codePointAt(0) % 64).padStart(2, "0") + ".json").then(r => r.ok ? r.json() : {}))).then(all => all[c] || Promise.reject(new Error("none")))
  : BUNDLE
  ? (bundle || (bundle = fetch(BASE + BUNDLE).then(r => r.json()))).then(all => all[c] || Promise.reject(new Error("none")))
  : fetch(BASE + "strokes/" + encodeURIComponent(c) + ".json").then(r => r.ok ? r.json() : Promise.reject(new Error("none")));
// a site colour as plain rgb (the tokens use light-dark(), which an SVG fill would not understand)
function css(n) {
  const t = document.createElement("span"); t.style.color = `var(${n})`; t.style.display = "none"; document.body.appendChild(t);
  const c = getComputedStyle(t).color; t.remove(); return /^(rgb|#)/.test(c) ? c : "";
}
// host: an element on the page to write in (the Write chengyu page); without it, Write it opens as a panel
function inline(host) {
  close();
  const body = document.createElement("div"); body.className = "wr-inline"; host.replaceChildren(body);
  open = {w: null, back: null, body, inline: true};
  return open;
}
function writeIt(z, py, host) {
  const chars = [...z].filter(c => HAN.test(c)), pys = (py || "").split(/\s+/).filter(p => /[a-zA-Züāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]/.test(p));
  const d = host ? inline(host) : panel(`Write it: ${z}`);
  d.body.innerHTML = `<div class="wr-chars" role="group" aria-label="Characters">${chars.map((c, i) =>
      `<button type="button" class="wr-c" data-wc="${i}" aria-pressed="${i === 0}"><b lang="zh-Hans">${esc(c)}</b><i>${esc((pys[i] || "").replace(/[,，]$/, ""))}</i></button>`).join("")}</div>
    <div class="wr-fin" hidden></div>
    <div class="wr-stage"><svg class="wr-grid" viewBox="0 0 100 100" aria-hidden="true"><path d="M0 0L100 100M100 0L0 100M50 0V100M0 50H100"/></svg><div class="wr-hw" id="wr-hw"></div></div>
    <p class="wr-msg" id="wr-msg" aria-live="polite"></p>
    <div class="wr-acts"><button type="button" class="lk" data-wa="watch">▶ Watch again</button><button type="button" class="lk ac" data-wa="next">${chars.length > 1 ? "Next character ›" : "Write it again"}</button></div>
    <p class="wr-credit">Stroke order by <a href="https://hanziwriter.org/" target="_blank" rel="noopener">Hanzi Writer</a> (MIT), with stroke data from <a href="https://github.com/skishore/makemeahanzi" target="_blank" rel="noopener">Make Me a Hanzi</a> (<a href="${esc(BASE)}strokes/ARPHICPL.TXT" target="_blank" rel="noopener">Arphic Public License</a>).</p>`;
  let k = 0; d.gen = 0; const slips = [];
  const msg = h => { const m = d.body.querySelector("#wr-msg"); if (m) m.innerHTML = h; };
  const live = g => open === d && d.gen === g;
  const nextBtn = () => d.body.querySelector('[data-wa="next"]');
  const strokes = n => `${n} ${n === 1 ? "stroke" : "strokes"}`;
  // watch the strokes once, then the box takes your writing straight away
  function watchThenWrite(g) {
    const w = d.writer; if (!w) return;
    try { w.cancelQuiz(); } catch {}
    w.hideCharacter();
    msg(`Watch: <b lang="zh-Hans">${esc(chars[k])}</b> has ${strokes(d.n)}.`);
    w.animateCharacter({onComplete: () => { if (live(g)) setTimeout(() => live(g) && write(g), 450); }});
  }
  function write(g) {
    const w = d.writer; if (!w) return;
    w.hideCharacter();
    msg(`Your turn: write <b lang="zh-Hans">${esc(chars[k])}</b> in the box. Stroke 1 of ${d.n}.`);
    w.quiz({
      leniency: 1.5, showHintAfterMisses: 2, markStrokeCorrectAfterMisses: 4, highlightOnComplete: true,
      onCorrectStroke: s => live(g) && s.strokesRemaining && msg(`Good. Stroke ${s.strokeNum + 2} of ${d.n}.`),
      onMistake: s => live(g) && msg(s.mistakesOnStroke >= 2 ? `Follow the hint for stroke ${s.strokeNum + 1}.` : `Not quite. Try stroke ${s.strokeNum + 1} again.`),
      onComplete: s => {
        if (!live(g)) return;
        slips[k] = s.totalMistakes;
        const chip = d.body.querySelector(`[data-wc="${k}"]`); if (chip) chip.classList.add("done");
        const how = s.totalMistakes ? `Done, with ${s.totalMistakes} ${s.totalMistakes === 1 ? "slip" : "slips"}.` : "Well done, no slips.";
        if (k < chars.length - 1) { msg(`${how} Next: <b lang="zh-Hans">${esc(chars[k + 1])}</b>`); setTimeout(() => live(g) && show(k + 1), 1500); }
        else { msg(how); setTimeout(() => live(g) && finish(), 900); }
      }
    });
  }
  // the whole chengyu, written: show it, read it once, and offer to go again
  function finish() {
    const n = slips.reduce((a, b) => a + (b || 0), 0);
    d.body.querySelector(".wr-stage").hidden = true;
    const f = d.body.querySelector(".wr-fin"); f.hidden = false;
    f.innerHTML = `<p class="wr-fin-zh" lang="zh-Hans">${chars.map((c, i) => `<span><b>${esc(c)}</b><i>${esc((pys[i] || "").replace(/[,，]$/, ""))}</i></span>`).join("")}</p>`;
    msg(`You wrote <b lang="zh-Hans">${esc(z)}</b>, ${n ? `with ${n} ${n === 1 ? "slip" : "slips"} in all` : "with no slips"}.`);
    d.body.querySelector(".wr-acts").innerHTML = `<button type="button" class="lk say" data-say="${esc(slug(z))}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4zm12.5 3a4.5 4.5 0 0 0-2.5-4v8a4.5 4.5 0 0 0 2.5-4z"/></svg>Listen</button><button type="button" class="lk ac" data-wa="again">Write it again</button>${d.inline ? `<button type="button" class="lk" data-wa="pick">Write another</button>` : `<button type="button" class="lk" data-wa="close">Done</button>`}`;
    const say = d.body.querySelector(".wr-acts [data-say]"); if (say) play(say);
  }
  function reset() {
    slips.length = 0;
    d.body.querySelectorAll(".wr-c").forEach(b => b.classList.remove("done"));
    d.body.querySelector(".wr-fin").hidden = true; d.body.querySelector(".wr-stage").hidden = false;
    d.body.querySelector(".wr-acts").innerHTML = `<button type="button" class="lk" data-wa="watch">▶ Watch again</button><button type="button" class="lk ac" data-wa="next"></button>`;
    show(0);
  }
  function show(i) {
    if (d.body.querySelector(".wr-stage").hidden) { d.body.querySelector(".wr-fin").hidden = true; d.body.querySelector(".wr-stage").hidden = false;
      d.body.querySelector(".wr-acts").innerHTML = `<button type="button" class="lk" data-wa="watch">▶ Watch again</button><button type="button" class="lk ac" data-wa="next"></button>`; }
    k = i; const g = ++d.gen;
    d.body.querySelectorAll(".wr-c").forEach(b => b.setAttribute("aria-pressed", String(+b.dataset.wc === i)));
    const nb = nextBtn(); if (nb) nb.textContent = i < chars.length - 1 ? "Next character ›" : "Write it again";
    const host = d.body.querySelector("#wr-hw"); host.innerHTML = "";
    if (d.writer) try { d.writer.cancelQuiz(); } catch {}
    d.writer = null; msg("Loading the strokes…");
    const stage = d.body.querySelector(".wr-stage");
    const size = Math.round(stage.getBoundingClientRect().width) || Math.min(320, innerWidth - 72);
    loadHW().then(() => strokeData(chars[i])).then(data => {
      if (!live(g)) return;
      d.writer = HanziWriter.create(host, chars[i], {
        width: size, height: size, padding: Math.round(size * 0.1), showOutline: true, showCharacter: false,
        strokeColor: css("--ink") || "#141414", radicalColor: css("--ver") || "#b8441a", outlineColor: css("--line") || "#d9d0c1",
        drawingColor: css("--teal") || "#1f6f6b", drawingWidth: 48 /* in the 1024-unit character grid, so about the width of a brush stroke at any size */, highlightColor: css("--ver") || "#b8441a",
        strokeAnimationSpeed: 1.2, delayBetweenStrokes: 180, strokeHighlightSpeed: 1.6, charDataLoader: (c, ok) => ok(data)
      });
      d.n = data.strokes.length;
      watchThenWrite(g);
    }).catch(() => {
      if (!live(g)) return;
      host.innerHTML = `<p class="wr-none" lang="zh-Hans">${esc(chars[i])}</p>`;
      msg(`There is no stroke-order data for ${esc(chars[i])} yet.`);
    });
  }
  d.body.addEventListener("click", ev => {
    const c = ev.target.closest("[data-wc]"); if (c) { show(+c.dataset.wc); return; }
    const a = ev.target.closest("[data-wa]"); if (!a) return;
    if (a.dataset.wa === "next") { show(k < chars.length - 1 ? k + 1 : 0); return; }
    if (a.dataset.wa === "watch" && d.writer) watchThenWrite(++d.gen);
    if (a.dataset.wa === "again") reset();
    if (a.dataset.wa === "close") close();
    if (a.dataset.wa === "pick") dispatchEvent(new CustomEvent("cy-write-pick"));
  });
  show(0);
}

/* ------------------------------------------------ parts: how a character is built (Make Me a Hanzi's dictionary, nothing guessed) */
let partsData = null;
const loadParts = () => partsData || (partsData = fetch(BASE + "parts.json?v=1").then(r => r.json()));
const SITE = document.documentElement.dataset.site || "";
const pageOf = z => (SITE ? SITE + "/chengyu/" : BASE) + encodeURIComponent(z) + "/";
const IDS = /[\u2ff0-\u2fff]/g;
const pieces = k => [...k.replace(IDS, "")].filter(x => x !== "？");
let pp = null;
function closeParts() { if (!pp) return; pp.remove(); pp = null; if (!open || open.inline) document.documentElement.classList.remove("wr-open"); }
function partsOf(c, from) {
  closeParts();
  const here = (from && from.closest("[data-zh]") && from.closest("[data-zh]").dataset.zh) || document.documentElement.dataset.zh || "";
  pp = document.createElement("div");
  pp.className = "wr cyparts"; pp.setAttribute("role", "dialog"); pp.setAttribute("aria-modal", "true"); pp.setAttribute("aria-label", `How ${c} is built`);
  pp.innerHTML = `<div class="wr-box"><div class="wr-top"><p class="wr-h">How ${esc(c)} is built</p><button type="button" class="wr-x" aria-label="Close">×</button></div><div class="pp-body"><p class="wr-msg">Loading…</p></div></div>`;
  pp.addEventListener("click", ev => { if (ev.target === pp || ev.target.closest(".wr-x")) closeParts(); });
  document.body.appendChild(pp); document.documentElement.classList.add("wr-open");
  pp.querySelector(".wr-x").focus();
  const me = pp;
  Promise.all([loadParts(), strokeData(c).catch(() => null)]).then(([P, g]) => {
    if (pp !== me) return;
    const r = P.c[c], body = me.querySelector(".pp-body");
    if (!r) { body.innerHTML = `<p class="wr-msg">There are no parts on record for ${esc(c)} yet.</p>`; return; }
    const ks = r.k || [], m = r.m || [], et = r.e || {};
    const shapeOf = i => { const n = r.u && r.u[i]; return n ? `a ${n}-stroke shape` : "a small shape"; };
    // the character, each part in its own colour
    const glyph = g ? `<svg class="pp-glyph" viewBox="0 0 1024 1024" aria-hidden="true"><g transform="translate(0,900) scale(1,-1)">${g.strokes.map((d, i) => `<path class="${m[i] >= 0 && ks.length ? "pc" + Math.min(m[i], 2) : "pcx"}" d="${d}"/>`).join("")}</g></svg>` : `<p class="pp-big" lang="zh-Hans">${esc(c)}</p>`;
    const role = k => et.t === "pictophonetic" ? (et.s && pieces(k).includes(et.s) ? "meaning" : et.f && pieces(k).includes(et.f) ? "sound" : "") : "";
    const partRow = (k, i) => {
      const ps = pieces(k); if (!ps.length) return `<li class="pc${Math.min(i, 2)}"><b class="pp-old">${shapeOf(i)}</b><span>A shape with no name of its own</span></li>`;
      const info = ps.map(x => P.k[x] || {});
      return `<li class="pc${Math.min(i, 2)}"><b lang="zh-Hans">${esc(ps.join(""))}</b><span>${ps.map((x, j) => `${info[j].p ? `<i>${esc(info[j].p.split(", ")[0])}</i> ` : ""}${esc(info[j].d || "")}`).filter(t => t.trim()).join(" · ") || "&nbsp;"}</span>${role(k) ? `<small>gives the ${role(k)}</small>` : ""}</li>`;
    };
    let h = `<div class="pp-top">${glyph}<div><p class="pp-c"><b lang="zh-Hans">${esc(c)}</b> <i>${esc(r.p)}</i></p><p class="pp-d">${esc(r.d)}</p></div></div>`;
    if (ks.length) {
      h += `<p class="pp-eq" lang="zh-Hans">${ks.map((k, i) => `<span class="pc${Math.min(i, 2)}">${pieces(k).length ? esc(pieces(k).join("")) + (k.includes("？") ? ` <small class="pp-old">+ ${shapeOf(i)}</small>` : "") : `<small class="pp-old">${shapeOf(i)}</small>`}</span>`).join(" + ")} = <b>${esc(c)}</b></p><ul class="pp-parts">${ks.map(partRow).join("")}</ul>`;
    } else h += `<p class="pp-note">${esc(c)} is drawn as a single form, not split into parts.</p>`;
    if (et.t === "pictophonetic" && (et.s || et.f)) h += `<p class="pp-note">${et.s ? `<b lang="zh-Hans">${esc(et.s)}</b>${et.h ? ` (${esc(et.h)})` : ""} gives the meaning` : ""}${et.s && et.f ? " and " : ""}${et.f ? `<b lang="zh-Hans">${esc(et.f)}</b> gives the sound` : ""}.</p>`;
    else if (et.h) h += `<p class="pp-note">${et.t === "pictographic" ? "A picture" : "Built from ideas"}: ${esc(et.h.replace(/\u00a0/g, " "))}.</p>`;
    // other chengyu on the site with each part
    const seen = new Set([here]);
    const STROKE = new Set([..."一丨丿丶乙乚亅乛㇒㇏𠃍𠃌⺄"]);   // bare strokes are in nearly everything: no list for them
    const more = ks.flatMap(pieces).filter((x, i, a) => a.indexOf(x) === i && !STROKE.has(x)).map(x => {
      const list = (P.x[x] || []).filter(z => !seen.has(z));
      if (!list.length) return "";
      return `<div class="pp-more"><p><b lang="zh-Hans">${esc(x)}</b> is also in</p><p class="pp-chips">${list.slice(0, 10).map(z => `<a href="${esc(pageOf(z))}" lang="zh-Hans">${[...z].map(ch => (P.c[ch] && (P.c[ch].k || []).some(k => pieces(k).includes(x))) ? `<b>${esc(ch)}</b>` : esc(ch)).join("")}</a>`).join("")}${list.length > 10 ? `<span>and ${list.length - 10} more</span>` : ""}</p></div>`;
    }).join("");
    h += more;
    h += `<p class="pp-foot"><a href="${esc((SITE ? SITE + "/chengyu/" : BASE) + "?q=" + encodeURIComponent(c))}">Every chengyu with ${esc(c)} ›</a></p>
      <p class="wr-credit">Parts and notes from <a href="https://github.com/skishore/makemeahanzi" target="_blank" rel="noopener">Make Me a Hanzi</a> (<a href="${esc(BASE)}parts/LGPL.txt" target="_blank" rel="noopener">LGPL</a>), with gaps filled from CHISE IDS (GPLv2).</p>`;
    body.innerHTML = h;
  }).catch(() => { if (pp === me) me.querySelector(".pp-body").innerHTML = `<p class="wr-msg">The parts could not load just now.</p>`; });
}
addEventListener("keydown", ev => { if (ev.key === "Escape" && pp) closeParts(); if ((ev.key === "Enter" || ev.key === " ") && ev.target.matches && ev.target.matches("span[data-part]")) { ev.preventDefault(); partsOf(ev.target.dataset.part, ev.target); } });

/* ------------------------------------------------ the shared buttons */
function tools(z, py, opts = {}) {
  const s = slug(z);
  return `<span class="cyt">` +
    `<button type="button" class="lk say" data-say="${esc(s)}" aria-label="Listen to ${esc(z)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4zm12.5 3a4.5 4.5 0 0 0-2.5-4v8a4.5 4.5 0 0 0 2.5-4z"/></svg>Listen</button>` +
    (opts.write === false ? "" : `<button type="button" class="lk" data-write="${esc(z)}" data-py="${esc(py || "")}">✎ Write it</button>`) +
    `<button type="button" class="lk save" data-save="${esc(z)}" aria-pressed="${isSaved(z)}">${isSaved(z) ? "★ Saved" : "☆ Save"}</button></span>`;
}
document.addEventListener("click", ev => {
  const t = ev.target;
  const s = t.closest("[data-say]"); if (s) { ev.preventDefault(); ev.stopPropagation(); play(s); return; }
  const w = t.closest("[data-write]"); if (w) { ev.preventDefault(); ev.stopPropagation(); writeIt(w.dataset.write, w.dataset.py); return; }
  const v = t.closest("[data-save]"); if (v) { ev.preventDefault(); ev.stopPropagation(); toggleSave(v.dataset.save); return; }
  const k = t.closest("[data-skritter]"); if (k) { ev.preventDefault(); copySkritter(); return; }
  const pt = t.closest("[data-part]"); if (pt) { ev.preventDefault(); ev.stopPropagation(); partsOf(pt.dataset.part, pt); return; }
}, true);

/* ------------------------------------------------ toast (pages that have none get one) */
function toast(m, ms = 2400) {
  let t = document.getElementById("toast");
  if (!t) { t = document.createElement("div"); t.id = "toast"; t.className = "toast"; t.setAttribute("role", "status"); document.body.appendChild(t); }
  t.textContent = m; t.classList.add("on"); clearTimeout(t.tm); t.tm = setTimeout(() => t.classList.remove("on"), ms);
}

const paintAll = () => document.querySelectorAll("[data-save]").forEach(paintSave);
addEventListener("storage", ev => { if (ev.key === SKEY) { try { saved = JSON.parse(ev.newValue || "[]"); } catch { saved = []; } paintAll(); dispatchEvent(new CustomEvent("cy-saved")); } });
// for the flash cards: read a chengyu aloud without a button, and the pieces of the writer
const sayNow = s => { if (playing === s) return; play({dataset: {say: s}}); };
window.CYX = {partsOf, tools, slug, saved: () => saved.slice(), isSaved, toggleSave, copySkritter, writeIt, base: BASE, canSave: () => canSave, toast, paintAll, sayNow, hw: {load: loadHW, data: strokeData, css}};
if (document.readyState !== "loading") paintAll(); else document.addEventListener("DOMContentLoaded", paintAll);
})();
