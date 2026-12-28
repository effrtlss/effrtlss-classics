"""One static page per chengyu: effrtlss.one/chengyu/<characters>/ .
Called by build.py when it is given the repo; also writes those pages into sitemap.xml
between the <!-- chengyu pages --> markers. Pages it made earlier for chengyu no longer in
the master are removed (only folders that carry its generator mark)."""
import html, json, os, re, shutil
from urllib.parse import quote

SITE = "https://effrtlss.one"
MARK = '<meta name="generator" content="effrtlss chengyu pages">'
TONE = {"praise": "praise (褒义)", "criticism": "criticism (贬义)", "neutral": "neutral (中性)",
        "praise/criticism": "praise or criticism (褒贬皆可)"}
HAN = re.compile(r"[\u3400-\u9fff\uf900-\ufaff]")
e_ = lambda s: html.escape(str(s or ""), quote=True)


def slug(zh):
    return "".join(c for c in zh if HAN.match(c))


def url(zh, full=True):
    return (SITE if full else "") + "/chengyu/" + quote(slug(zh)) + "/"


def header(nav):
    return nav


def il_block(e):
    L = e["il"]
    k, cols = 0, []
    for ch in e["zh"]:
        if not HAN.match(ch):
            cols.append(f'<span class="ic p" aria-hidden="true"><b>{e_(ch)}</b></span><span class="lb" aria-hidden="true"></span>')
            continue
        p = L["p"][k] if k < len(L["p"]) else ""
        g = L["g"][k] if k < len(L["g"]) else ""
        k += 1
        cols.append(f'<a class="ic" href="/chengyu/?q={quote(ch)}" data-part="{e_(ch)}" title="See how {e_(ch)} is built"><b>{e_(ch)}</b>'
                    f'<i>{e_(p.rstrip(",，"))}</i><em>{e_(g.rstrip(",，"))}</em></a>')
    return f'<div class="il big{" long" if k > 4 else ""}" lang="zh-Hans">{"".join(cols)}</div>'


def tools(e):
    """Listen, Write it and Save, the same buttons cyx.js draws on the lookup page."""
    z, s = e["zh"], slug(e["zh"])
    return ('<div class="tools"><span class="cyt">'
            f'<button type="button" class="lk say" data-say="{e_(s)}" aria-label="Listen to {e_(z)}"><svg viewBox="0 0 24 24" aria-hidden="true">'
            '<path d="M4 9v6h4l5 4V5L8 9H4zm12.5 3a4.5 4.5 0 0 0-2.5-4v8a4.5 4.5 0 0 0 2.5-4z"/></svg>Listen</button>'
            f'<button type="button" class="lk" data-write="{e_(z)}" data-py="{e_(e["py"])}">✎ Write it</button>'
            f'<button type="button" class="lk save" data-save="{e_(z)}" aria-pressed="false">☆ Save</button></span></div>')


def ref(s):
    return f'{s["bk"]} {s["s"]}'


