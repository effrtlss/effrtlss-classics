"""build.py : make the data files for effrtlss interactive readers from the story files.

  python3 build.py STORIES_DIR OUT_DIR --mmah DICTIONARY.txt --strokes HWD_PACKAGE_DIR --chengyu CHENGYU.json
         [--audio AUDIO_DIR] [--url PREFIX]

STORIES_DIR holds one JSON file per story (see stories/README.md for the format). Pinyin in a story is written
with citation tones, a space only where the reader should show one (bā diǎn, Chén Yǔ) and words joined (xiàbān).
OUT_DIR gets:
  data/vocab-report.json, data/allowed-<starter|hsk<n>>.json  the word-list check (tools/check_vocab.py)
  stories/<starter|hsk<n>>/<id>.json   the story, each token given its pinyin to show ("d"), with the tones of 一 and 不
                             as they are said (一家 yì jiā, 一看 yí kàn, 不是 bú shì), and its syllables ("p")
  data/stories-index.json    the catalogue for the library: id, title, level, track, length, audio, path
  data/search-index-<starter|hsk<n>>.json  one search shard per level: titles, pinyin with and without tones, English,
                             every word of the story
  words.json         one flash-card entry per word, in the shape of chengyu.json's entries, so saved words join
                     the flash cards' saved deck
  parts.json         Make Me a Hanzi parts for every character in the chengyu and the stories (the same shape as
                     chengyu/parts.json, which it can replace)
  strokes/NN.json    Hanzi Writer stroke data in 64 shards (code point % 64): the stories' characters, HSK 1-3
                     characters and the 1,200 must-write characters (the site keeps one file per character)
Nothing is guessed: a syllable that does not split, or that Make Me a Hanzi does not list for its character, stops
the build with the word named."""
import argparse, re, glob, json, os, sys, unicodedata

ap = argparse.ArgumentParser()
ap.add_argument('stories'); ap.add_argument('out')
ap.add_argument('--mmah', required=True); ap.add_argument('--strokes', required=True); ap.add_argument('--chengyu', required=True)
ap.add_argument('--audio', help='folder of word clips (<word>.mp3); words with a clip get "a": 1')
ap.add_argument('--ids', help='cjkvi-ids ids.txt (CHISE IDS, GPLv2): names parts Make Me a Hanzi leaves unnamed')
ap.add_argument('--lists', required=True, help='wordlists/hsk30-2025: the HSK 3.0 word lists and the Starter list')
ap.add_argument('--dict', help='CC-CEDICT readings and meanings for the HSK 3.0 words (bezlant/hsk-3-vocabulary hsk-3.0-vocabulary.json): writes data/dict.json')
ap.add_argument('--writing', help='wordlists/hsk30-2025-writing/raw.txt: the 1,200 characters the HSK 3.0 syllabus (Nov 2025) asks you to write by hand, by level')
ap.add_argument('--url', default='/readers/', help='where the reader page lives, for the flash cards\' "Full entry" link')
A = ap.parse_args()

# 1. every word on its level's list, or the build stops (tools/check_vocab.py)
import subprocess
os.makedirs(os.path.join(A.out, 'data'), exist_ok=True)
VREP = os.path.join(A.out, 'data', 'vocab-report.json')
rc = subprocess.call([sys.executable, '-I', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'check_vocab.py'),
                      A.stories, A.lists, '--report', VREP, '--allowed', os.path.join(A.out, 'data')])
if rc: sys.exit('vocabulary check failed: a word above its level (see above)')
VOCAB = {r['id']: r for r in json.load(open(VREP, encoding='utf-8'))}
HSKLV = {}
for n, name in [(1, '1'), (2, '2'), (3, '3'), (4, '4'), (5, '5'), (6, '6'), (7, '7-9')]:
    for line in open(os.path.join(A.lists, f'level-{name}.txt'), encoding='utf-8'):
        w = line.split('\t')[0].strip()
        if w and not w.startswith('#'): HSKLV.setdefault(w, name)
# 2. every story ends on a surprise or a small climax (Joel, Dec 29): the story says what it is in "surprise"
for f in sorted(glob.glob(os.path.join(A.stories, '*.json'))):
    _s = json.load(open(f, encoding='utf-8'))
    if not (_s.get('surprise') or '').strip(): sys.exit(f"{_s['id']}: no \"surprise\": every story ends on a surprise or a small climax")
