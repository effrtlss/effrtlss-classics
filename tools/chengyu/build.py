#!/usr/bin/env python3
"""Build the chengyu lookup data for effrtlss.one/chengyu/.

python3 -I build.py MASTER.json OUT_DIR [REPO] [--books books.json] [--related related.json]

MASTER.json : the rolling chengyu master (one record per chengyu per source section).
OUT_DIR     : where chengyu.json is written (normally REPO/chengyu).
REPO        : the effrtlss-classics checkout, used to read the reading-room manifests so
              each source can link to a free chapter or passage when the sample has it.

--books    : output of extract_books.py (interlinear lines, natural translation and
             "Find a Chengyu by Meaning" themes taken from the finished epubs).
--related  : output of related.py (related words for the Phrases-style search).
A "tone" (or "sentiment") field in the master, when present, is shown on the page; none is made up here.

Seasonal rotation lists live in seasons.py beside this file.
Re-run whenever the master gains entries (e.g. Kongzi Vol II and III).
"""
import json, os, re, sys, unicodedata

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from seasons import SEASONS  # noqa: E402
from sayings import SAYINGS  # noqa: E402
from wordsearch import stem, words  # noqa: E402

# book -> reading-room id prefix, series title, author
SERIES = {
    "Dao De Jing": ("ddj", "Dao De Jing", "Laozi"),
    "Liezi": ("lz", "Riding on Clouds", "Liezi"),
    "Zhuangzi": ("zz", "Unpolished Jade", "Zhuangzi"),
    "Kongzi": ("kz", "Carved and Polished", "Kongzi"),
}
ROMAN = {1: "I", 2: "II", 3: "III", 4: "IV", 5: "V"}
ORDER = ["ddj-2", "lz-1", "lz-2", "zz-1", "zz-2", "zz-3", "kz-1", "kz-2", "kz-3"]


def book_id(book, vol):
    p = SERIES[book][0]
    return "ddj-2" if p == "ddj" else f"{p}-{vol}"


def book_label(bid):
    p, _, v = bid.partition("-")
    for book, (pre, title, author) in SERIES.items():
        if pre == p:
            if p == "ddj":
                return {"t": title, "v": "Second Edition", "a": author}
            return {"t": title, "v": "Volume " + ROMAN.get(int(v), v), "a": author}
    return {"t": bid, "v": "", "a": ""}


def plain(s):
    s = unicodedata.normalize("NFD", s.lower()).replace("ü", "u")
    return re.sub(r"[^a-z]", "", "".join(c for c in s if unicodedata.category(c) != "Mn"))


def manifests(repo):
    out = {}
    if not repo:
        return out
    base = os.path.join(repo, "reading-room", "books")
    for bid in os.listdir(base) if os.path.isdir(base) else []:
        f = os.path.join(base, bid, "manifest.json")
        if os.path.isfile(f):
            m = json.load(open(f, encoding="utf-8"))
            out[bid] = {"parts": {p["id"] for p in m.get("parts", [])}, "toc": m.get("toc", [])}
    return out


def sec_start(sec):
    return re.split(r"[–\-,; ]", sec.strip())[0]


def read_link(man, bid, chapter, section):
    """Return (kind, part) where kind is 'passage', 'chapter' or 'book' (or None if not on the shelf)."""
    m = man.get(bid)
    if not m:
        return None, None
    chid = f"ch{chapter:02d}"
    ch = next((e for e in m["toc"] if e["id"] == chid), None)
    if ch and ch.get("m") == "open":
        s0 = sec_start(section)
        for k in ch.get("k") or []:
            t = k.get("t", "")
            head = t.split(" ", 1)[0]
            rng = re.split(r"[–\-]", head)
            if k["id"] in m["parts"] and (head == s0 or rng[0] == s0 or in_range(s0, rng)):
                return "passage", k["id"]
        if not ch.get("k") and chid in m["parts"]:
            return "chapter", chid
    return "book", None


def in_range(s, rng):
    if len(rng) != 2:
        return False
    try:
        a, b, x = [tuple(int(p) for p in v.split(".")) for v in (rng[0], rng[1], s)]
    except ValueError:
        return False
    return a <= x <= b


def opt(name):
    if name in sys.argv:
        i = sys.argv.index(name)
        v = sys.argv[i + 1]
        del sys.argv[i:i + 2]
        return v
    return None