def page(e, data, books, prev_e, next_e, nav, footer, related):
    z, py = e["zh"], e["py"]
    en = e.get("en") or e["m"]
    mean_differs = e["m"] and e["m"].rstrip(".:; ") != en.rstrip(".:; ")
    norm = lambda t: t.replace("’", "'").lower().rstrip(".:; ")
    if mean_differs and norm(e["m"]).startswith(norm(en)):
        desc = f'{z} ({py}): {e["m"]}'
    else:
        desc = f'{z} ({py}): {en}' + ("" if en.endswith(".") else ".") + (" " + e["m"] if mean_differs else "")
    desc = desc if len(desc) <= 300 else desc[:297].rsplit(" ", 1)[0] + "…"
    title = f"{z} · {py} · {en}"
    if len(title) > 90:
        title = f"{z} · {py}"
    srcs = []
    for s in e["src"]:
        b = books.get(s["b"], {})
        bt = f'{b.get("t", s["b"])}{", " + b["v"] if b.get("v") else ""}'
        if s.get("rk") == "passage":
            rl = (f'/reading-room/#/r/{s["b"]}/{s["rp"]}', "Read this passage free")
        elif s.get("rk") == "chapter":
            rl = (f'/reading-room/#/r/{s["b"]}/{s["rp"]}', f'Read chapter {s["ch"]} free')
        elif s.get("rk") == "book":
            rl = (f'/reading-room/#/b/{s["b"]}', "See the book")
        else:
            rl = None
        srcs.append(f'''<div class="src"><p class="h">{e_(ref(s))}{" · " + e_(s["st"]) if s.get("st") else ""}</p>
<p class="bk">In <i>{e_(bt)}</i>{" · " + e_(s["o"]) if s.get("o") else ""}</p>
{f'<p class="mx">{e_(s["m"])}</p>' if s.get("m") else ""}{f"<p>{e_(s['y'])}</p>" if s.get("y") else ""}{f'<p class="bk">Also in {e_(s["al"])}</p>' if s.get("al") else ""}
<p class="acts">{f'<a class="lk" href="{rl[0]}">{rl[1]}</a>' if rl else ""}<span class="buy" data-book="{e_(s["b"])}"></span></p></div>''')
    ex = "".join(f'<div class="ex"><p class="ezh" lang="zh-Hans">{e_(x["zh"])}</p><p class="epy">{e_(x["py"])}</p><p class="een">{e_(x["en"])}</p></div>' for x in e["ex"])
    cs = {c for c in z if HAN.match(c)}
    rel = "".join(
        f'<a href="{url(x["zh"], False)}"><span class="rz" lang="zh-Hans">{"".join(f"<b>{e_(c)}</b>" if c in cs else e_(c) for c in x["zh"])}</span>'
        f'<span class="rp">{e_(x["py"])}</span><span class="re">{e_(x.get("en") or x["m"])}</span></a>' for x in related)
    themes = "".join(f'<a href="/chengyu/?theme={quote(t)}">{e_(t)}</a>' for t in e["th"])
    ld = {"@context": "https://schema.org", "@type": "DefinedTerm", "name": z, "alternateName": py,
          "description": (en + (". " + e["m"] if mean_differs else "")).strip(), "inLanguage": "zh-Hans", "url": url(z),
          "inDefinedTermSet": {"@type": "DefinedTermSet", "name": "Explore Chengyu · effrtlss ONE", "url": SITE + "/chengyu/"}}
    def pn_card(x, cls, label, rel):
        if not x:
            return '<span></span>'
        return (f'<a class="pc {cls}" href="{url(x["zh"], False)}" rel="{rel}">'
                f'<span class="pl">{label}</span><span class="pz" lang="zh-Hans">{e_(x["zh"])}</span>'
                f'<span class="pp">{e_(x["py"])}</span><span class="pe">{e_(x.get("en") or x["m"])}</span></a>')
    nav_pn = pn_card(prev_e, "pv", "‹ Previous", "prev") + pn_card(next_e, "nx", "Next ›", "next") + \
             '<a class="lk all" href="/chengyu/">All chengyu</a>'
    return f'''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{e_(title)} · Explore Chengyu</title>
<meta name="description" content="{e_(desc)}">
{MARK}
<link rel="canonical" href="{url(z)}">
<meta name="robots" content="index, follow, max-image-preview:large">
<meta property="og:type" content="article">
<meta property="og:site_name" content="effrtlss ONE">
<meta property="og:title" content="{e_(z)} · {e_(py)}">
<meta property="og:description" content="{e_(desc)}">
<meta property="og:url" content="{url(z)}">
<meta property="og:image" content="https://effrtlss.one/og-image.jpg">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:site" content="@effrtlss1">
<link rel="icon" href="/favicon.ico" sizes="16x16 32x32 48x48">
<link rel="icon" type="image/svg+xml" href="/favicon.svg">
<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">
<meta name="theme-color" content="#f4efe6">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Oswald:wght@500;600;700&family=Literata:ital,opsz,wght@0,7..72,400;0,7..72,600;1,7..72,400&family=Noto+Serif+SC:wght@500;700&display=swap">
<link rel="stylesheet" href="{e_(data["sitecss"])}">
<link rel="stylesheet" href="/chengyu/cy.css?v={e_(data["cyv"])}">
<script src="/links.js"></script>
<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False).replace("</", "<\\/")}</script>
</head>
<body>
{nav}
<main>
 <article class="band one" lang="en" data-zh="{e_(e["zh"])}">
  <div class="wrap">
   <p class="crumb"><a href="/chengyu/">‹ Explore Chengyu</a> · <a href="/chengyu/#mine">My chengyu</a> · <a href="/chengyu/cards/">Flash cards</a></p>
   <h1 class="sr">{e_(z)} ({e_(py)})</h1>
   {il_block(e)}
   <p class="pp-tip">Tap a character to see the parts it is built from.</p>
   {tools(e)}
   <p class="en one-en">{e_(en)}</p>
   {f'<p class="mean">{e_(e["m"])}</p>' if mean_differs else ""}
   {f'<p class="tone"><b>Tone</b> {e_(TONE.get(e["tone"].lower(), e["tone"]))}</p>' if e.get("tone") else ""}
   {ex}
   <h2 class="d-h">{"Where it appears" if len(e["src"]) > 1 else "Where it comes from"}</h2>
   {"".join(srcs)}
   {f'<h2 class="d-h">Themes</h2><p class="tags">{themes}</p>' if themes else ""}
   {f'<h2 class="d-h">Shares a character</h2><div class="rel">{rel}</div>' if rel else ""}
   <nav class="pn" aria-label="Next and previous chengyu">{nav_pn}</nav>
  </div>
 </article>
</main>
{footer}
<script>
{{ // Buy buttons read /links.js, like the rest of the site
const L = window.LINKS || {{}}, A = window.AUTHOR_PAGE || "https://www.amazon.com/author/effrtlss";
document.querySelectorAll(".buy[data-book]").forEach(el => {{
  let id = el.dataset.book, x = L[id], note = "";
  if ((!x || x.status !== "live") && id === "ddj-2" && L["ddj-1"] && L["ddj-1"].status === "live") {{ x = L["ddj-1"]; note = " (1st edition)"; }}
  if (x && x.status === "live") {{ const a = document.createElement("a"); a.className = "lk"; a.href = x.url || A; a.target = "_blank"; a.rel = "noopener"; a.textContent = "Buy on Amazon" + note; el.replaceWith(a); }}
  else {{ el.className = "soon"; el.textContent = x && x.status === "review" ? "In review at Amazon" : "Coming soon to Amazon"; }}
}});
}}
</script>
<script src="/chengyu/cyx.js?v={e_(data["cyxv"])}"></script>
{data["menuscript"]}
</body>
</html>
'''


