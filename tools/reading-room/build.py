#!/usr/bin/env python3
"""Build the effrtlss classics reading room samples.

Reads unpacked epubs (one folder per book) and writes ONLY the sample parts
(front matter, chosen chapters, a taste of the back matter) as HTML fragments,
plus a manifest per book. Locked chapters are never written anywhere: only
their titles go into the contents list.

usage: python3 -I build.py SRC_DIR OUT_DIR
"""
import sys, os, re, json, shutil, html
from bs4 import BeautifulSoup, NavigableString, Comment
from xml.etree import ElementTree as ET
from PIL import Image

SRC, OUT = sys.argv[1], sys.argv[2]

def r(a, b):  # passage range helper: ("ch01", 1, 6) -> ch01-01..ch01-06
    return [f"{a}-{i:02d}" for i in range(1, b + 1)]

BOOKS = {
 "rem-2": dict(src="rem", coll="mm", seq=1,
    title="Reminiscences of a Stock Operator", vol="Second Edition", by="Edwin Lefèvre",
    open=["ch01", "ch05"],
    taste={"whoswho": 320, "glossary": 330, "timeline": 160},
    pick="Chapter V: “It never was my thinking that made the big money for me. It always was my sitting.”"),
 "sb": dict(src="sb", coll="mh", seq=1,
    title="Muh-he-ka-ne-ok", vol="A History of the Stockbridge Nation · Second Edition", by="John Nelson Davidson",
    open=["ch1"], locked=["d-intro", "d-postscript", "d-contents"],
    taste={"whoswho": 200, "timeline": 150, "glossary": 180}),
 "ddj-2": dict(src="ddj", coll="ev", seq=1, title="Dao De Jing", vol="Second Edition", by="Laozi", cn=True,
    open=["ch01", "ch03", "ch08", "ch11", "ch63"],
    taste={"cyindex": 260, "sources": 220}),
 "lz-1": dict(src="lz1", coll="ev", seq=2, title="Riding on Clouds", vol="Volume I", by="Liezi",
    open=["ch01"] + r("ch01", 3) + ["ch01-13", "ch02", "ch02-03", "ch02-20"],
    taste={"cyindex": 260, "sources": 220}),
 "lz-2": dict(src="lz2", coll="ev", seq=3, title="Riding on Clouds", vol="Volume II", by="Liezi",
    open=["ch05", "ch05-01", "ch05-02", "ch05-06", "ch05-16", "ch05-17"],
    taste={"cyindex": 260, "sources": 220}),
 "zz-1": dict(src="zz1", coll="ev", seq=4, title="Unpolished Jade", vol="Volume I · The Inner Chapters", by="Zhuangzi",
    open=["ch01"] + r("ch01", 6) + ["ch03", "ch03-01", "ch03-02"],
    taste={"cyindex": 260, "sources": 220}),
 "zz-2": dict(src="zz2", coll="ev", seq=5, title="Unpolished Jade", vol="Volume II · The Outer Chapters", by="Zhuangzi",
    open=["ch08"] + r("ch08", 8) + ["ch17", "ch17-01", "ch17-02", "ch17-15", "ch17-17"],
    taste={"cyindex": 260, "sources": 220}),
 "zz-3": dict(src="zz3", coll="ev", seq=6, title="Unpolished Jade", vol="Volume III · The Miscellaneous Chapters", by="Zhuangzi",
    open=["ch23"] + r("ch23", 15) + ["ch26", "ch26-02", "ch26-12"],
    taste={"cyindex": 260, "sources": 220}),
 "kz-1": dict(src="kz1", coll="ev", seq=7, title="Carved and Polished", vol="Volume I · Lunyu, Books 1–10", by="Kongzi",
    open=["ch01"] + r("ch01", 9) + ["ch09", "ch09-15", "ch09-22"],
    taste={"cyindex": 260, "sources": 220}),
}
SKIP = {"cover", "nav", "toc"}
BACK_OPEN = {"about", "alsoin"}
NS = {"o": "http://www.idpf.org/2007/opf", "dc": "http://purl.org/dc/elements/1.1/"}

def words(s):
    return len(re.sub(r"<[^>]+>", " ", s).split())

