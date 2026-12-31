/* effrtlss / korean · strokes.js
   Stroke order for the 40 Hangul letters, drawn for effrtlss (no outside data): each stroke is a line of points in a
   100 x 100 box, in writing order and direction (top to bottom, left to right; ㅇ counter-clockwise from the top).
   Also: a small writer that animates the strokes and checks a traced stroke. */
(function (root) {
  "use strict";
  const circle = (cx, cy, r) => { const p = []; for (let a = -90; a >= -450; a -= 15) p.push([+(cx + r * Math.cos(a * Math.PI / 180)).toFixed(1), +(cy + r * Math.sin(a * Math.PI / 180)).toFixed(1)]); return p; };
  const fit = (strokes, x0, x1) => strokes.map(s => s.map(([x, y]) => [+(x0 + (x / 100) * (x1 - x0)).toFixed(1), y]));
  const B = {
    "ㄱ": [[[22, 26], [74, 26], [74, 48], [68, 70], [54, 86]]],
    "ㄴ": [[[28, 20], [28, 76], [80, 76]]],
    "ㄷ": [[[24, 24], [76, 24]], [[26, 24], [26, 76], [80, 76]]],
    "ㄹ": [[[24, 20], [74, 20], [74, 48]], [[26, 48], [74, 48]], [[26, 48], [26, 80], [80, 80]]],
    "ㅁ": [[[26, 24], [26, 78]], [[26, 24], [74, 24], [74, 78]], [[26, 78], [74, 78]]],
    "ㅂ": [[[28, 18], [28, 80]], [[72, 18], [72, 80]], [[28, 48], [72, 48]], [[28, 80], [72, 80]]],
    "ㅅ": [[[52, 18], [44, 46], [22, 82]], [[49, 46], [80, 82]]],
    "ㅇ": [circle(50, 52, 28)],
    "ㅈ": [[[22, 24], [72, 24], [48, 52], [20, 84]], [[48, 52], [80, 84]]],
    "ㅊ": [[[50, 8], [50, 20]], [[22, 30], [72, 30], [48, 56], [20, 86]], [[48, 56], [80, 86]]],
    "ㅋ": [[[22, 24], [74, 24], [74, 48], [68, 70], [54, 86]], [[24, 54], [72, 54]]],
    "ㅌ": [[[26, 22], [76, 22]], [[26, 48], [74, 48]], [[26, 22], [26, 78], [80, 78]]],
    "ㅍ": [[[20, 24], [80, 24]], [[38, 24], [38, 76]], [[62, 24], [62, 76]], [[18, 78], [82, 78]]],
    "ㅎ": [[[42, 10], [58, 15]], [[22, 28], [78, 28]], circle(50, 62, 20)],
    "ㅏ": [[[42, 12], [42, 88]], [[42, 48], [66, 48]]],
    "ㅑ": [[[42, 12], [42, 88]], [[42, 38], [66, 38]], [[42, 60], [66, 60]]],
    "ㅓ": [[[32, 48], [56, 48]], [[58, 12], [58, 88]]],
    "ㅕ": [[[32, 38], [56, 38]], [[32, 60], [56, 60]], [[58, 12], [58, 88]]],
    "ㅗ": [[[50, 40], [50, 62]], [[14, 64], [86, 64]]],
    "ㅛ": [[[38, 40], [38, 62]], [[62, 40], [62, 62]], [[14, 64], [86, 64]]],
    "ㅜ": [[[14, 40], [86, 40]], [[50, 40], [50, 66]]],
    "ㅠ": [[[14, 40], [86, 40]], [[38, 40], [38, 66]], [[62, 40], [62, 66]]],
    "ㅡ": [[[12, 50], [88, 50]]],
    "ㅣ": [[[50, 12], [50, 88]]],
    "ㅐ": [[[36, 12], [36, 88]], [[36, 48], [54, 48]], [[66, 12], [66, 88]]],
    "ㅒ": [[[36, 12], [36, 88]], [[36, 38], [54, 38]], [[36, 60], [54, 60]], [[66, 12], [66, 88]]],
    "ㅔ": [[[22, 48], [44, 48]], [[46, 12], [46, 88]], [[66, 12], [66, 88]]],
    "ㅖ": [[[22, 38], [44, 38]], [[22, 60], [44, 60]], [[46, 12], [46, 88]], [[66, 12], [66, 88]]],
    "ㅘ": [[[30, 44], [30, 62]], [[8, 64], [52, 64]], [[66, 12], [66, 88]], [[66, 48], [86, 48]]],
    "ㅙ": [[[26, 44], [26, 62]], [[6, 64], [46, 64]], [[58, 12], [58, 88]], [[58, 48], [72, 48]], [[82, 12], [82, 88]]],
    "ㅚ": [[[32, 44], [32, 62]], [[8, 64], [56, 64]], [[70, 12], [70, 88]]],
    "ㅝ": [[[6, 40], [54, 40]], [[30, 40], [30, 66]], [[58, 52], [72, 52]], [[74, 12], [74, 88]]],
    "ㅞ": [[[4, 40], [46, 40]], [[25, 40], [25, 66]], [[50, 52], [62, 52]], [[64, 12], [64, 88]], [[84, 12], [84, 88]]],
    "ㅟ": [[[8, 40], [56, 40]], [[32, 40], [32, 66]], [[70, 12], [70, 88]]],
    "ㅢ": [[[8, 50], [58, 50]], [[72, 12], [72, 88]]]
  };
  B["ㄲ"] = fit(B["ㄱ"], 4, 50).concat(fit(B["ㄱ"], 48, 96));
  B["ㄸ"] = fit(B["ㄷ"], 4, 52).concat(fit(B["ㄷ"], 48, 96));
  B["ㅃ"] = fit(B["ㅂ"], 2, 52).concat(fit(B["ㅂ"], 48, 98));
  B["ㅆ"] = fit(B["ㅅ"], 4, 54).concat(fit(B["ㅅ"], 46, 96));
  B["ㅉ"] = fit(B["ㅈ"], 4, 54).concat(fit(B["ㅈ"], 46, 96));
  const ORDER = "ㄱㄴㄷㄹㅁㅂㅅㅇㅈㅊㅋㅌㅍㅎㄲㄸㅃㅆㅉㅏㅑㅓㅕㅗㅛㅜㅠㅡㅣㅐㅒㅔㅖㅘㅙㅚㅝㅞㅟㅢ";
  const d = pts => "M" + pts.map(p => p.join(" ")).join("L");
  const len = pts => pts.slice(1).reduce((a, p, i) => a + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0);
  function resample(pts, n) {
    if (pts.length < 2) return Array(n).fill(pts[0] || [0, 0]);
    const L = len(pts), step = L / (n - 1), out = [pts[0]]; let acc = 0, i = 1, prev = pts[0];
    while (out.length < n - 1 && i < pts.length) {
      const seg = Math.hypot(pts[i][0] - prev[0], pts[i][1] - prev[1]);
      if (acc + seg >= step && seg > 0) { const t = (step - acc) / seg, q = [prev[0] + t * (pts[i][0] - prev[0]), prev[1] + t * (pts[i][1] - prev[1])]; out.push(q); prev = q; acc = 0; }
      else { acc += seg; prev = pts[i]; i++; }
    }
    while (out.length < n) out.push(pts[pts.length - 1]);
    return out;
  }
  const mean = (a, b) => a.reduce((s, p, i) => s + Math.hypot(p[0] - b[i][0], p[1] - b[i][1]), 0) / a.length;
  // how a traced stroke compares with the model stroke: "ok", "reversed" or "off"
  function judge(user, model, tol) {
    tol = tol || 15;
    if (user.length < 2) return "off";
    const u = resample(user, 24), m = resample(model, 24), fwd = mean(u, m), rev = mean(u, m.slice().reverse());
    const closed = Math.hypot(model[0][0] - model[model.length - 1][0], model[0][1] - model[model.length - 1][1]) < 6;
    if (closed) { const c = m.reduce((a, p) => [a[0] + p[0] / m.length, a[1] + p[1] / m.length], [0, 0]); const r = len(model) / (2 * Math.PI);
      const off = u.reduce((s, p) => s + Math.abs(Math.hypot(p[0] - c[0], p[1] - c[1]) - r), 0) / u.length; return off < tol * 0.8 && len(user) > len(model) * 0.6 ? "ok" : "off"; }
    if (fwd < tol) return "ok";
    if (rev < tol) return "reversed";
    return "off";
  }
  const api = {B, ORDER, d, len, judge, resample};
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.KSTROKES = api;
})(typeof window !== "undefined" ? window : this);
