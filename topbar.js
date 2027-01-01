/* effrtlss ONE top bar: the phone Menu button, and dropdowns that close on an outside click or Escape. */
(() => {
 const hdr = document.querySelector("header.eo-top"); if (!hdr) return;
 const mb = hdr.querySelector(".eo-mbtn"), menus = [...hdr.querySelectorAll("details.eo-menu")];
 const set = on => { hdr.classList.toggle("open", on); mb.setAttribute("aria-expanded", String(on)); mb.textContent = on ? "Close" : "Menu"; };
 if (mb) mb.addEventListener("click", () => set(!hdr.classList.contains("open")));
 hdr.querySelectorAll(".eo-nav a").forEach(a => a.addEventListener("click", () => { if (mb) set(false); }));
 document.addEventListener("click", e => menus.forEach(d => { if (!d.contains(e.target)) d.open = false; }));
 document.addEventListener("keydown", e => { if (e.key === "Escape") menus.forEach(d => { if (d.open) { d.open = false; d.querySelector("summary").focus(); } }); });
})();