slug = lambda n: 'starter' if int(n) == 0 else f'hsk{n}'

HAN = lambda c: '\u3400' <= c <= '\u9fff' or '\uf900' <= c <= '\ufaff'
D = {}
for line in open(A.mmah, encoding='utf-8'):
    d = json.loads(line); D[d['character']] = d

TONES = {'ā': 'a1', 'á': 'a2', 'ǎ': 'a3', 'à': 'a4', 'ē': 'e1', 'é': 'e2', 'ě': 'e3', 'è': 'e4', 'ī': 'i1', 'í': 'i2', 'ǐ': 'i3', 'ì': 'i4',
         'ō': 'o1', 'ó': 'o2', 'ǒ': 'o3', 'ò': 'o4', 'ū': 'u1', 'ú': 'u2', 'ǔ': 'u3', 'ù': 'u4', 'ǖ': 'ü1', 'ǘ': 'ü2', 'ǚ': 'ü3', 'ǜ': 'ü4'}
MARK = {v: k for k, v in TONES.items()}
def plain(s):
    """syllable -> (toneless lower-case, tone 1-5)"""
    t, out = 5, ''
    for ch in s.lower():
        if ch in TONES: out += TONES[ch][0]; t = int(TONES[ch][1])
        else: out += ch
    return out, t
def marked(b, t):
    if t == 5: return b
    i = b.find('a')
    if i < 0: i = b.find('e')
    if i < 0 and 'ou' in b: i = b.find('o')
    if i < 0:
        for k in range(len(b) - 1, -1, -1):
            if b[k] in 'iouü': i = k; break
    return b[:i] + MARK[b[i] + str(t)] + b[i + 1:]
SYL = set()
for d in D.values():
    for p in d.get('pinyin') or []: SYL.add(plain(p)[0])
SYL |= {'r', 'shei'}   # erhua r; shéi (谁), the everyday reading, which Make Me a Hanzi lacks

def split(word, py):
    """split a word's pinyin into one syllable per character, keeping where the spaces fall"""
    n = sum(1 for c in word if HAN(c))
    s = py.strip().replace("'", '').replace('’', '')
    best = []
    def go(i, acc, sp):
        if best: return
        if i == len(s):
            if len(acc) == n: best.append((acc[:], sp[:]))
            return
        if len(acc) >= n: return
        if s[i] == ' ':
            if acc and not sp[-1]: sp[-1] = True; go(i + 1, acc, sp); sp[-1] = False
            return
        for j in range(min(len(s), i + 7), i, -1):
            piece = s[i:j]
            if ' ' in piece: continue
            b, t = plain(piece)
            if b in SYL and sum(1 for ch in piece.lower() if ch in TONES) <= 1:
                acc.append(piece); sp.append(False); go(j, acc, sp); acc.pop(); sp.pop()
    go(0, [], [])
    if not best: sys.exit(f'pinyin does not split: {word} {py}')
    return best[0]

def check(word, syls):
    for c, sy in zip([c for c in word if HAN(c)], syls):
        rd = [plain(p) for p in (D.get(c, {}).get('pinyin') or [])]
        b, t = plain(sy)
        if not any(rb == b and (rt == t or t == 5) for rb, rt in rd):
            print(f'  check: {c} in {word} is {sy}; Make Me a Hanzi has {", ".join(D.get(c, {}).get("pinyin") or ["nothing"])}')

