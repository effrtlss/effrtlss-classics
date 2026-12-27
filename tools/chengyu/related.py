#!/usr/bin/env python3
"""Build the related-words list for the "Related words" results, the way Explore Mohican's Phrases page does.
python3 related.py chengyu.json related.json
Offline step; needs nltk (WordNet) and wordfreq. None of them is in the page.
For each of the 20,000 most common English words it collects WordNet synonyms, similar words and related forms
(first two senses of each part of speech), keeps only words that occur in the chengyu text, and keeps up to 4 (2 if the word itself is already in the text).
Cuts: add 'word<TAB>target' lines (stems, '*' = all) to related_cuts.txt."""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from wordsearch import stem, words, STOP
from nltk.corpus import wordnet as wn
from wordfreq import top_n_list, zipf_frequency

data = json.load(open(sys.argv[1], encoding="utf-8"))
vocab = {}
for e in data["entries"]:
    txt = " ".join([e.get("en", ""), e["m"], " ".join(e.get("il", {}).get("g", []))] + [x["en"] for x in e["ex"]])
    for w in words(txt):
        vocab.setdefault(stem(w), w)
cuts = set()
cf = os.path.join(os.path.dirname(os.path.abspath(__file__)), "related_cuts.txt")
if os.path.exists(cf):
    cuts = {(stem(a), b if b == "*" else stem(b)) for a, b in
            (l.rstrip("\n").split("\t", 1) for l in open(cf, encoding="utf-8") if "\t" in l)}
rel = {}
for w in top_n_list("en", 20000):
    if not w.isalpha() or w in STOP or len(w) < 3:
        continue
    s = stem(w)
    scored = {}
    seen = {}
    for syn in wn.synsets(w):
        seen[syn.pos()] = seen.get(syn.pos(), 0) + 1
        if seen[syn.pos()] > 2:
            continue
        pairs = [(l, "syn") for l in syn.lemmas()]
        for l in syn.lemmas():
            pairs += [(x, "form") for x in l.derivationally_related_forms() + l.pertainyms()]
        for sim in syn.similar_tos() + syn.also_sees():
            pairs += [(x, "sim") for x in sim.lemmas()]
        for l, kind in pairs:
            n = l.name().lower()
            if "_" in n or not n.isalpha():
                continue
            t = stem(n)
            if t == s or t not in vocab:
                continue
            # earlier senses and closer kinds rank first
            sc = {"syn": 3, "form": 2.5, "sim": 1.5}[kind] - seen[syn.pos()] * 0.5
            scored[t] = max(scored.get(t, 0), sc)
    for t in list(scored):
        if (s, t) in cuts or (s, "*") in cuts or zipf_frequency(vocab[t], "en") >= 5.2:
            del scored[t]
    if scored:
        lim = 2 if s in vocab else 4
        best = sorted(scored, key=lambda t: -scored[t])[:lim]
        old = rel.get(s, [])
        rel[s] = (old + [t for t in best if t not in old])[:lim]
json.dump(rel, open(sys.argv[2], "w", encoding="utf-8"), separators=(",", ":"))
print(len(vocab), "words in the chengyu text;", len(rel), "words with related words")
