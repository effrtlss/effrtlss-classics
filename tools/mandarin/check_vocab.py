#!/usr/bin/env python3
"""check_vocab.py: every word in a story must be on its level's HSK 3.0 word list.

Word lists: the HSK 3.0 examination syllabus (新版HSK考试大纲, CLEC, November 2025), the one the
new exam uses from Dec 13, 2026: 300 words at level 1, 500 by level 2, 1,000 by level 3.
(Not the 2021 standard GF 0025-2021, whose level 1 had 500 words.) wordlists/hsk30-2025/level-<n>.txt
holds the words each level introduces. Lists are cumulative: an HSK 2 story may use level 1 and 2 words.

Starter (level 0) is wordlists/hsk30-2025/level-starter.txt: the 150 most frequent level 1 words.
A story whose "level" says Starter is held to it. Otherwise a story's ceiling is the highest level in its "level" field ("HSK 2–3" -> 3), or "hsk".
Allowed without a list entry: names in the story's "exceptions", numbers, punctuation,
and a token that is not itself a dictionary word but splits wholly into allowed words
(八点 = 八 + 点). A token that IS a list word at a higher level always fails (下班 is level 2).
Checked: the title, every story token, the Chinese answer notes in the quiz pool, and the key words.

Usage: check_vocab.py STORIES_DIR LISTS_DIR [--report out.json] [--allowed OUTDIR]
Exit 1 if any story has a word above its ceiling. A story with "vocabCheck": "report" is
checked and reported (WARN) but does not fail the build.
"""
import argparse, glob, json, os, re, sys, unicodedata

ap = argparse.ArgumentParser()
ap.add_argument('stories'); ap.add_argument('lists')
ap.add_argument('--report'); ap.add_argument('--allowed', help='write data/allowed-hsk<n>.json here')
ap.add_argument('--quiet', action='store_true')
a = ap.parse_args()

LEVEL = {}            # word -> lowest HSK 3.0 level (7 = band 7-9)
READ = {}             # word -> {reading: level}: 只 zhī (a measure word) is level 1, 只 zhǐ (only) is level 3
pnorm = lambda p: unicodedata.normalize('NFC', p).lower().replace(' ', '').replace("'", '').replace('’', '')
for n, name in [(1, '1'), (2, '2'), (3, '3'), (4, '4'), (5, '5'), (6, '6'), (7, '7-9')]:
    for line in open(os.path.join(a.lists, f'level-{name}.txt'), encoding='utf-8'):
        if not line.strip() or line.startswith('#'): continue
        w, _, py = line.rstrip('\n').partition('\t')
        LEVEL[w] = min(LEVEL.get(w, 9), n)
        if py: READ.setdefault(w, {}); READ[w][pnorm(py)] = min(READ[w].get(pnorm(py), 9), n)
for line in open(os.path.join(a.lists, 'level-starter.txt'), encoding='utf-8'):   # Starter = level 0
    w = line.strip()
    if w and not w.startswith('#'): LEVEL[w] = 0
LONGEST = max(map(len, LEVEL))
HAN = re.compile(r'[\u3400-\u9fff]')
SHORT = {'没': '没有'}   # the syllabus lists 没有 (verb and adverb); 没 is its everyday short form
NUM = set('〇零一二三四五六七八九十百千万两0123456789')

def ceiling(s):
    if 'starter' in s.get('level', '').lower(): return 0
    nums = [int(x) for x in re.findall(r'\d', s.get('level', ''))]
    return max(nums) if nums else int(s['hsk'])

def segment(text, extra, cap=99):
    """split untokenized text into list words: fewest words above the ceiling, then fewest words"""
    text = ''.join(c for c in text if HAN.match(c))
    best = [(0, 0, [])] + [None] * len(text)
    for i in range(len(text)):
        if best[i] is None: continue
        b, n, ws = best[i]
        for L in range(1, min(LONGEST, len(text) - i) + 1):
            w = text[i:i + L]
            if L > 1 and w not in LEVEL and w not in extra: continue
            lv = 0 if w in extra or all(c in NUM for c in w) else LEVEL.get(w, LEVEL.get(SHORT.get(w), 99))
            cand = (b + (lv > cap), n + 1, ws + [w])
            if best[i + L] is None or cand[:2] < best[i + L][:2]: best[i + L] = cand
    return best[-1][2]

