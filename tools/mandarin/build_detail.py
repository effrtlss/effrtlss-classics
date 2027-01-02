#!/usr/bin/env python3
"""Per-word dictionary detail for the reader, loaded only when an entry opens.

  data/freq.json          written and spoken frequency for every dictionary word and character:
                          {"w": {word: [writtenRank, writtenPerMillion, spokenRank, spokenPerMillion]}, "c": {char: [...]}}
                          (0 = not in that list). Written: Chinese Wikipedia counts (Wattsy2020/hanzi-frequency, CC0).
                          Spoken: OpenSubtitles 2018 film and TV subtitles (hermitdave/FrequencyWords, CC BY-SA 4.0).
  data/detail/NN.json     64 shards, keyed by sum of code points % 64 (reader.js does the same):
                          {headword: {"r": [[pinyin, traditional, [meanings]], ...], "x": [[zh, pinyin, en], ...]}}
                          Readings and meanings: every CC-CEDICT entry for the headword (CC BY-SA). Examples: our own
                          sentences (tools/examples.tsv), pinyin by pypinyin.

usage: build_detail.py OUT --cedict cedict.txt --written-chars hanzi-frequency.tsv --written-words word-frequency.tsv
                           --spoken zh_cn_full.txt [--examples tools/examples.tsv]
"""
import argparse, json, os, re, sys, unicodedata
ap = argparse.ArgumentParser()
ap.add_argument('out'); ap.add_argument('--cedict', required=True)
ap.add_argument('--written-chars', required=True); ap.add_argument('--written-words', required=True)
ap.add_argument('--spoken', required=True); ap.add_argument('--examples')
ap.add_argument('--writing', help='wordlists/hsk30-2025-writing/raw.txt: must-write characters by level; writes data/writing.json')
ap.add_argument('--write-examples', help='tools/write-examples.tsv: extra sentences for must-write characters')
ap.add_argument('--chengyu', help='Explore Chengyu chengyu.json: its 728 chengyu become dictionary entries (dict.json rows get their page slug)')
ap.add_argument('--overall', help='Shiberu zh-frequency-2026.tsv (CC BY-SA 4.0): the overall rank')
A = ap.parse_args()
HAN = re.compile(r'^[\u3400-\u9fff\uf900-\ufaff]+$')

dj = json.load(open(os.path.join(A.out, 'data', 'dict.json'), encoding='utf-8'))
heads = [e[0] for e in dj['w']]
parts = json.load(open(os.path.join(A.out, 'parts.json'), encoding='utf-8'))
chars = set(c for h in heads for c in h) | set(parts['c']) | set(k for k in parts['k'] if len(k) == 1)
words = set(heads)

# ---- pinyin: numbers to tone marks
TONES = {'a': 'āáǎàa', 'e': 'ēéěèe', 'i': 'īíǐìi', 'o': 'ōóǒòo', 'u': 'ūúǔùu', 'ü': 'ǖǘǚǜü'}
def mark1(s):
    m = re.match(r'^([a-zA-Zü:]+)([1-5])$', s)
    if not m: return s.replace('u:', 'ü')
    b, t = m.group(1).replace('u:', 'ü').replace('v', 'ü'), int(m.group(2)) - 1
    low = b.lower()
    if 'a' in low: i = low.index('a')
    elif 'e' in low: i = low.index('e')
    elif 'ou' in low: i = low.index('o')
    else:
        i = max((j for j, ch in enumerate(low) if ch in 'iouü'), default=-1)
        if i < 0: return b
    ch = low[i]; r = TONES[ch][t]
    if b[i].isupper(): r = r.upper()
    return b[:i] + r + b[i + 1:]
def marks(py): return ' '.join(mark1(s) for s in py.split())
def tidy(d):
    d = re.sub(r'([^\s|\[\]]+)\|([^\s|\[\]]+)\[([^\]]+)\]', lambda m: f"{m.group(2)} {marks(m.group(3)).replace(' ', '')}", d)   # 這|这[zhe4]
    d = re.sub(r'([\u3400-\u9fff]+)\[([^\]]+)\]', lambda m: f"{m.group(1)} {marks(m.group(2)).replace(' ', '')}", d)
    d = re.sub(r'\[([a-zA-Z: 0-9]+)\]', lambda m: marks(m.group(1)), d)
    d = re.sub(r'^CL:', 'measure word: ', d)
    return d.replace(',', ', ').replace(',  ', ', ')

