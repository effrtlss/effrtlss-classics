/* effrtlss ONE text size: one A+ / A- control on every page, one setting remembered on this device.
   Loaded by links.js and topbar.js (and directly by the few pages that load neither). */
(() => {
  if (window.__oneTz) return; window.__oneTz = true;
  const STEPS = [0.9, 1, 1.12, 1.25, 1.4, 1.6, 1.8, 2], KEY = "one-tz";
  const get = k => { try { return localStorage.getItem(k); } catch { return null; } };
  const put = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
  let v = get(KEY); if (v === null) v = get("ko-tz");           // carry over the Korean reader's earlier setting
  let i = STEPS.indexOf(+v); if (i < 0) i = 1;
  const root = document.documentElement;
  root.style.setProperty("--tz", STEPS[i]);

  const css = `
.tz-z,main.wrap>*:not(.tabs):not(nav),#sh-body{zoom:var(--tz,1)}
.tz-z .il.big,.tz-z .mega .big,.tz-z .wuwei .w,.tz-z .dd .big,.tz-z .fan,.tz-z .tz-fixed{zoom:calc(1 / var(--tz,1))}
.tz-z select,.tz-z input,.tz-z img,.tz-z video{max-width:100%}.tz-z .pager{flex-wrap:wrap}
html{overflow-x:clip}
.one-tz{position:fixed;z-index:2147483000;right:max(10px,env(safe-area-inset-right));bottom:calc(120px + env(safe-area-inset-bottom));display:flex;flex-direction:column;align-items:center;gap:2px;padding:4px;border:1px solid rgba(0,0,0,.12);border-radius:999px;background:rgba(250,248,244,.93);color:#1a1a1a;box-shadow:0 2px 10px rgba(0,0,0,.14);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);font-family:system-ui,-apple-system,"Segoe UI",sans-serif;zoom:1}
.one-tz button{display:inline-flex;align-items:center;justify-content:center;min-width:36px;height:34px;padding:0 6px;border:0;border-radius:999px;background:none;color:inherit;font-family:inherit;font-size:15px;font-weight:600;line-height:1;cursor:pointer;-webkit-tap-highlight-color:transparent}
.one-tz button.big{font-size:20px}.one-tz sup{font-size:.62em;margin-left:1px;position:relative;top:-.35em;vertical-align:baseline}
.one-tz button:disabled{opacity:.35;cursor:default}.one-tz button:focus-visible{outline:2px solid currentColor;outline-offset:1px}
.one-tz span{font-size:10.5px;font-weight:500;line-height:1.2;opacity:.7}
@media(prefers-color-scheme:dark){.one-tz{background:rgba(32,30,28,.92);color:#eee9e1;border-color:rgba(255,255,255,.14)}}
@media(min-width:900px){.one-tz{bottom:24px;right:24px}}
@media print{.one-tz{display:none}}`;
  const st = document.createElement("style"); st.id = "one-tz-css"; st.textContent = css; document.head.appendChild(st);

  function mark() {
    // readers (effrtlss / korean, effrtlss / mandarin) scale their reading area through the CSS above
    if (document.querySelector("main.wrap")) return;
    const main = document.querySelector("main");
    if (main) { main.classList.add("tz-z"); return; }
    [...document.body.children].forEach(el => {
      if (/^(SCRIPT|STYLE|HEADER|NAV|NOSCRIPT|TEMPLATE)$/.test(el.tagName) || el.classList.contains("eo-top") || el.classList.contains("one-tz")) return;
      const pos = getComputedStyle(el).position; if (pos === "fixed" || pos === "sticky") return;
      el.classList.add("tz-z");
    });
  }
  function pill() {
    document.querySelectorAll(".tzf").forEach(x => x.remove());   // an older page-level control, if any
    const d = document.createElement("div"); d.className = "one-tz"; d.setAttribute("role", "group"); d.setAttribute("aria-label", "Text size");
    d.innerHTML = `<button type="button" class="big" data-s="1" aria-label="Larger text">A<sup>+</sup></button><span aria-live="polite"></span><button type="button" data-s="-1" aria-label="Smaller text">A<sup>−</sup></button>`;
    document.body.appendChild(d);
    const show = () => { d.querySelector("span").textContent = Math.round(STEPS[i] * 100) + "%"; d.querySelector('[data-s="-1"]').disabled = i === 0; d.querySelector('[data-s="1"]').disabled = i === STEPS.length - 1; };
    d.addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; i = Math.min(STEPS.length - 1, Math.max(0, i + +b.dataset.s)); root.style.setProperty("--tz", STEPS[i]); put(KEY, STEPS[i]); show(); });
    show();
  }
  const go = () => { mark(); pill(); };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", go); else go();
  // keep every open tab in step
  addEventListener("storage", e => { if (e.key === KEY) { const j = STEPS.indexOf(+e.newValue); if (j >= 0) { i = j; root.style.setProperty("--tz", STEPS[i]); const s = document.querySelector(".one-tz span"); if (s) s.textContent = Math.round(STEPS[i] * 100) + "%"; } } });
})();