stories, index, words, chars = [], [], {}, set()
os.makedirs(os.path.join(A.out, 'data'), exist_ok=True)
clips = set(os.path.splitext(os.path.basename(f))[0] for f in glob.glob(os.path.join(A.audio, '*.mp3'))) if A.audio else set()
for path in sorted(glob.glob(os.path.join(A.stories, '*.json'))):
    st = json.load(open(path, encoding='utf-8'))
    for si, sen in enumerate(st['sentences']):
        toks = sen['t']
        for tk in toks:
            if len(tk) < 2: continue
            syls, sp = split(tk[0], tk[1]); check(tk[0], syls)
            tk.append({'s': syls, 'sp': sp})
            chars.update(c for c in tk[0] if HAN(c))
        # the pinyin to show: 一 and 不 take the tone they are said with
        flat = [(ti, k) for ti, tk in enumerate(toks) if len(tk) > 2 for k in range(len(tk[-1]['s']))]
        for n, (ti, k) in enumerate(flat):
            tk = toks[ti]; c = [x for x in tk[0] if HAN(x)][k]; b, t = plain(tk[-1]['s'][k])
            nxt = None
            if n + 1 < len(flat) and flat[n + 1][0] in (ti, ti + 1) and all(len(x) < 2 for x in toks[ti + 1:flat[n + 1][0]]):
                nti, nk = flat[n + 1]; nxt = plain(toks[nti][-1]['s'][nk])[1]
            say = tk[-1].setdefault('say', list(tk[-1]['s']))
            prev = [x for x in tk[0] if HAN(x)][k - 1] if k else ''
            if c == '一' and b == 'yi' and t == 1 and nxt and prev != '第':
                say[k] = marked('yi', 2 if nxt == 4 else 4 if nxt in (1, 2, 3) else 1)
            if c == '不' and b == 'bu' and nxt == 4: say[k] = 'bú'
        out = []
        for tk in toks:
            if len(tk) < 3: out.append({'z': tk[0]}); continue
            info = tk[-1]
            d = ''.join(("'" if i and not info['sp'][i - 1] and plain(sy)[0][:1] in 'aoe' else '') + sy + (' ' if info['sp'][i] else '')
                        for i, sy in enumerate(info['say'])).strip()   # nǚ'ér: an apostrophe before a, o, e inside a word
            o = {'z': tk[0], 'p': ' '.join(info['s']), 'd': d, 'g': tk[2]}
            if len(tk) > 4 or (len(tk) == 4 and tk[3] == 1): o['k'] = 1
            if tk[0] in clips: o['a'] = 1
            out.append(o)
            w = words.setdefault(tk[0], {'zh': tk[0], 'py': ' '.join(info['s']), 'g': tk[2], 'story': st['id'], 'n': si + 1})
        sen['t'] = out
    for z, w in st.get('words', {}).items():
        if z not in words: sys.exit(f'key word {z} is not in the story text')
        syls, _ = split(z, w['py']); check(z, syls)
        w['p'] = ' '.join(syls)
        if z in HSKLV: w['hsk'] = HSKLV[z]          # the key word's level, from the list itself
        else: w.pop('hsk', None)
    st['onList'], st['ceiling'] = VOCAB[st['id']]['pct'], VOCAB[st['id']]['ceiling']
    st['audio'] = bool(A.audio and os.path.exists(os.path.join(A.audio, st['id'], '1.mp3')))
    rel = f"stories/{slug(st['hsk'])}/{st['id']}.json"
    os.makedirs(os.path.join(A.out, os.path.dirname(rel)), exist_ok=True)
    json.dump(st, open(os.path.join(A.out, rel), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    toks = [t for s_ in st['sentences'] for t in s_['t'] if 'd' in t]
    vocab = list(dict.fromkeys(t['z'] for t in toks))
    index.append({'id': st['id'], 'title': st['zh'], 'subtitle': st['en'], 'hsk': st['hsk'], 'level': st.get('level') or f"HSK {st['hsk']}",
                  'onList': VOCAB[st['id']]['pct'], 'ceiling': VOCAB[st['id']]['ceiling'],
                  'track': st.get('track', ''), 'summary': st['summary'], 'sentences': len(st['sentences']),
                  'charCount': sum(1 for t in toks for c in t['z'] if HAN(c)), 'uniqueChars': len({c for t in toks for c in t['z'] if HAN(c)}), 'wordCount': sum(1 for t in toks if any(HAN(c) for c in t['z'])), 'readTimeMin': st.get('minutes', 2),
                  'audio': st['audio'], 'keys': list(st.get('words', {})), 'vocab': vocab, 'path': rel,
                  **({'series': st['series']} if st.get('series') else {})})
    stories.append(st)
order = lambda e: (e['hsk'], e['id'])
index.sort(key=order)
json.dump(index, open(os.path.join(A.out, 'data', 'stories-index.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
def toneless(p): return ''.join(plain(x)[0] for x in p.split())
for lv in sorted({e['hsk'] for e in index}):
    shard = []
    for st in [x for x in stories if x['hsk'] == lv]:
        toks = [t for s_ in st['sentences'] for t in s_['t'] if 'd' in t]
        shard.append({'id': st['id'], 'title': st['zh'], 'subtitle': st['en'], 'hsk': lv, 'track': st.get('track', ''),
                      'pinyinMarked': ' '.join(dict.fromkeys(t['d'] for t in toks)),
                      'pinyinPlain': ' '.join(dict.fromkeys(toneless(t['p']) for t in toks)),
                      'en': ' '.join([st['en'], st['summary']] + [t['g'] for t in toks]),
                      'vocab': list(dict.fromkeys(t['z'] for t in toks))})
    json.dump(shard, open(os.path.join(A.out, 'data', f'search-index-{slug(lv)}.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))

# flash-card entries, the shape of chengyu.json's entries (zh, py, il, en, m, th, src) plus url and lv
short = lambda c: re.split(r'[;,]', (D.get(c, {}).get('definition') or ''))[0].strip()
cards = []
for st in stories:
    for z, w in words.items():
        if w['story'] != st['id']: continue
        kw = st.get('words', {}).get(z)
        cs = [c for c in z if HAN(c)]
        lit = dict(kw['lit']) if kw else {}
        e = {'zh': z, 'py': w['py'], 'il': {'c': cs, 'p': w['py'].split(), 'g': [lit.get(c) or short(c) for c in cs]},
             'en': kw['en'] if kw else w['g'], 'm': '', 'th': [], 'src': [], 'url': A.url + '#' + st['id'], 'rd': st['zh']}
        if kw and kw.get('hsk'): e['lv'] = 'HSK ' + kw['hsk']
        cards.append(e)
json.dump(cards, open(os.path.join(A.out, 'words.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))

# the dictionary: every HSK 3.0 word (levels from the syllabus lists, readings and meanings from CC-CEDICT),
# then every character of those words that is not a word itself (reading and meaning from Make Me a Hanzi)
dchars, wchars3, tchars, TRAD = set(), set(), set(), {}
if A.dict:
    SL = set()
    for line in open(os.path.join(A.lists, 'level-starter.txt'), encoding='utf-8'):
        w = line.strip()
        if w and not w.startswith('#'): SL.add(w)
    LVN = {'1': 1, '2': 2, '3': 3, '4': 4, '5': 5, '6': 6, '7-9': 7}
    src = {}
    for e in json.load(open(A.dict, encoding='utf-8')):
        src.setdefault(e['simplified'], e)
    ent = []
    for w, name in HSKLV.items():
        e = src.get(w)
        if not e: continue
        lv = LVN[name]   # a Starter word shows its real HSK 3.0 level (Joel, Dec 30); the Starter set is listed apart
        ent.append([w, e['traditional'] if e['traditional'] != w else '', e['pinyin'], lv, e['definitions']])
        if lv <= 3 and e['traditional'] != w:
            for i, t in enumerate(e['traditional']):
                if i < len(w) and t != w[i]: tchars.add(t); TRAD.setdefault(w[i], t)
        for c in w:
            if HAN(c):
                dchars.add(c)
                if lv <= 3: wchars3.add(c)
    have = {x[0] for x in ent}
    for c in sorted(dchars - have):
        d = D.get(c)
        if d: ent.append([c, '', (d.get('pinyin') or [''])[0], -1, [d.get('definition') or '']])
    ent.sort(key=lambda x: (x[3] if x[3] >= 0 else 99, len(x[0]), x[0]))
    json.dump({'source': 'Levels: HSK 3.0 examination syllabus (Nov 2025). Meanings: CC-CEDICT (CC BY-SA 4.0). Characters: Make Me a Hanzi.',
               'fields': ['zh', 'trad', 'pinyin (one syllable per character, spaced)', 'level (1-6, 7 = 7-9, -1 character only)', 'meanings'], 'w': ent,
               'starter': [w for w in sorted(SL) if w in have]},
              open(os.path.join(A.out, 'data', 'dict.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print(f'dictionary: {len(ent)} entries ({len(have)} words, {len(ent) - len(have)} characters)')

# parts: the chengyu's characters and the stories' (same rules as tools/chengyu/parts.py)
entries = json.load(open(A.chengyu, encoding='utf-8'))['entries']
ARITY = {c: 3 if c in '⿲⿳' else 2 for c in '⿰⿱⿲⿳⿴⿵⿶⿷⿸⿹⿺⿻'}
def parse(s, i=0):
    c = s[i]
    if c in ARITY:
        kids, j = [], i + 1
        for _ in range(ARITY[c]):
            k, j = parse(s, j); kids.append(k)
        return [c, kids], j
    return c, i + 1
def leaves(n): return [n] if isinstance(n, str) else [x for k in n[1] for x in leaves(k)]
def text(n): return n if isinstance(n, str) else n[0] + ''.join(text(k) for k in n[1])
allc = sorted({c for e in entries for c in e['zh'] if HAN(c)} | chars | dchars)
C, K, X = {}, {}, {}
for c in allc:
    d = D.get(c)
    if not d: continue
    r = {'p': ', '.join(d.get('pinyin') or []), 'd': d.get('definition') or '', 'r': d.get('radical') or ''}
    dec = d.get('decomposition') or '？'
    if not dec.startswith('？'):
        tree, _ = parse(dec)
        if isinstance(tree, list):
            r['o'] = tree[0]; r['k'] = [text(k) for k in tree[1]]
            r['m'] = [m[0] if m else -1 for m in d.get('matches') or []]
            for k in tree[1]:
                for leaf in leaves(k):
                    if leaf != '？' and leaf not in K:
                        ld = D.get(leaf) or {}
                        K[leaf] = {'p': ', '.join(ld.get('pinyin') or []), 'd': ld.get('definition') or ''}
    et = d.get('etymology')
    if et: r['e'] = {k2: et[k1] for k1, k2 in [('type', 't'), ('hint', 'h'), ('semantic', 's'), ('phonetic', 'f')] if et.get(k1)}
    C[c] = r
for e in entries:
    seen = set()
    for c in e['zh']:
        r = C.get(c)
        if not r or 'k' not in r: continue
        for k in r['k']:
            for leaf in (leaves(parse(k)[0]) if k[0] in ARITY else [k]):
                if leaf != '？' and leaf not in seen:
                    seen.add(leaf); X.setdefault(leaf, []).append(e['zh'])
# name the parts Make Me a Hanzi leaves unnamed (？) from the CHISE IDS data (cjkvi-ids), where the shape matches
NAMED = lambda x: len(x) == 1 and ('\u4e00' <= x <= '\u9fff' or '\u2e80' <= x <= '\u2fdf' or '\u3400' <= x <= '\u4dbf' or '\u31c0' <= x <= '\u31ef' or '\U00020000' <= x <= '\U0003134f')
if A.ids:
    IDSD = {}
    for line in open(A.ids, encoding='utf-8'):
        if line.startswith('#'): continue
        f = line.rstrip('\n').split('\t')
        if len(f) < 3: continue
        g = [x for x in f[2:] if not re.search(r'\[([^\]]*)\]', x) or 'G' in re.search(r'\[([^\]]*)\]', x).group(1)]
        IDSD[f[1]] = re.sub(r'\[[^\]]*\]', '', (g or f[2:])[0])
    for c, r in C.items():
        ks = r.get('k') or []
        if not any('？' in k for k in ks): continue
        sq = IDSD.get(c, '')
        if sq == c: r.pop('k', None); r.pop('o', None); continue      # one form, not split
        if not sq or sq[0] not in ARITY: continue
        t, _ = parse(sq)
        if t[0] != r.get('o') or len(t[1]) != len(ks): continue
        new = []
        for k, kid in zip(ks, t[1]):
            if '？' not in k: new.append(k); continue
            lv_ = [y for x in leaves(kid) for y in (['丨', '丨'] if x == '〢' else [x])]   # 〢: two upright strokes
            leafs = [x for x in lv_ if NAMED(x)]
            new.append((''.join(leafs) + ('？' if len(leafs) < len(lv_) else '')) if leafs else k)
            for leaf in leafs:
                if leaf not in K: ld = D.get(leaf) or {}; K[leaf] = {'p': ', '.join(ld.get('pinyin') or []), 'd': ld.get('definition') or ''}
        r['k'] = new
# what is still unnamed: how many strokes each such part has, for "a 3-stroke shape"
for c, r in C.items():
    ks = r.get('k') or []
    un = [i for i, k in enumerate(ks) if '？' in k]
    u = {i: (sum(1 for m in r.get('m') or [] if m < 0) if len(un) == 1 else 0) for i in un}
    if u: r['u'] = u
# effrtlss fixes where Make Me a Hanzi leaves a part unnamed (tools/parts-fix.json)
FIX = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'parts-fix.json'), encoding='utf-8'))
for c, f in FIX.items():
    if c.startswith('_') or c not in C: continue
    r = C[c]
    if 'k' in f:
        old = r.get('k') or []
        unk = [i for i, k in enumerate(old) if '？' in k]
        if f['k'] and len(unk) == 1 and 'm' in r: r['m'] = [unk[0] if x < 0 else x for x in r['m']]   # strokes of the unnamed part take its slot
        r.pop('u', None)
        if f['k']: r['k'] = f['k']
        else: r.pop('k', None); r.pop('o', None)
        for leaf in f['k']:
            if leaf not in K: ld = D.get(leaf) or {}; K[leaf] = {'p': ', '.join(ld.get('pinyin') or []), 'd': ld.get('definition') or ''}
    if 'h' in f or 't' in f:
        e = r.setdefault('e', {})
        if 'h' in f: e['h'] = f['h']
        if 't' in f: e['t'] = f['t']; e.pop('s', None) if f['t'] != 'pictophonetic' else None; e.pop('f', None) if f['t'] != 'pictophonetic' else None
        for k2 in ('s', 'f'):
            if k2 in f: e[k2] = f[k2]
# traditional forms of HSK 1-3 characters, kept apart so they do not crowd the simplified lists
T = {}
for t in sorted(tchars):
    d = D.get(t)
    if not d or t in C: continue
    dec = d.get('decomposition') or '？'
    r = {'p': ', '.join(d.get('pinyin') or []), 'd': d.get('definition') or ''}
    if not dec.startswith('？'):
        tree, _ = parse(dec)
        if isinstance(tree, list): r['k'] = [text(k) for k in tree[1]]
    et = d.get('etymology')
    if et: r['e'] = {k2: et[k1] for k1, k2 in [('type', 't'), ('hint', 'h'), ('semantic', 's'), ('phonetic', 'f')] if et.get(k1)}
    T[t] = r
json.dump({'c': C, 'k': K, 'x': X, 't': T, 's': {k: v for k, v in TRAD.items() if v in T or v in C}}, open(os.path.join(A.out, 'parts.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))

WRITE = {}
if A.writing:
    for line in open(A.writing, encoding='utf-8'):
        if line.strip() and not line.startswith('#'): l, cs = line.split(); WRITE[l] = cs
S, miss = {}, []
for c in sorted(chars | wchars3 | set(''.join(WRITE.values()))):   # the stories' characters, those of HSK 1-3 words, and the must-write characters
    p = os.path.join(A.strokes, c + '.json')
    if not os.path.exists(p): miss.append(c); continue
    d = json.load(open(p)); S[c] = {k: d[k] for k in ('strokes', 'medians', 'radStrokes') if k in d}
# stroke data in 64 shards by code point (strokes/NN.json), so Write it loads a small file, not one big one
os.makedirs(os.path.join(A.out, 'strokes'), exist_ok=True)
SH = {}
for c, v in S.items(): SH.setdefault(ord(c) % 64, {})[c] = v
for n in range(64): json.dump(SH.get(n, {}), open(os.path.join(A.out, 'strokes', f'{n:02d}.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
if A.dict:   # tell the dictionary which characters Write it can draw
    dp = os.path.join(A.out, 'data', 'dict.json'); dj = json.load(open(dp, encoding='utf-8')); dj['strokes'] = ''.join(sorted(S))
    if WRITE: dj['write'] = WRITE
    json.dump(dj, open(dp, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(f'{len(stories)} stories, {len(words)} words ({sum(1 for w in words if w in clips)} with a clip), {len(chars)} characters; '
      f'parts for {len(C)}; no strokes for: {"".join(miss) or "none"}')