# ---- CC-CEDICT: every entry for every headword
R = {}; CEALL = set(); CEPY = {}; CEX = {}
for line in open(A.cedict, encoding='utf-8'):
    if line.startswith('#'): continue
    m = re.match(r'^(\S+) (\S+) \[([^\]]*)\] /(.*)/\s*$', line)
    if not m: continue
    trad, simp, py, defs = m.groups()
    CEALL.add(simp); CEPY.setdefault(simp, marks(py))
    ds = [tidy(d) for d in defs.split('/') if d]
    if simp not in words: CEX.setdefault(simp, []).append([marks(py), trad if trad != simp else '', ds])   # the rest of CC-CEDICT
    if simp not in words and simp not in chars: continue
    R.setdefault(simp, []).append([marks(py), trad if trad != simp else '', ds])
WEAK = re.compile(r'^(surname|(old |archaic |)variant of|see |used in |Japanese variant|abbr\. for)', re.I)
pmap = {e[0]: e[2] for e in dj['w']}
def plain(s): return unicodedata.normalize('NFD', s.lower()).encode('ascii', 'ignore').decode().replace(' ', '')
for h, rs in R.items():
    want = pmap.get(h, '')
    # the HSK reading first; then readings with real meanings; proper-noun readings (capitals) and weak ones last
    rs.sort(key=lambda r: (r[0].replace(' ', '') != want.replace(' ', ''), r[0][:1].isupper(), all(WEAK.match(d) for d in r[2])))
    for r in rs: r[2].sort(key=lambda d: bool(WEAK.match(d)))
    # join entries that share a reading (CEDICT splits some by traditional form)
    out = []
    for r in rs:
        o = next((x for x in out if x[0] == r[0]), None)
        if o: o[2] += [d for d in r[2] if d not in o[2]]; o[1] = o[1] or r[1]
        else: out.append(r)
    R[h] = out

# ---- frequency
def load(path, sep):
    d = {}
    for i, line in enumerate(open(path, encoding='utf-8')):
        p = line.rstrip('\n').split(sep)
        if len(p) < 2 or not p[1].replace('.', '').isdigit(): continue
        if HAN.match(p[0]): d[p[0]] = d.get(p[0], 0) + float(p[1])
    return d
ww = load(A.written_words, '\t'); wc = load(A.written_chars, '\t'); sw = load(A.spoken, ' ')
sc = {}
for w, n in sw.items():
    for c in w: sc[c] = sc.get(c, 0) + n
def ranked(d):
    tot = sum(d.values()); order = sorted(d, key=lambda k: -d[k])
    return {k: (i + 1, round(d[k] / tot * 1e6, 2)) for i, k in enumerate(order)}
WW, WC, SW, SC = ranked(ww), ranked(wc), ranked(sw), ranked(sc)
OV = {}
if A.overall:
    for line in open(A.overall, encoding='utf-8'):
        f = line.rstrip('\n').split('\t')
        if f[0] != 'rank' and len(f) >= 3: OV[f[1]] = (int(f[0]), round(float(f[2]), 2))
def row(k, a, b):
    x, y = a.get(k, (0, 0)), b.get(k, (0, 0)); o = OV.get(k)
    return [x[0], x[1], y[0], y[1]] + ([o[0], o[1]] if o else [])