def spine(root):
    opf = [os.path.join(dp, f) for dp, _, fs in os.walk(root) for f in fs if f.endswith(".opf")][0]
    base = os.path.dirname(opf)
    t = ET.parse(opf)
    man = {i.get("id"): (i.get("href"), i.get("properties") or "") for i in t.findall(".//o:manifest/o:item", NS)}
    cover = next((h for h, p in man.values() if "cover-image" in p), None)
    items = [man[i.get("idref")][0] for i in t.findall(".//o:spine/o:itemref", NS)]
    return base, items, cover

def stem(h):
    return os.path.splitext(os.path.basename(h.split("#")[0]))[0]

def is_chapter(s):
    return re.fullmatch(r"ch\d+(-\d+)?", s) is not None

def title_of(soup, s):
    t = soup.title.get_text(" ", strip=True) if soup.title else ""
    return re.sub(r"\s+", " ", t) or s

# ---------------------------------------------------------------- CSS scoping
def split_rules(css):
    out, i, n = [], 0, len(css)
    while i < n:
        j = css.find("{", i)
        if j < 0: break
        sel = css[i:j].strip()
        depth, k = 1, j + 1
        while k < n and depth:
            if css[k] == "{": depth += 1
            elif css[k] == "}": depth -= 1
            k += 1
        out.append((sel, css[j + 1:k - 1]))
        i = k
    return out

def scope_sel(sel, sc):
    res = []
    for s in sel.split(","):
        s = s.strip()
        if not s: continue
        m = re.match(r"^(html\s*)?body((?:[.#:\[][^\s>+~]*)?)(.*)$", s)
        if m:
            res.append(f"{sc}{m.group(2)}{m.group(3)}")
        elif s.startswith("html"):
            res.append(sc + s[4:])
        else:
            res.append(f"{sc} {s}")
    return ", ".join(res)

def scope_css(css, sc):
    css = re.sub(r"/\*.*?\*/", "", css, flags=re.S)
    css = re.sub(r"@charset[^;]*;|@import[^;]*;", "", css)
    out = []
    for sel, body in split_rules(css):
        if sel.startswith("@font-face"):
            continue  # fonts are declared once in rr.css
        if sel.startswith("@page"):
            continue
        if sel.startswith("@media"):
            q = sel[6:].strip()
            if "amzn" in q and not q.startswith("not"):
                continue
            inner = scope_css(body, sc)
            if q.startswith("not") and "amzn" in q:
                out.append(inner)
            else:
                out.append(f"{sel}{{{inner}}}")
            continue
        if sel.startswith("@"):
            continue
        body = re.sub(r"(\d)vh\b", r"\1cqh", body)
        out.append(f"{scope_sel(sel, sc)}{{{body.strip()}}}")
    return "\n".join(out)

# ---------------------------------------------------------------- images
def save_img(src, dst, maxside=1600, q=82):
    im = Image.open(src)
    if im.mode not in ("RGB", "L"):
        bg = Image.new("RGB", im.size, (255, 255, 255))
        bg.paste(im, mask=im.split()[-1] if im.mode in ("RGBA", "LA") else None)
        im = bg
    im.thumbnail((maxside, maxside), Image.LANCZOS)
    im.save(dst, "JPEG", quality=q, optimize=True, progressive=True)
    return im.size

# ---------------------------------------------------------------- truncation
def truncate(container, budget):
    """Keep top-level blocks of container until `budget` words; drop the rest."""
    kids = [c for c in container.children if not (isinstance(c, NavigableString) and not c.strip())]
    # descend through single wrappers
    while len([k for k in kids if getattr(k, "name", None)]) == 1 and words(str(kids[0])) > budget:
        container = [k for k in kids if getattr(k, "name", None)][0]
        kids = [c for c in container.children if not (isinstance(c, NavigableString) and not c.strip())]
    total, cut = 0, False
    for k in kids:
        if cut:
            k.extract(); continue
        total += words(str(k))
        if total >= budget and getattr(k, "name", None) not in ("h1", "h2", "h3", "p") or total >= budget * 1.6:
            cut = True
        elif total >= budget and getattr(k, "name", None) == "p" and "lede" not in (k.get("class") or []):
            cut = True
    return cut