def write(repo, data):
    """data: the chengyu.json dict. Uses the repo's chengyu/index.html for the header, footer and scripts."""
    base = os.path.join(repo, "chengyu")
    idx = open(os.path.join(base, "index.html"), encoding="utf-8").read()
    nav = idx[idx.index("<header>"):idx.index("</header>") + 9]
    footer = idx[idx.index("<footer>"):idx.index("</footer>") + 9]
    footer = footer.replace("A new chengyu of the week every Monday.", 'A new <a href="/chengyu/">chengyu of the week</a> every Monday.')
    ms = idx.rfind("<script>\n{ // phones: one Menu button")
    menuscript = idx[ms:idx.index("</script>", ms) + 9]
    menus = idx.find('const menus = [...document.querySelectorAll("nav details.menu")];')
    if menus > 0:
        a = idx.rfind("<script>", 0, menus)
        menuscript = idx[a:idx.index("</script>", menus) + 9] + "\n" + menuscript
    sitecss = re.search(r'href="(/site\.css[^"]*)"', idx).group(1)
    cyv = re.search(r'cy\.css\?v=([\w-]+)', idx).group(1)
    cyxv = re.search(r'cyx\.js\?v=([\w-]+)', idx).group(1)
    d = {"sitecss": sitecss, "cyv": cyv, "cyxv": cyxv, "menuscript": menuscript}
    books = {b["id"]: b for b in data["books"]}
    order = sorted(data["entries"], key=lambda e: (re.sub(r"[^a-z]", "", plain(e["py"])), e["zh"]))
    keep = set()
    for i, e in enumerate(order):
        cs = {c for c in e["zh"] if HAN.match(c)}
        rel = sorted((x for x in data["entries"] if x is not e and cs & set(x["zh"])),
                     key=lambda x: (-len(cs & set(x["zh"])), plain(x["py"])))[:8]
        s = slug(e["zh"])
        keep.add(s)
        os.makedirs(os.path.join(base, s), exist_ok=True)
        with open(os.path.join(base, s, "index.html"), "w", encoding="utf-8") as f:
            f.write(page(e, d, books, order[i - 1] if i else None, order[i + 1] if i + 1 < len(order) else None, nav, footer, rel))
    removed = 0
    for name in os.listdir(base):
        p = os.path.join(base, name, "index.html")
        if name not in keep and os.path.isfile(p) and MARK in open(p, encoding="utf-8").read():
            shutil.rmtree(os.path.join(base, name))
            removed += 1
    # sitemap
    sm_path = os.path.join(repo, "sitemap.xml")
    sm = open(sm_path, encoding="utf-8").read()
    sm = re.sub(r"\s*<!-- chengyu pages -->.*?<!-- /chengyu pages -->", "", sm, flags=re.S)
    block = "\n  <!-- chengyu pages -->\n" + "".join(f"  <url><loc>{url(e['zh'])}</loc></url>\n" for e in order) + "  <!-- /chengyu pages -->"
    sm = sm.replace("\n</urlset>", block + "\n</urlset>")
    open(sm_path, "w", encoding="utf-8").write(sm)
    print(f"pages: {len(order)} written, {removed} old ones removed; sitemap updated")


def plain(s):
    import unicodedata
    s = unicodedata.normalize("NFD", s.lower()).replace("ü", "u")
    return "".join(c for c in s if unicodedata.category(c) != "Mn")
