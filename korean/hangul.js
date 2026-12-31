/* effrtlss / korean · hangul.js
   Hangul blocks, letters, sound changes and Revised Romanization, written for effrtlss.
   Works in the browser (window.HG) and in Node (module.exports) so the build and the page agree. */
(function (root) {
  "use strict";
  const BASE = 0xAC00, NJUNG = 21, NJONG = 28;
  const CHO = ["ㄱ","ㄲ","ㄴ","ㄷ","ㄸ","ㄹ","ㅁ","ㅂ","ㅃ","ㅅ","ㅆ","ㅇ","ㅈ","ㅉ","ㅊ","ㅋ","ㅌ","ㅍ","ㅎ"];
  const JUNG = ["ㅏ","ㅐ","ㅑ","ㅒ","ㅓ","ㅔ","ㅕ","ㅖ","ㅗ","ㅘ","ㅙ","ㅚ","ㅛ","ㅜ","ㅝ","ㅞ","ㅟ","ㅠ","ㅡ","ㅢ","ㅣ"];
  const JONG = ["","ㄱ","ㄲ","ㄳ","ㄴ","ㄵ","ㄶ","ㄷ","ㄹ","ㄺ","ㄻ","ㄼ","ㄽ","ㄾ","ㄿ","ㅀ","ㅁ","ㅂ","ㅄ","ㅅ","ㅆ","ㅇ","ㅈ","ㅊ","ㅋ","ㅌ","ㅍ","ㅎ"];
  // a final made of two letters, and the two letters
  const CLUSTER = {"ㄳ":["ㄱ","ㅅ"],"ㄵ":["ㄴ","ㅈ"],"ㄶ":["ㄴ","ㅎ"],"ㄺ":["ㄹ","ㄱ"],"ㄻ":["ㄹ","ㅁ"],"ㄼ":["ㄹ","ㅂ"],"ㄽ":["ㄹ","ㅅ"],"ㄾ":["ㄹ","ㅌ"],"ㄿ":["ㄹ","ㅍ"],"ㅀ":["ㄹ","ㅎ"],"ㅄ":["ㅂ","ㅅ"]};
  // the seven sounds a final can make (standard pronunciation, articles 8-11)
  const SEVEN = {"ㄱ":"ㄱ","ㄲ":"ㄱ","ㅋ":"ㄱ","ㄳ":"ㄱ","ㄺ":"ㄱ","ㄴ":"ㄴ","ㄵ":"ㄴ","ㄶ":"ㄴ","ㄷ":"ㄷ","ㅅ":"ㄷ","ㅆ":"ㄷ","ㅈ":"ㄷ","ㅊ":"ㄷ","ㅌ":"ㄷ","ㅎ":"ㄷ",
    "ㄹ":"ㄹ","ㄼ":"ㄹ","ㄽ":"ㄹ","ㄾ":"ㄹ","ㅀ":"ㄹ","ㅁ":"ㅁ","ㄻ":"ㅁ","ㅂ":"ㅂ","ㅍ":"ㅂ","ㅄ":"ㅂ","ㄿ":"ㅂ","ㅇ":"ㅇ"};
  const TENSE = {"ㄱ":"ㄲ","ㄷ":"ㄸ","ㅂ":"ㅃ","ㅅ":"ㅆ","ㅈ":"ㅉ"};
  const ASPIR = {"ㄱ":"ㅋ","ㄷ":"ㅌ","ㅂ":"ㅍ","ㅈ":"ㅊ"};
  const NASAL = {"ㄱ":"ㅇ","ㄷ":"ㄴ","ㅂ":"ㅁ"};
  const isSyl = c => { const n = c.codePointAt(0); return n >= BASE && n <= 0xD7A3; };
  function split(c) { const n = c.codePointAt(0) - BASE; return [CHO[Math.floor(n / (NJUNG * NJONG))], JUNG[Math.floor(n / NJONG) % NJUNG], JONG[n % NJONG]]; }
  function join(cho, jung, jong) { return String.fromCodePoint(BASE + (CHO.indexOf(cho) * NJUNG + JUNG.indexOf(jung)) * NJONG + JONG.indexOf(jong || "")); }
  const clusterOf = (a, b) => Object.keys(CLUSTER).find(k => CLUSTER[k][0] === a && CLUSTER[k][1] === b) || "";

  // letters: name in Korean, Revised Romanization, and a short English hint
  const LETTERS = {
    "ㄱ":["기역","g / k","g as in go; k at the end of a block"], "ㄴ":["니은","n","n as in no"], "ㄷ":["디귿","d / t","d as in do; t at the end"],
    "ㄹ":["리을","r / l","a light flap r between vowels; l at the end"], "ㅁ":["미음","m","m as in me"], "ㅂ":["비읍","b / p","b as in boy; p at the end"],
    "ㅅ":["시옷","s","s as in sea; sh before ㅣ"], "ㅇ":["이응","silent / ng","silent at the top of a block; ng at the end"], "ㅈ":["지읒","j","j as in jam, softer"],
    "ㅊ":["치읓","ch","ch as in church, with a puff of air"], "ㅋ":["키읔","k","k with a puff of air"], "ㅌ":["티읕","t","t with a puff of air"],
    "ㅍ":["피읖","p","p with a puff of air"], "ㅎ":["히읗","h","h as in hat"],
    "ㄲ":["쌍기역","kk","a tight k, no puff of air"], "ㄸ":["쌍디귿","tt","a tight t, no puff of air"], "ㅃ":["쌍비읍","pp","a tight p, no puff of air"],
    "ㅆ":["쌍시옷","ss","a strong, hissing s"], "ㅉ":["쌍지읒","jj","a tight j"],
    "ㅏ":["아","a","a as in father"], "ㅓ":["어","eo","the u in sun, with rounder lips"], "ㅗ":["오","o","o as in go, no glide"], "ㅜ":["우","u","oo as in moon"],
    "ㅡ":["으","eu","oo said with flat, unrounded lips"], "ㅣ":["이","i","ee as in see"], "ㅑ":["야","ya","ya as in yard"], "ㅕ":["여","yeo","yu as in yum"],
    "ㅛ":["요","yo","yo as in yoga"], "ㅠ":["유","yu","you"], "ㅐ":["애","ae","e as in bed"], "ㅔ":["에","e","e as in bed (said the same as ㅐ today)"],
    "ㅒ":["얘","yae","ye as in yes"], "ㅖ":["예","ye","ye as in yes"], "ㅘ":["와","wa","wa as in want"], "ㅙ":["왜","wae","we as in wet"],
    "ㅚ":["외","oe","we as in wet"], "ㅝ":["워","wo","wo as in won"], "ㅞ":["웨","we","we as in wet"], "ㅟ":["위","wi","wee"], "ㅢ":["의","ui","eu gliding to ee"]
  };
  const RR_CHO = {"ㄱ":"g","ㄲ":"kk","ㄴ":"n","ㄷ":"d","ㄸ":"tt","ㄹ":"r","ㅁ":"m","ㅂ":"b","ㅃ":"pp","ㅅ":"s","ㅆ":"ss","ㅇ":"","ㅈ":"j","ㅉ":"jj","ㅊ":"ch","ㅋ":"k","ㅌ":"t","ㅍ":"p","ㅎ":"h"};
  const RR_JUNG = {"ㅏ":"a","ㅐ":"ae","ㅑ":"ya","ㅒ":"yae","ㅓ":"eo","ㅔ":"e","ㅕ":"yeo","ㅖ":"ye","ㅗ":"o","ㅘ":"wa","ㅙ":"wae","ㅚ":"oe","ㅛ":"yo","ㅜ":"u","ㅝ":"wo","ㅞ":"we","ㅟ":"wi","ㅠ":"yu","ㅡ":"eu","ㅢ":"ui","ㅣ":"i"};
  const RR_JONG = {"":"","ㄱ":"k","ㄴ":"n","ㄷ":"t","ㄹ":"l","ㅁ":"m","ㅂ":"p","ㅇ":"ng"};

  const RULES = {
    link: ["Linking", "A final letter slides over to the next block when that block starts with silent ㅇ."],
    hdrop: ["Silent ㅎ", "A final ㅎ goes silent before a vowel."],
    palatal: ["Palatalization", "Final ㄷ or ㅌ before 이 is said ㅈ or ㅊ."],
    aspir: ["Aspiration", "ㄱ ㄷ ㅂ ㅈ next to ㅎ merge into ㅋ ㅌ ㅍ ㅊ."],
    tense: ["Tensing", "After a final ㄱ ㄷ ㅂ sound, ㄱ ㄷ ㅂ ㅅ ㅈ are said tight: ㄲ ㄸ ㅃ ㅆ ㅉ."],
    nasal: ["Nasalization", "Final ㄱ ㄷ ㅂ before ㄴ or ㅁ become ㅇ ㄴ ㅁ."],
    rton: ["ㄹ to ㄴ", "ㄹ after ㅁ ㅇ (or ㄱ ㅂ) is said ㄴ."],
    liquid: ["ㄹ spreads", "ㄴ next to ㄹ is said ㄹ."],
    yeo: ["져 said 저", "After ㅈ ㅉ ㅊ, the vowel ㅕ is said ㅓ."],
    ui: ["ㅢ said ㅣ", "After a consonant, ㅢ is said ㅣ."],
    seven: ["Seven final sounds", "At the end of a block, a final is said as one of seven sounds: ㄱ ㄴ ㄷ ㄹ ㅁ ㅂ ㅇ."],
    cluster: ["Double final", "Of two final letters, only one is said."]
  };

  // Sound changes inside one written word (an eojeol). Returns the spoken form, the form Revised
  // Romanization spells (all changes but tensing, which RR does not write), and the rules used.
  function pronounce(word) {
    const out = [];
    for (const ch of word) out.push(isSyl(ch) ? split(ch) : ch);
    const used = [];
    const note = (r, i) => { if (!used.some(u => u.r === r && u.i === i)) used.push({r, i}); };
    const rr = out.map(x => Array.isArray(x) ? x.slice() : x);   // RR copy: everything but tensing
    for (let i = 0; i < out.length; i++) {
      const a = out[i];
      if (!Array.isArray(a)) continue;
      const b = Array.isArray(out[i + 1]) ? out[i + 1] : null;
      const step = (arr, isRR) => {
        const x = arr[i], y = b ? arr[i + 1] : null; let F = x[2];
        if (!F) return;
        if (!y) { const s = SEVEN[F] || F; if (s !== F && !isRR) note(CLUSTER[F] ? "cluster" : "seven", i); x[2] = s; return; }
        let I = y[0];
        if (I === "ㅇ") {                                   // next block starts with a vowel
          if (F === "ㅎ") { x[2] = ""; if (!isRR) note("hdrop", i); return; }
          if (F === "ㄶ" || F === "ㅀ") { F = CLUSTER[F][0]; if (!isRR) note("hdrop", i); }
          if (F === "ㅇ") return;
          if ((F === "ㄷ" || F === "ㅌ" || F === "ㄾ") && y[1] === "ㅣ") {
            const mv = F === "ㄷ" ? "ㅈ" : "ㅊ"; x[2] = F === "ㄾ" ? "ㄹ" : ""; y[0] = mv; if (!isRR) note("palatal", i); return;
          }
          if (CLUSTER[F]) { x[2] = CLUSTER[F][0]; y[0] = CLUSTER[F][1] === "ㅅ" ? "ㅆ" : CLUSTER[F][1]; }
          else { x[2] = ""; y[0] = F; }
          if (!isRR) note("link", i); return;
        }
        if (I === "ㅎ" && (F === "ㄷ" || F === "ㅌ") && y[1] === "ㅣ") { x[2] = ""; y[0] = "ㅊ"; if (!isRR) note("palatal", i); return; }   // 갇히다 = 가치다
        if (I === "ㅎ" && !["ㄴ","ㅁ","ㅇ","ㄹ","ㄶ","ㅀ","ㅎ"].includes(F)) {   // ㄱ ㄷ ㅂ ㅈ + ㅎ
          const last = CLUSTER[F] ? CLUSTER[F][1] : F, s = SEVEN[last] || last;
          const keep = CLUSTER[F] ? CLUSTER[F][0] : "";
          if (ASPIR[s] || ASPIR[last]) { y[0] = ASPIR[last] || ASPIR[s]; x[2] = keep; if (!isRR) note("aspir", i); return; }
        }
        if (F === "ㅎ" || F === "ㄶ" || F === "ㅀ") {           // ㅎ + ㄱ ㄷ ㅈ ㅅ ㄴ
          const keep = F === "ㅎ" ? "" : CLUSTER[F][0];
          if (ASPIR[I]) { y[0] = ASPIR[I]; x[2] = keep; if (!isRR) note("aspir", i); return; }
          if (I === "ㅅ") { y[0] = "ㅆ"; x[2] = keep; if (!isRR) note("tense", i); return; }
          if (I === "ㄴ") { x[2] = keep || "ㄴ"; if (F === "ㅀ") { y[0] = "ㄹ"; if (!isRR) note("liquid", i); } else if (!isRR) note("nasal", i); return; }
        }
        let s = SEVEN[F] || F;
        if (F === "ㄺ" && I === "ㄱ") s = "ㄹ";
        if (s !== F && !isRR) note(CLUSTER[F] ? "cluster" : "seven", i);
        x[2] = s;
        if (I === "ㄹ" && (s === "ㄱ" || s === "ㄷ" || s === "ㅂ")) { y[0] = I = "ㄴ"; if (!isRR) note("rton", i); }
        if (NASAL[s] && (I === "ㄴ" || I === "ㅁ")) { x[2] = NASAL[s]; if (!isRR) note("nasal", i); return; }
        if (I === "ㄹ" && (s === "ㅁ" || s === "ㅇ")) { y[0] = "ㄴ"; if (!isRR) note("rton", i); return; }
        if (s === "ㄴ" && I === "ㄹ") { x[2] = "ㄹ"; if (!isRR) note("liquid", i); return; }
        if (s === "ㄹ" && I === "ㄴ") { y[0] = "ㄹ"; if (!isRR) note("liquid", i); return; }
        if (!isRR && (s === "ㄱ" || s === "ㄷ" || s === "ㅂ") && TENSE[I]) { y[0] = TENSE[I]; note("tense", i); }
      };
      step(out, false); step(rr, true);
    }
    out.forEach((x, i) => {   // vowel changes that RR does not write
      if (!Array.isArray(x)) return;
      if (x[1] === "ㅕ" && ["ㅈ","ㅉ","ㅊ"].includes(x[0])) { x[1] = "ㅓ"; note("yeo", i); }
      if (x[1] === "ㅢ" && x[0] !== "ㅇ") { x[1] = "ㅣ"; note("ui", i); }
    });
    const str = arr => arr.map(x => Array.isArray(x) ? join(x[0], x[1], x[2]) : x).join("");
    return {said: str(out), rrForm: str(rr), rules: used.map(u => u.r).filter((r, k, l) => l.indexOf(r) === k)};
  }
  // Revised Romanization of a spoken-form string
  function romanize(s) {
    let o = "", prevFinal = "";
    for (const ch of s) {
      if (!isSyl(ch)) { o += ch; prevFinal = ""; continue; }
      const [c, v, f] = split(ch);
      let ini = RR_CHO[c];
      if (c === "ㄹ" && prevFinal === "ㄹ") ini = "l";
      o += ini + RR_JUNG[v] + (RR_JONG[SEVEN[f] || f] || "");
      prevFinal = SEVEN[f] || f;
    }
    return o;
  }
  const rom = word => word.split(/(\s+)/).map(w => /\s/.test(w) ? w : romanize(pronounce(w).rrForm)).join("");
  function blocks(word) { return [...word].filter(isSyl).map(ch => { const [c, v, f] = split(ch); return {ch, cho: c, jung: v, jong: f, parts: [c, v].concat(f ? (CLUSTER[f] || [f]) : [])}; }); }
  const api = {CHO, JUNG, JONG, CLUSTER, LETTERS, RULES, isSyl, split, join, clusterOf, pronounce, romanize, rom, blocks};
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.HG = api;
})(typeof window !== "undefined" ? window : this);
