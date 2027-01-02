/* effrtlss webtoons: tap a picture to see it full size.
   Tap opens it full screen on a dark background. Pinch or double-tap to zoom,
   drag to look around when zoomed, swipe left/right for the next/previous
   picture, swipe down or tap × to close. Keyboard: ← → Esc.
   Nothing on the page changes until a picture is tapped. */
(function () {
  "use strict";
  var main = document.querySelector("main");
  if (!main) return;

  function pics() {
    var seen = {};
    return Array.prototype.filter.call(main.querySelectorAll("img"), function (im) {
      if (im.closest("a, button, .ewu-cast, .eo-top") || (im.naturalWidth || im.width || 0) < 200) return false;
      var k = im.currentSrc || im.src; if (seen[k]) return false; seen[k] = 1; return true; /* close-up insets repeat a picture: show it once */
    });
  }

  /* find the picture behind a tap, also when an effect layer (canvas, sound word) sits on top of it */
  function picFrom(t) {
    if (!t || !main.contains(t)) return null;
    if (t.tagName === "IMG") return t;
    if (t.closest("a, button, summary, input, .g-bubble, .fb-bubble, .narr-strip, .ns-text")) return null;
    var el = t;
    for (var i = 0; i < 4 && el && el !== main; i++) {
      var ims = el.querySelectorAll ? el.querySelectorAll("img") : [];
      if (ims.length === 1) return ims[0];
      if (ims.length > 1) return null;
      el = el.parentElement;
    }
    return null;
  }

  var css = "" +
    "main img{cursor:zoom-in}" +
    ".ewu-lb{position:fixed;inset:0;z-index:2147483000;background:rgba(12,11,10,.96);display:flex;align-items:center;justify-content:center;touch-action:none;opacity:0;transition:opacity .18s ease;overscroll-behavior:contain}" +
    ".ewu-lb.on{opacity:1}" +
    ".ewu-lb img{max-width:100vw;max-height:100vh;max-height:100dvh;object-fit:contain;user-select:none;-webkit-user-select:none;-webkit-user-drag:none;transform-origin:0 0;will-change:transform;cursor:grab}" +
    ".ewu-lb button{position:absolute;border:0;background:rgba(255,255,255,.14);color:#fff;font:600 22px/1 system-ui,-apple-system,sans-serif;border-radius:999px;width:44px;height:44px;display:flex;align-items:center;justify-content:center;cursor:pointer;-webkit-tap-highlight-color:transparent}" +
    ".ewu-lb button:focus-visible{outline:2px solid #fff;outline-offset:2px}" +
    ".ewu-lb .x{top:max(12px,env(safe-area-inset-top));right:12px}" +
    ".ewu-lb .pv{left:10px;top:50%;margin-top:-22px}.ewu-lb .nx{right:10px;top:50%;margin-top:-22px}" +
    ".ewu-lb .ct{position:absolute;left:0;right:0;bottom:max(14px,env(safe-area-inset-bottom));text-align:center;color:rgba(255,255,255,.75);font:500 13px/1.2 system-ui,-apple-system,sans-serif;pointer-events:none}" +
    "@media (hover:none){.ewu-lb .pv,.ewu-lb .nx{display:none}}" +
    "@media (prefers-reduced-motion:reduce){.ewu-lb{transition:none}}";
  var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  var box, img, counter, list = [], idx = 0, lastFocus = null, oldOverflow = "";
  var s = 1, tx = 0, ty = 0; /* zoom and pan */

  function build() {
    box = document.createElement("div");
    box.className = "ewu-lb";
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-modal", "true");
    box.setAttribute("aria-label", "Picture, full size");
    box.innerHTML = '<img alt=""><button class="x" type="button" aria-label="Close">×</button>' +
      '<button class="pv" type="button" aria-label="Previous picture">‹</button>' +
      '<button class="nx" type="button" aria-label="Next picture">›</button><div class="ct" aria-live="polite"></div>';
    img = box.querySelector("img"); counter = box.querySelector(".ct");
    box.querySelector(".x").addEventListener("click", close);
    box.querySelector(".pv").addEventListener("click", function () { go(-1); });
    box.querySelector(".nx").addEventListener("click", function () { go(1); });
    box.addEventListener("click", function (e) { if (e.target === box && s === 1) close(); });
    img.addEventListener("dblclick", function (e) { toggleZoom(e.clientX, e.clientY); });
    box.addEventListener("wheel", function (e) { e.preventDefault(); zoomAt(e.clientX, e.clientY, s * (e.deltaY < 0 ? 1.15 : 1 / 1.15)); }, { passive: false });
    touch();
    document.body.appendChild(box);
  }

  function base() { var r = img.getBoundingClientRect(); return { w: r.width / s, h: r.height / s, l: r.left - tx, t: r.top - ty }; }
  function apply() { img.style.transform = "translate(" + tx + "px," + ty + "px) scale(" + s + ")"; img.style.cursor = s > 1 ? "grab" : "zoom-in"; }
  function clampPan() {
    var b = base(), vw = window.innerWidth, vh = window.innerHeight, w = b.w * s, h = b.h * s;
    var minX = w > vw ? vw - w - b.l : (vw - w) / 2 - b.l, maxX = w > vw ? -b.l : minX;
    var minY = h > vh ? vh - h - b.t : (vh - h) / 2 - b.t, maxY = h > vh ? -b.t : minY;
    tx = Math.min(maxX, Math.max(minX, tx)); ty = Math.min(maxY, Math.max(minY, ty));
  }
  function zoomAt(cx, cy, ns) {
    ns = Math.min(5, Math.max(1, ns));
    var b = base(), px = (cx - b.l - tx) / s, py = (cy - b.t - ty) / s;
    s = ns; tx = cx - b.l - px * s; ty = cy - b.t - py * s;
    if (s === 1) { tx = 0; ty = 0; } else clampPan();
    apply();
  }
  function toggleZoom(cx, cy) { zoomAt(cx, cy, s > 1 ? 1 : 2.5); }
  function reset() { s = 1; tx = 0; ty = 0; img.style.transition = ""; apply(); }

  function show(i) {
    idx = (i + list.length) % list.length;
    var src = list[idx];
    img.src = src.currentSrc || src.src;
    img.alt = src.alt || "";
    counter.textContent = list.length > 1 ? (idx + 1) + " / " + list.length : "";
    reset();
  }
  function go(d) { if (list.length > 1) show(idx + d); }

  function open(pic) {
    if (!box) build();
    list = pics(); var k = pic.currentSrc || pic.src, i = -1;
    for (var j = 0; j < list.length; j++) if ((list[j].currentSrc || list[j].src) === k) { i = j; break; }
    if (i < 0) { list = [pic]; i = 0; }
    lastFocus = document.activeElement;
    oldOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    box.style.display = "flex"; show(i);
    requestAnimationFrame(function () { box.classList.add("on"); });
    box.querySelector(".x").focus({ preventScroll: true });
    document.addEventListener("keydown", keys);
  }
  function close() {
    if (!box) return;
    box.classList.remove("on"); box.style.display = "none";
    document.documentElement.style.overflow = oldOverflow;
    document.removeEventListener("keydown", keys);
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }
  function keys(e) {
    if (e.key === "Escape") close();
    else if (e.key === "ArrowRight") go(1);
    else if (e.key === "ArrowLeft") go(-1);
    else if (e.key === "Tab") { /* keep focus inside */
      var b = Array.prototype.filter.call(box.querySelectorAll("button"), function (x) { return x.offsetParent !== null; });
      var i = b.indexOf(document.activeElement); e.preventDefault();
      b[(i + (e.shiftKey ? -1 : 1) + b.length) % b.length].focus();
    }
  }

  function touch() {
    var sx, sy, lx, ly, t0, pinch = null, moved = false, lastTap = 0, single = false;
    function dist(a, b) { return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); }
    box.addEventListener("touchstart", function (e) {
      if (e.target.closest("button")) return;
      if (e.touches.length === 2) {
        var a = e.touches[0], b = e.touches[1];
        pinch = { d: dist(a, b), s: s, cx: (a.clientX + b.clientX) / 2, cy: (a.clientY + b.clientY) / 2 };
        single = false;
      } else if (e.touches.length === 1) {
        sx = lx = e.touches[0].clientX; sy = ly = e.touches[0].clientY; t0 = Date.now(); moved = false; single = true;
        img.style.transition = "";
      }
    }, { passive: true });
    box.addEventListener("touchmove", function (e) {
      e.preventDefault();
      if (pinch && e.touches.length === 2) {
        var a = e.touches[0], b = e.touches[1];
        zoomAt(pinch.cx, pinch.cy, pinch.s * dist(a, b) / pinch.d);
        return;
      }
      if (!single || e.touches.length !== 1) return;
      var x = e.touches[0].clientX, y = e.touches[0].clientY;
      if (Math.abs(x - sx) > 8 || Math.abs(y - sy) > 8) moved = true;
      if (s > 1) { tx += x - lx; ty += y - ly; clampPan(); apply(); }
      else {
        var dx = x - sx, dy = y - sy;
        if (Math.abs(dy) > Math.abs(dx) && dy > 0) { img.style.transform = "translateY(" + dy + "px)"; box.style.background = "rgba(12,11,10," + Math.max(.35, .96 - dy / 600) + ")"; }
        else img.style.transform = "translateX(" + dx + "px)";
      }
      lx = x; ly = y;
    }, { passive: false });
    box.addEventListener("touchend", function (e) {
      if (pinch) { if (e.touches.length < 2) pinch = null; if (s < 1.05) reset(); single = false; return; }
      if (!single) return; single = false;
      box.style.background = "";
      if (s > 1) return;
      var dx = lx - sx, dy = ly - sy, fast = Date.now() - t0 < 600;
      if (moved && dy > 90 && Math.abs(dy) > Math.abs(dx)) { close(); return; }
      if (moved && Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) && (fast || Math.abs(dx) > 120)) { go(dx < 0 ? 1 : -1); return; }
      img.style.transition = "transform .18s ease"; apply();
      if (!moved) { /* double tap zooms */
        var now = Date.now();
        if (now - lastTap < 300 && e.target === img) { toggleZoom(lx, ly); lastTap = 0; } else lastTap = now;
      }
    });
  }

  main.addEventListener("click", function (e) {
    var p = picFrom(e.target);
    if (!p) return;
    e.preventDefault();
    open(p);
  });
})();