# ---------------------------------------------------------------- main
def build(bid, cfg):
    out = os.path.join(OUT, "books", bid)
    os.makedirs(os.path.join(out, "p"), exist_ok=True)
    os.makedirs(os.path.join(out, "img"), exist_ok=True)
    man = dict(id=bid, coll=cfg["coll"], seq=cfg["seq"], title=cfg["title"], vol=cfg["vol"], by=cfg["by"],
               cover=f"books/{bid}/cover.jpg", thumb=f"books/{bid}/thumb.jpg", parts=[], toc=[], pct=0, cn=False)
    if cfg.get("pick"): man["pick"] = cfg["pick"]
    if not cfg["src"]:
        save_img(os.path.join(REPO_COVERS, "ddj.jpg"), os.path.join(out, "cover.jpg"), 900)
        save_img(os.path.join(REPO_COVERS, "ddj.jpg"), os.path.join(out, "thumb.jpg"), 420)
        man["soon"] = True
        json.dump(man, open(os.path.join(out, "manifest.json"), "w"), ensure_ascii=False, separators=(",", ":"))
        return man, None
    base, items, cover = spine(os.path.join(SRC, cfg["src"]))
    stems = [stem(h) for h in items]
    first_ch = next(i for i, s in enumerate(stems) if is_chapter(s))
    last_ch = max(i for i, s in enumerate(stems) if is_chapter(s))
    opens, locked, taste = set(cfg.get("open", [])), set(cfg.get("locked", [])), cfg.get("taste", {})
    mode = {}
    for i, s in enumerate(stems):
        if s in SKIP: mode[s] = "skip"
        elif s in taste: mode[s] = "taste"
        elif s in locked: mode[s] = "locked"
        elif is_chapter(s): mode[s] = "open" if s in opens else "locked"
        elif i < first_ch: mode[s] = "open"
        elif i > last_ch: mode[s] = "open" if s in BACK_OPEN else "locked"
        else: mode[s] = "locked"
    published = {s for s, m in mode.items() if m in ("open", "taste")}
    cn = any(re.fullmatch(r"ch\d+-\d+", s) for s in stems)
    man["cn"] = cfg.get("cn", cn)
    # cover
    cov = cover and os.path.join(base, cover)
    if not cov or not os.path.exists(cov):
        cov = os.path.join(REPO_COVERS, {"zz-1": "zz1", "zz-2": "zz2", "zz-3": "zz3", "kz-1": "kz1", "lz-1": "lz1", "lz-2": "lz2"}.get(bid, "x") + ".jpg")
    save_img(cov, os.path.join(out, "cover.jpg"), 1000)
    save_img(cov, os.path.join(out, "thumb.jpg"), 420)
    # css
    css = open(os.path.join(base, "style.css"), encoding="utf-8").read()
    open(os.path.join(out, "book.css"), "w").write(scope_css(css, f".bk-{bid}"))
    total_words = pub_words = 0
    chapters = {}
    img_done = {}
    for h, s in zip(items, stems):
        raw = open(os.path.join(base, h), encoding="utf-8").read()
        w = words(re.sub(r"(?s)<head.*?</head>", "", raw))
        total_words += w
        soup = BeautifulSoup(raw, "html.parser")
        t = title_of(soup, s)
        ent = dict(id=s, t=t, m=mode[s])
        if mode[s] == "skip":
            continue
        # contents entries (titles only for locked parts)
        mm = re.fullmatch(r"(ch\d+)-(\d+)", s)
        if mm and mm.group(1) in chapters:
            chapters[mm.group(1)].setdefault("k", []).append(ent)
        else:
            if re.fullmatch(r"ch\d+", s): chapters[s] = ent
            if s.startswith("intro-") and man["toc"] and man["toc"][-1]["id"] == "intro":
                man["toc"][-1].setdefault("k", []).append(ent)
            elif re.fullmatch(r"map-.*", s) and man["toc"] and man["toc"][-1]["id"] in ("maps",):
                man["toc"][-1].setdefault("k", []).append(ent)
            else:
                man["toc"].append(ent)
        if mode[s] not in ("open", "taste"):
            continue
        # ---- publish this part
        body = soup.body
        for tag in body.find_all(["script", "style", "link", "meta", "iframe", "object", "embed", "form"]):
            tag.decompose()
        for c in body.find_all(string=lambda x: isinstance(x, Comment)):
            c.extract()
        cut = False
        if mode[s] == "taste":
            cut = truncate(body, taste[s])
        for tag in body.find_all(True):
            for a in list(tag.attrs):
                if ":" in a or a.lower().startswith("on") or a in ("role",) and False:
                    if a == "xml:lang": continue
                    del tag.attrs[a]
            if "xml:lang" in tag.attrs: del tag.attrs["xml:lang"]
        for img in body.find_all("img"):
            src = img.get("src", "")
            p = os.path.normpath(os.path.join(base, os.path.dirname(h), src))
            if not os.path.exists(p):
                img.decompose(); continue
            name = re.sub(r"[^a-z0-9_.-]", "-", os.path.splitext(os.path.basename(p))[0].lower()) + ".jpg"
            if name not in img_done:
                img_done[name] = save_img(p, os.path.join(out, "img", name))
            img["src"] = f"books/{bid}/img/{name}"
            img["width"], img["height"] = img_done[name]
            img["loading"] = "eager"
        for a in body.find_all("a"):
            href = a.get("href", "")
            if re.match(r"^https?://", href):
                a["target"] = "_blank"; a["rel"] = "noopener"
                continue
            if href.startswith("#"):
                a["data-go"] = f"{s}{href}"; a["href"] = "#"; continue
            if not href or href.lower().startswith(("javascript:", "data:", "mailto:")):
                a.unwrap() if not href.startswith("mailto:") else None; continue
            ts = stem(href); frag = href.split("#", 1)[1] if "#" in href else ""
            if ts in published:
                a["data-go"] = f"{ts}#{frag}" if frag else ts; a["href"] = "#"
            else:
                par = a.parent
                cls = a.get("class") or []
                if any(c in cls for c in ("wback", "mn-back")):
                    a.decompose(); continue
                if par is not None and par.name == "p" and par.get_text(strip=True) == a.get_text(strip=True):
                    par.decompose(); continue
                a.name = "span"; a.attrs = {"class": ["rr-off"] + [c for c in cls]}
        bcls = " ".join(soup.body.get("class") or [])
        inner = body.decode_contents()
        if cut:
            inner += f'<div class="rr-more" data-more="{html.escape(t)}"></div>'
        frag_html = f'<div class="bk-{bid} rr-body {bcls}">{inner}</div>'
        frag_html = re.sub(r"\n\s*\n+", "\n", frag_html)
        open(os.path.join(out, "p", f"{s}.html"), "w", encoding="utf-8").write(frag_html)
        pub_words += words(inner)
        man["parts"].append(dict(id=s, t=t, cut=cut))
    man["pct"] = round(100 * pub_words / total_words, 1)
    man["words"] = [pub_words, total_words]
    json.dump(man, open(os.path.join(out, "manifest.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    return man, published

def fix_links(bid):
    """Unwrap data-go links whose target anchor was cut away from a taste part."""
    d = os.path.join(OUT, "books", bid, "p")
    ids = {}
    for f in os.listdir(d):
        txt = open(os.path.join(d, f), encoding="utf-8").read()
        ids[f[:-5]] = set(re.findall(r'\bid="([^"]+)"', txt))
    for f in os.listdir(d):
        path = os.path.join(d, f)
        soup = BeautifulSoup(open(path, encoding="utf-8").read(), "html.parser")
        changed = False
        for a in soup.find_all("a", attrs={"data-go": True}):
            ts, _, fr = a["data-go"].partition("#")
            if ts not in ids or (fr and fr not in ids[ts]):
                cls = a.get("class") or []
                if any(c in cls for c in ("wback", "mn-back")):
                    a.decompose()
                else:
                    a.name = "span"; a.attrs = {"class": ["rr-off"] + cls}
                changed = True
        if changed:
            open(path, "w", encoding="utf-8").write(str(soup))

if __name__ == "__main__":
    REPO_COVERS = sys.argv[3]
    os.makedirs(OUT, exist_ok=True)
    shelf = []
    for bid, cfg in BOOKS.items():
        man, pub = build(bid, cfg)
        if pub is not None:
            # taste-part links: keep only those whose anchors survive
            pass
        print(f"{bid:6} {man['pct']:5}%  parts={len(man['parts'])}  words={man.get('words')}")
        shelf.append({k: man[k] for k in ("id", "coll", "seq", "title", "vol", "by", "thumb", "pct") if k in man} | ({"soon": True} if man.get("soon") else {}))
    for bid, cfg in BOOKS.items():
        if cfg["src"]:
            fix_links(bid)
    json.dump(shelf, open(os.path.join(OUT, "books", "shelf.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