def main():
    books_f, rel_f = opt("--books"), opt("--related")
    if len(sys.argv) < 3:
        sys.exit(__doc__)
    master, out_dir = sys.argv[1], sys.argv[2]
    repo = sys.argv[3] if len(sys.argv) > 3 else None
    bk = json.load(open(books_f, encoding="utf-8")) if books_f else {"boxes": {}, "themes": {}, "order": []}
    boxes = {}
    for b, l in bk["boxes"].items():
        for x in l:
            boxes.setdefault((b, x["zh"]), x)
            boxes.setdefault(("*", x["zh"]), x)
    themes = {}
    for b, t in bk["themes"].items():
        for name, zs in t.items():
            for z in zs:
                themes.setdefault(z, [])
                if name not in themes[z]:
                    themes[z].append(name)
    rows = json.load(open(master, encoding="utf-8"))
    man = manifests(repo)
    by = {}
    for r in rows:
        zh = r["chengyu"].strip()
        bid = book_id(r["book"], r["volume"])
        kind, part = read_link(man, bid, int(r["chapter"]), str(r["section"]))
        src = {"b": bid, "bk": r["book"], "ch": int(r["chapter"]), "s": str(r["section"]),
               "st": r.get("section_title", ""), "o": r.get("origin", ""), "y": r.get("story", ""),
               "al": r.get("also_in", ""), "m": r.get("meaning", "")}
        if kind:
            src["rk"] = kind
            if part:
                src["rp"] = part
        ex = {"zh": r.get("example_zh", ""), "py": r.get("example_py", ""), "en": r.get("example_en", "")}
        if zh not in by:
            key = zh.replace("，", "").replace(",", "")
            box = boxes.get((bid, key)) or boxes.get(("*", key))
            if box:
                il = {"c": box["c"], "p": box["p"], "g": box["g"]}
                en = box["en"]
            else:  # not in a finished book yet: split the master's own lines
                cs = [c for c in zh if c not in "，,"]
                il = {"c": cs, "p": r["pinyin"].split(), "g": re.findall(r"\[[^\]]*\]|\S+", r.get("literal", ""))}
                m0 = r.get("meaning", "")
                en = m0.split(": ", 1)[0] if ": " in m0 else ""
            by[zh] = {"zh": zh, "py": r["pinyin"].strip(), "lit": r.get("literal", ""), "il": il, "en": en,
                      "m": r.get("meaning", ""), "th": [], "ex": [], "src": []}
        e = by[zh]
        tone = (r.get("tone") or r.get("sentiment") or "").strip()
        if tone and not e.get("tone"):
            e["tone"] = tone
        if ex["zh"] and all(x["zh"] != ex["zh"] for x in e["ex"]):
            e["ex"].append(ex)
        e["src"].append(src)
    # book order then section within each entry
    for e in by.values():
        e["src"].sort(key=lambda s: (ORDER.index(s["b"]) if s["b"] in ORDER else 99, s["ch"]))
        for s in e["src"]:
            if s["m"] == e["m"]:
                del s["m"]
        e["k"] = plain(e["py"])
    order = bk.get("order", [])
    for e in by.values():
        e["th"] = sorted(themes.get(e["zh"]) or themes.get(e["zh"].replace("，", ""), []), key=lambda t: order.index(t) if t in order else 99)
    tcount = [{"t": t, "n": sum(1 for e in by.values() if t in e["th"])} for t in order]
    missing = {t: [c for c in l if c not in by] for t, l in SEASONS.items()}
    missing = {t: l for t, l in missing.items() if l}
    seasons = {t: [c for c in l if c in by] for t, l in SEASONS.items()}
    books = []
    for bid in ORDER:
        n = sum(1 for e in by.values() if any(s["b"] == bid for s in e["src"]))
        if n:
            lab = book_label(bid)
            books.append({"id": bid, **lab, "n": n, "shelf": bid in man})
    rel = json.load(open(rel_f, encoding="utf-8")) if rel_f else {}
    vocab = set()
    for e in by.values():
        vocab |= {stem(w) for w in words(" ".join([e["en"], e["m"], " ".join(e["il"]["g"])] + [x["en"] for x in e["ex"]]))}
    say, dead = {}, {}
    for ph, ws in SAYINGS.items():
        keep = [t for t in dict.fromkeys(stem(w) for w in ws.split()) if t in vocab]
        if keep:
            say[ph] = keep
        dropped = [w for w in ws.split() if stem(w) not in vocab]
        if dropped:
            dead[ph] = dropped
    data = {"v": 2, "count": len(by), "books": books, "themes": tcount, "seasons": seasons, "rel": rel, "say": say,
            "entries": list(by.values())}
    os.makedirs(out_dir, exist_ok=True)
    with open(os.path.join(out_dir, "chengyu.json"), "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, separators=(",", ":"))
    if repo and os.path.abspath(out_dir) == os.path.abspath(os.path.join(repo, "chengyu")):
        import pages
        pages.write(repo, data)
    kinds = {}
    for e in by.values():
        for s in e["src"]:
            kinds[s.get("rk")] = kinds.get(s.get("rk"), 0) + 1
    print("from the books:", sum(1 for e in by.values() if e["th"]), "with themes;",
          sum(1 for e in by.values() if e.get("tone")), "with a tone field")
    print(f"{len(rows)} records -> {len(by)} chengyu; books {[(b['id'], b['n']) for b in books]}; links {kinds}")
    if dead:
        print("sayings words not in the chengyu text (ignored):", dead)
    if missing:
        print("seasons.py names chengyu not in the master:", missing)


if __name__ == "__main__":
    main()