def judge(tok, cap, names, py=None):
    """-> (ok, how, level); with the token's pinyin, a word listed with more than one reading is judged by its own"""
    if tok in names: return True, 'name', None
    if all(c in NUM for c in tok): return True, 'number', None
    lv = LEVEL.get(tok, LEVEL.get(SHORT.get(tok)))
    if lv is not None and py and len(READ.get(tok, {})) > 1 and pnorm(py) in READ[tok]:
        lr = READ[tok][pnorm(py)]
        if lr > max(cap, 1) or (cap == 0 and lv != 0): return False, f'list (as {py})', lr
        return True, 'list', lv if lr == 1 else lr
    if lv is not None: return lv <= cap, 'list', lv
    # not a dictionary word: allowed only if it splits wholly into allowed words
    parts = segment(tok, names, cap)
    if parts and ''.join(parts) == tok and len(parts) > 1:
        sub = [judge(p, cap, names) for p in parts]
        if all(s[0] for s in sub): return True, 'composed:' + '+'.join(parts), max((s[2] or 1) for s in sub)
        return False, 'composed:' + '+'.join(parts), max((s[2] or 9) for s in sub)
    return False, 'not on any list', None

report, failed = [], False
for f in sorted(glob.glob(os.path.join(a.stories, '*.json'))):
    s = json.load(open(f, encoding='utf-8'))
    cap, names = ceiling(s), set(s.get('exceptions', []))
    seen, bad, composed, total = {}, {}, set(), 0
    for si, sen in enumerate(s['sentences'], 1):
        for t in sen['t']:
            if len(t) < 2 or not HAN.search(t[0]): continue
            total += 1
            ok, how, lv = judge(t[0], cap, names, t[1])
            seen[t[0]] = (ok, how, lv)
            if how.startswith('composed') and ok: composed.add(f"{t[0]} = {how[9:]}")
            if not ok: bad.setdefault(t[0], {'level': lv, 'how': how, 'where': []})['where'].append(f'sentence {si}')
    for qi, q in enumerate(s.get('quizPool', []), 1):
        for tok in segment(q.get('why', ''), names, cap):
            ok, how, lv = judge(tok, cap, names)
            if not ok: bad.setdefault(tok, {'level': lv, 'how': how, 'where': []})['where'].append(f'quiz {qi} note')
    for tok in segment(s.get('zh', ''), names, cap):
        ok, how, lv = judge(tok, cap, names)
        if not ok: bad.setdefault(tok, {'level': lv, 'how': how, 'where': []})['where'].append('title')
    keys = s.get('words', {})
    for w in keys:
        ok, how, lv = judge(w, cap, names, keys[w].get('py'))
        if not ok: bad.setdefault(w, {'level': lv, 'how': how, 'where': []})['where'].append('key word')
    okn = sum(1 for t in s['sentences'] for x in t['t'] if len(x) > 1 and HAN.search(x[0]) and seen[x[0]][0])
    pct = round(100 * okn / total, 1) if total else 100.0
    distinct = len(seen); distinct_ok = sum(1 for v in seen.values() if v[0])
    r = {'id': s['id'], 'title': s['zh'], 'ceiling': cap, 'tokens': total, 'tokens_ok': okn, 'pct': pct,
         'words': distinct, 'words_ok': distinct_ok, 'names': sorted(names), 'composed': sorted(composed),
         'flagged': [{'word': w, **v} for w, v in sorted(bad.items(), key=lambda kv: (kv[1]['level'] or 99))]}
    report.append(r)
    r['enforced'] = s.get('vocabCheck', 'enforce') != 'report'
    if bad and r['enforced']: failed = True
    if not a.quiet:
        mark = 'PASS' if not bad else ('FAIL' if s.get('vocabCheck', 'enforce') != 'report' else 'WARN')
        print(f"{mark}  {s['id']} {s['zh']}  ceiling {'Starter' if cap == 0 else 'HSK %d' % cap}: {okn}/{total} tokens ({pct}%), {distinct_ok}/{distinct} distinct words")
        for x in r['flagged']:
            lv = (f"HSK {x['level'] if x['level'] < 7 else '7-9'}" + (' (not in Starter)' if x['level'] == 1 and cap == 0 else '')) if x['level'] else x['how']
            print(f"      {x['word']}  {lv}  ({', '.join(sorted(set(x['where'])))})")

if a.report:
    json.dump(report, open(a.report, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
if a.allowed:
    os.makedirs(a.allowed, exist_ok=True)
    for n in range(0, 8):
        ws = sorted(w for w, lv in LEVEL.items() if lv <= n)
        json.dump({'level': n, 'standard': 'HSK 3.0 examination syllabus, Nov 2025', 'cumulative': True, 'count': len(ws), 'words': ws},
                  open(os.path.join(a.allowed, 'allowed-starter.json' if n == 0 else f'allowed-hsk{n}.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
sys.exit(1 if failed else 0)
