#!/usr/bin/env python3
"""Pull each chengyu box's interlinear lines and natural translation, and the
"Find a Chengyu by Meaning" themes, out of the finished effrtlss classics epubs.

python3 -I extract_books.py OUT.json BOOKID=UNPACKED_EPUB_DIR [BOOKID=DIR ...]
  e.g. zz-1=/home/claude/cysrc/zz1

Writes {"boxes": {bookid: [{zh, c:[...], p:[...], g:[...], en, sec}]}, "themes": {bookid: {theme: [zh,...]}}, "order": [theme,...]}
Only these lines are taken; no chapter text. build.py joins them to the chengyu master.
"""
import html, json, os, re, sys

def txt(s):
    return html.unescape(re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", s))).strip()

def boxes(d):
    out = []
    for fn in sorted(os.listdir(d)):
        if not fn.endswith(".xhtml"):
            continue
        s = open(os.path.join(d, fn), encoding="utf-8").read()
        for m in re.finditer(r'<div class="cy" id="cy(\d+)(?:-(\d+))?[-\w]*">(.*?)(?=<div class="cy" id=|<p class="secnav|</body>)', s, re.S):
            b = m.group(3)
            rows = {k: [txt(x) for x in re.findall(r'<td class="%s"[^>]*>(.*?)</td>' % k, b, re.S)] for k in "cpg"}
            en = re.search(r'<p class="cyen">(.*?)</p>', b, re.S)
            if not rows["c"]:
                continue
            out.append({"zh": "".join(rows["c"]), "c": rows["c"], "p": rows["p"], "g": rows["g"],
                        "en": txt(en.group(1)) if en else "", "sec": m.group(1) + ("." + m.group(2) if m.group(2) else "")})
    return out

def themes(d):
    f = os.path.join(d, "cythemes.xhtml")
    if not os.path.exists(f):
        return {}, []
    s = open(f, encoding="utf-8").read()
    res, order = {}, []
    parts = re.split(r'<h2 class="cxth"[^>]*>(.*?)</h2>', s, flags=re.S)
    for i in range(1, len(parts), 2):
        t = txt(parts[i]); order.append(t)
        res[t] = [txt(z) for z in re.findall(r'<span class="cxz"[^>]*>(.*?)</span>', parts[i + 1], re.S)]
    return res, order

out = {"boxes": {}, "themes": {}, "order": []}
for a in sys.argv[2:]:
    bid, d = a.split("=", 1)
    d = os.path.join(d, "OEBPS") if os.path.isdir(os.path.join(d, "OEBPS")) else d
    out["boxes"][bid] = boxes(d)
    th, order = themes(d)
    out["themes"][bid] = th
    for t in order:
        if t not in out["order"]:
            out["order"].append(t)
    print(bid, len(out["boxes"][bid]), "boxes,", len(th), "themes")
json.dump(out, open(sys.argv[1], "w", encoding="utf-8"), ensure_ascii=False, indent=0)
print("themes overall:", len(out["order"]), out["order"])