freq = {'source': 'Written: Chinese Wikipedia (Wattsy2020/hanzi-frequency, counts CC0). Spoken: OpenSubtitles 2018 film and TV subtitles (hermitdave/FrequencyWords, CC BY-SA 4.0).',
        'fields': ['written rank', 'written per million', 'spoken rank', 'spoken per million', 'overall rank (Shiberu, words)', 'overall per million'], 'overall': 'Shiberu Chinese (Mandarin) Word Frequency List 2026 by Shiberu (https://shiberu.app/chinese-frequency-list), CC BY-SA 4.0',
        'w': {w: row(w, WW, SW) for w in words if len(w) > 1 and (w in WW or w in SW or w in OV)},
        'c': {c: row(c, WC, SC) for c in chars if c in WC or c in SC or c in OV},
        'n': {'wordsWritten': len(WW), 'wordsSpoken': len(SW), 'charsWritten': len(WC), 'charsSpoken': len(SC)}}
json.dump(freq, open(os.path.join(A.out, 'data', 'freq.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))

# ---- example sentences (ours), with pinyin
X = {}
if A.examples:
    from pypinyin import pinyin, Style, load_phrases_dict
    PUN = {'，': ',', '。': '.', '？': '?', '！': '!', '“': '"', '”': '"', '：': ':', '、': ',', '；': ';'}
    def segment(zh):   # fewest words, using the dictionary's own headwords
        best = [(0, [])] + [None] * len(zh)
        for i in range(len(zh)):
            if best[i] is None: continue
            for j in range(i + 1, min(len(zh), i + 6) + 1):
                t = zh[i:j]
                if j > i + 1 and t not in words and t not in NAMEPY and not (t in CEPY and CEPY[t][:1].isupper()): continue
                c = (best[i][0] + 1, best[i][1] + [t])
                if best[j] is None or c[0] < best[j][0]: best[j] = c
        return best[len(zh)][1]
    def tone(sy): return next((k + 1 for ch in sy for k in range(4) if ch in 'āēīōūǖ' [0:0] + {0: 'āēīōūǖ', 1: 'áéíóúǘ', 2: 'ǎěǐǒǔǚ', 3: 'àèìòùǜ'}[k]), 5)
    NAMEPY = {'王': 'Wáng', '小月': 'Xiǎo Yuè', '小白': 'Xiǎo Bái'}
    ER = {'女儿', '儿子', '儿女', '婴儿', '幼儿', '孤儿', '儿童', '男儿', '健儿'}
    CHARSYL = {}
    def say(zh):
        toks = segment(zh)
        ctx = [x[0] for x in pinyin(zh, style=Style.TONE, errors=lambda x: list(x))]   # readings in context
        syl, k = [], 0
        for t in toks:
            n = len(t) if HAN.match(t[0]) else len(pinyin(t, errors=lambda x: list(x)))
            sy = ctx[k:k + n]; k += n
            if t in NAMEPY: sy = NAMEPY[t].split()
            elif len(t) > 1 and (t in R or t in CEPY):   # a dictionary word: its own reading, neutral tones included
                ce = (R[t][0][0] if t in R else CEPY[t]).split()
                ce = ce if CEPY.get(t, '')[:1].isupper() and not t.endswith(('月', '日', '天')) and not t.startswith('星期') else [x.lower() for x in ce]
                if len(ce) == len(t): sy = ce
            if t == '得': sy = ['de']
            syl.append(sy)
        flat = [(ti, si) for ti in range(len(toks)) for si in range(len(syl[ti]))]
        for n, (ti, si) in enumerate(flat):   # 不 and 一 change tone before a fourth tone (and 一 before others)
            ch = toks[ti][si] if si < len(toks[ti]) else ''
            nxt = next((syl[a][b] for a, b in flat[n + 1:] if HAN.match(toks[a][b])), None)
            prev = toks[ti - 1] if si == 0 and ti else toks[ti][:si]
            if ch == '不' and nxt and tone(nxt) == 4: syl[ti][si] = 'bú'
            nt = toks[ti + 1] if ti + 1 < len(toks) else ''
            if ch == '一' and nxt and not prev.endswith('第') and not (prev.endswith('月') and nt in ('日', '号')) and toks[ti] not in ('一月', '第一'):
                syl[ti][si] = 'yí' if tone(nxt) == 4 else 'yì'
        pos, k2 = {}, 0   # each character's own syllable, by its place in the sentence (for Write from memory)
        for t, sy in zip(toks, syl):
            if HAN.match(t[0]):
                for si in range(len(t)):
                    if si < len(sy): pos[k2 + si] = sy[si]
            k2 += len(t)
        CHARSYL[zh] = pos
        out, q, prev_t = [], 0, None
        for t, sy in zip(toks, syl):
            if not HAN.match(t[0]):
                p_ = PUN.get(t, t)
                if p_ == '"':
                    q ^= 1
                    if q: out.append(' "') if out else out.append('"')
                    else: out.append('"')
                else: out.append(p_)
                continue
            if t == '儿' and out and HAN.match(prev_t or ''): out[-1] += 'r'; continue
            if t.endswith('儿') and len(t) > 1 and t not in ER and sy and sy[-1] in ('ér', 'er'): sy = sy[:-2] + [sy[-2] + 'r']
            w = ''.join(("'" if i and x[:1] in 'aoeāáǎàōóǒòēéěè' else '') + x for i, x in enumerate(sy))
            if t in NAMEPY: w = NAMEPY[t]
            out.append(('' if not out or out[-1].endswith('"') and q else ' ') + w); prev_t = t
        return ''.join(out).strip()
    for line in open(A.examples, encoding='utf-8'):
        if not line.strip() or line.startswith('#'): continue
        w, zh, en = line.rstrip('\n').split('\t')[:3]
        if w not in zh: sys.exit(f'example for {w} does not contain it: {zh}')
        X.setdefault(w, []).append([zh, say(zh), en])

# ---- Write from memory: for each must-write character, one of our sentences with it, and its syllable there
if A.writing and A.examples:
    LV = []
    for line in open(A.writing, encoding='utf-8'):
        if line.strip() and not line.startswith('#'): l, cs = line.split(); LV.append((l, cs))
    pool = [(w, x[0], x[1], x[2]) for w, xs in X.items() for x in xs]
    if A.write_examples:
        for line in open(A.write_examples, encoding='utf-8'):
            if not line.strip() or line.startswith('#'): continue
            f = line.rstrip('\n').split('\t'); w, zh, en = f[:3]
            py = say(zh)
            if len(f) > 3 and f[3]:   # a reading the tools get wrong (长 cháng)
                was = CHARSYL[zh].get(zh.find(w), ''); CHARSYL[zh][zh.find(w)] = f[3]
                if was: py = py.replace(was, f[3], 1)
            pool.insert(0, (w, zh, py, en))
    W, nos = {}, []
    for l, cs in LV:
        for c in cs:
            best = None
            for w, zh, py, en in pool:
                if c not in zh: continue
                i = w.find(c); at = zh.find(w) + i if i >= 0 and w in zh else zh.find(c)
                sy = CHARSYL.get(zh, {}).get(at)
                if not sy or (c == '儿' and sy in ('r', 'er')): continue
                sy = sy.lower()
                key = (0 if any(m in sy for m in 'āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ') else 1, 0 if i >= 0 else 1, 0 if len(w) == 1 else 1, len(zh))   # a full tone first
                if best is None or key < best[0]: best = (key, [zh, py, en, at, sy])
            if best: W[c] = best[1]; continue
            # no sentence of ours yet: a word on the list at or below this level that has it, the most common first
            cap = 7 if l == '7-9' else int(l.split('-')[-1])
            cands = []
            for zh, _, py, lv, en, *_ in dj["w"]:
                if c not in zh or not (1 <= lv <= cap) or len(py.split()) != len(zh) or not en: continue
                cands.append(((len(zh) == 1, not any(m in py.split()[zh.index(c)] for m in 'āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ'), OV[zh][0] if zh in OV else 10 ** 9, lv, len(zh)), zh, py, en))
            if not cands: nos.append(c); continue
            _, zh, py, en = min(cands)
            at = zh.index(c); sy = py.split()[at].lower()
            W[c] = [zh, ''.join(("'" if i and x[:1] in 'aoeāáǎàōóǒòēéěè' else '') + x for i, x in enumerate(py.lower().split())), en[0], at, sy, 'w']
    json.dump({'source': 'The handwriting list (书写字) of the HSK 3.0 exam syllabus, November 2025. Sentences written for effrtlss.',
               'levels': {l: cs for l, cs in LV}, 'x': W}, open(os.path.join(A.out, 'data', 'writing.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print(f'writing: {sum(1 for v in W.values() if len(v) == 5)} sentences, {sum(1 for v in W.values() if len(v) == 6)} word prompts; none for {"".join(nos) or "none"}; of {sum(len(cs) for _, cs in LV)} must-write characters; 1-2 without one: {"".join(c for c in LV[0][1] if c not in W) or "none"}')

# ---- our chengyu (Explore Chengyu) as dictionary entries, and the rest of CC-CEDICT for the full dictionary
CY = {}
if A.chengyu:
    for e in json.load(open(A.chengyu, encoding='utf-8'))['entries']:
        CY[e['zh']] = e
    rows = dj['w']; have = {r[0]: r for r in rows}
    for zh, e in CY.items():
        if zh in have: r = have[zh]; r[:] = r[:5] + [zh]   # an HSK word that is also one of our chengyu
        else: rows.append([zh, '', e['py'], 8, [x for x in [e.get('en', ''), e.get('m', '')] if x], zh])
    dj['fields'] = dj['fields'][:5] + ['chengyu page (Explore Chengyu), if one of ours']
    dj['source'] = dj['source'].rstrip('.') + '. Chengyu: Explore Chengyu (effrtlss).'
    # the 100 most common words (Shiberu rank), in order, for the dictionary's Top 100: [rank, zh, pinyin, meaning, per million]
    TOPFIX = {'一个': ['yí gè', 'one; a, an'], '不是': ['bú shì', 'is not; no'], '真的': ['zhēn de', 'really; truly'], '还有': ['hái yǒu', 'also; there is still']}
    inDict = {r[0]: r for r in dj['w']}; top = []
    for w, (rk, pm) in sorted(OV.items(), key=lambda kv: kv[1][0]):
        if len(top) == 100: break
        if w in TOPFIX: py, en = TOPFIX[w]
        elif w in inDict: py, en = inDict[w][2], inDict[w][4][0] if inDict[w][4] else ''
        elif w in R: py, en = R[w][0][0], R[w][0][2][0]
        else: continue
        top.append([rk, w, py, en, pm])
    dj['top'] = top
    json.dump(dj, open(os.path.join(A.out, 'data', 'dict.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
ext = []
for simp, rs in CEX.items():
    if simp in CY or not HAN.match(simp): continue
    rs.sort(key=lambda r: (r[0][:1].isupper(), all(WEAK.match(d) for d in r[2])))
    en = []
    for i, r in enumerate(rs):
        en += [(f'({r[0]}) ' if i and r[0] != rs[0][0] else '') + d for d in r[2]]
    tr = next((r[1] for r in rs if r[1]), '')
    ext.append([simp, tr, rs[0][0].lower() if not rs[0][0][:1].isupper() else rs[0][0], en[:6]])
ext.sort(key=lambda x: (OV[x[0]][0] if x[0] in OV else 10 ** 7, len(x[0])))
json.dump({'source': 'CC-CEDICT (CC BY-SA 4.0): every entry not on the HSK 3.0 lists, most common first (Shiberu rank).', 'fields': ['zh', 'trad', 'pinyin', 'meanings'], 'w': ext},
          open(os.path.join(A.out, 'data', 'cedict.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(f'chengyu: {len(CY)}; rest of CC-CEDICT: {len(ext)} entries')

shard = lambda h: sum(ord(c) for c in h) % 64
S = {}
for h in set(R) | set(X):
    d = {}
    if h in R: d['r'] = R[h]
    if h in X: d['x'] = X[h]
    S.setdefault(shard(h), {})[h] = d
os.makedirs(os.path.join(A.out, 'data', 'detail'), exist_ok=True)
for n in range(64):
    json.dump(S.get(n, {}), open(os.path.join(A.out, 'data', 'detail', f'{n:02d}.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(f'readings for {len(R)} headwords; examples for {len(X)}; freq {len(freq["w"])} words, {len(freq["c"])} characters')
