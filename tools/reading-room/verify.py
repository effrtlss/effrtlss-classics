import sys, os, re, json, random
from bs4 import BeautifulSoup
SRC, OUT = sys.argv[1], sys.argv[2]
sys.path.insert(0, os.path.dirname(__file__))
pub_text = ""
for dp, _, fs in os.walk(OUT):
    for f in fs:
        if f.endswith((".html", ".json", ".js", ".css")):
            pub_text += re.sub(r"\s+", " ", BeautifulSoup(open(os.path.join(dp, f), encoding="utf-8").read(), "html.parser").get_text(" ")) + "\n"
random.seed(1); leaks = checked = 0
for bid in os.listdir(os.path.join(OUT, "books")):
    mp = os.path.join(OUT, "books", bid, "manifest.json")
    if not os.path.exists(mp): continue
    man = json.load(open(mp))
    flat = []
    for e in man["toc"]:
        flat.append(e); flat += e.get("k", [])
    locked = [e["id"] for e in flat if e["m"] == "locked"]
    src = {"rem-2": "rem", "sb": "sb", "lz-1": "lz1", "lz-2": "lz2", "zz-1": "zz1", "zz-2": "zz2", "zz-3": "zz3", "kz-1": "kz1", "ddj-2": "ddj"}.get(bid)
    if not src: continue
    base = os.path.join(SRC, src, "OEBPS")
    pubsrc = " ".join(re.sub(r"\s+", " ", BeautifulSoup(open(os.path.join(base, q["id"] + ".xhtml"), encoding="utf-8").read(), "html.parser").get_text(" ")) for q in man["parts"])
    for s in locked:
        p = os.path.join(base, s + ".xhtml")
        if not os.path.exists(p): continue
        soup = BeautifulSoup(open(p, encoding="utf-8").read(), "html.parser")
        paras = [re.sub(r"\s+", " ", x.get_text(" ")).strip() for x in soup.find_all("p")]
        paras = [x for x in paras if len(x.split()) >= 14]
        for x in random.sample(paras, min(4, len(paras))):
            frag = " ".join(x.split()[3:13]); checked += 1
            if frag in pub_text and frag not in pubsrc:
                leaks += 1; print("LEAK?", bid, s, frag)
    # also taste parts: last paragraph of the source must not be published
print("checked", checked, "fragments from locked parts; matches:", leaks)
