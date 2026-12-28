"""parts.py DICTIONARY.txt OUT.json : the parts of every character in the chengyu, for the parts panel.

DICTIONARY.txt is dictionary.txt from Make Me a Hanzi (https://github.com/skishore/makemeahanzi),
derived from Unihan and CJKlib and released under the GNU LGPL v3 or later (keep chengyu/parts/LGPL beside it).
Nothing is added or guessed: each character keeps only what that file gives (pinyin, definition,
its first-level parts, which strokes belong to which part, its radical, and the etymology note).
Also writes, for each part, the chengyu on the site that have a character built with it."""
import json, os, sys
src, out = sys.argv[1], sys.argv[2]
here = os.path.dirname(os.path.abspath(__file__))
entries = json.load(open(os.path.join(here, '..', '..', 'chengyu', 'chengyu.json')))['entries']
D = {}
for line in open(src, encoding='utf-8'):
    d = json.loads(line); D[d['character']] = d
HAN = lambda c: '\u3400' <= c <= '\u9fff' or '\uf900' <= c <= '\ufaff'
ARITY = {c: 3 if c in '⿲⿳' else 2 for c in '⿰⿱⿲⿳⿴⿵⿶⿷⿸⿹⿺⿻'}
def parse(s, i=0):
    """one node of an ideographic description sequence: returns (node, next index); a node is a char or [op, kids]"""
    c = s[i]
    if c in ARITY:
        kids, j = [], i + 1
        for _ in range(ARITY[c]):
            k, j = parse(s, j); kids.append(k)
        return [c, kids], j
    return c, i + 1
def leaves(n): return [n] if isinstance(n, str) else [x for k in n[1] for x in leaves(k)]
def text(n): return n if isinstance(n, str) else n[0] + ''.join(text(k) for k in n[1])
chars = sorted({c for e in entries for c in e['zh'] if HAN(c)})
C, K, X = {}, {}, {}
for c in chars:
    d = D.get(c)
    if not d: continue
    r = {'p': ', '.join(d.get('pinyin') or []), 'd': d.get('definition') or '', 'r': d.get('radical') or ''}
    dec = d.get('decomposition') or '？'
    if not dec.startswith('？'):
        tree, _ = parse(dec)
        if isinstance(tree, list):
            r['o'] = tree[0]
            r['k'] = [text(k) for k in tree[1]]
            r['m'] = [m[0] if m else -1 for m in d.get('matches') or []]
            for k in tree[1]:
                for leaf in leaves(k):
                    if leaf == '？': continue
                    if leaf not in K:
                        ld = D.get(leaf) or {}
                        K[leaf] = {'p': ', '.join(ld.get('pinyin') or []), 'd': ld.get('definition') or ''}
    et = d.get('etymology')
    if et:
        r['e'] = {k2: et[k1] for k1, k2 in [('type', 't'), ('hint', 'h'), ('semantic', 's'), ('phonetic', 'f')] if et.get(k1)}
    C[c] = r
# which chengyu have a character built with each part (first-level parts and the pieces inside them)
for e in entries:
    seen = set()
    for c in e['zh']:
        r = C.get(c)
        if not r or 'k' not in r: continue
        for k in r['k']:
            for leaf in (leaves(parse(k)[0]) if k[0] in ARITY else [k]):
                if leaf != '？' and leaf not in seen:
                    seen.add(leaf); X.setdefault(leaf, []).append(e['zh'])
json.dump({'c': C, 'k': K, 'x': X}, open(out, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(f'{len(C)} characters, {len(K)} parts; no entry for: {"".join(c for c in chars if c not in D) or "none"}')
