#!/usr/bin/env python3
"""effrtlss / korean: dictionary, levels and Hanja data.
Usage: python3 -I build_dict.py --krdict krdict.json --freq lemma-freq.tsv --hanja hanja.txt --cedict cedict.txt --out WEB_DIR
Writes WEB_DIR/data/dict.json, data/detail/NN.json (64 shards, id % 64), data/hanja.json and wordlists/*.txt.
Sources: Basic Korean Dictionary (NIKL, CC BY-SA 2.0 KR); FrequencyWords ko 2018 (OpenSubtitles, CC BY-SA 4.0), counted
per dictionary form with Kiwi (Apache-2.0); libhangul hanja.txt (BSD-3); CC-CEDICT (CC BY-SA 4.0)."""
import argparse, json, os, re, subprocess, sys
from collections import defaultdict

POS = ['명사', '대명사', '수사', '동사', '형용사', '부사', '관형사', '감탄사', '조사', '어미', '접사', '의존 명사', '보조 동사', '보조 형용사', '품사 없음', '']
POS_EN = ['noun', 'pronoun', 'number', 'verb', 'adjective', 'adverb', 'determiner', 'interjection', 'particle', 'ending', 'affix',
          'bound noun', 'helping verb', 'helping adjective', '', '']
FREQPOS = {'보조 동사': '보조', '보조 형용사': '보조'}
UNIT = {'단어': 0, '구': 1, '관용구': 2, '속담': 3, '문법‧표현': 4}

def main():
    ap = argparse.ArgumentParser()
    for a in ('krdict', 'freq', 'hanja', 'cedict', 'nikl', 'out'):
        ap.add_argument('--' + a, required=True)
    ap.add_argument('--starter', type=int, default=150)
    ap.add_argument('--spoken', type=int, default=400, help='most-spoken beginner words added to NIKL grade A for level 1')
    o = ap.parse_args()
    D = json.load(open(o.krdict))
    seen = set()   # idioms and proverbs carry their head word's id: give them ids of their own
    for i, e in enumerate(D):
        if e['id'] in seen or e['unit'] != '단어':
            e['head'] = e['id']; e['id'] = 1000000 + i
        seen.add(e['id'])
    fq = {}
    for line in open(o.freq, encoding='utf-8'):
        if line.startswith('#'): continue
        w, p, n, pm = line.rstrip('\n').split('\t')
        fq[(w, p)] = max(fq.get((w, p), 0), float(pm))
    f = lambda e: fq.get((e['w'], FREQPOS.get(e['pos'], e['pos'])), 0.0)

    # ---- levels: our own TOPIK-aligned bands ----
    # Level 1 = NIKL's grade A learner words (2003, KOGL Type 1) + the most-spoken beginner words in the dictionary;
    # level 2 = the rest of the dictionary's beginner grade; 3-4 = intermediate (NIKL grade B first); 5-6 = advanced.
    nikl = {}
    for line in open(o.nikl, encoding='utf-8'):
        if line.startswith(('#', 'rank\t')): continue
        rk, w, p, hj, lv = line.rstrip('\n').split('\t')
        w = re.sub(r'\d+$', '', w)
        nikl.setdefault((w, p), (lv, int(rk) if rk else 99999))
    nk = lambda e: nikl.get((e['w'], e['pos'])) or (nikl.get((e['w'], '명사')) if e['pos'] == '의존 명사' else None)
    level = {}
    content = lambda e: e['unit'] == '단어' and e['pos'] not in ('조사', '어미', '접사')
    beg = sorted([e for e in D if e['lv'] == '초급' and content(e)], key=lambda e: (-f(e), e['w']))
    top_spoken = {e['id'] for e in beg[:o.spoken] if f(e) > 0}
    seen_a = set()
    for e in D:
        if not content(e): continue
        g = nk(e)
        if g and g[0] == 'A' and (e['w'], e['pos']) not in seen_a and e['lv'] in ('초급', '중급', '고급', '없음', ''):
            # one entry per NIKL word: the dictionary's most basic homonym of it
            level[e['id']] = 1
    # keep only the lowest-graded homonym for each NIKL grade-A word
    rankv = {'초급': 0, '중급': 1, '고급': 2, '없음': 3, '': 4}
    best = {}
    for e in D:
        if level.get(e['id']) == 1:
            k = (e['w'], e['pos'])
            if k not in best or (rankv[e['lv']], -f(e)) < (rankv[best[k]['lv']], -f(best[k])): best[k] = e
    for e in D:
        if level.get(e['id']) == 1 and best[(e['w'], e['pos'])] is not e: del level[e['id']]
    for e in beg:
        if e['id'] in top_spoken: level[e['id']] = 1
        elif e['id'] not in level: level[e['id']] = 2
    mid = sorted([e for e in D if e['lv'] == '중급' and content(e) and e['id'] not in level],
                 key=lambda e: (0 if (nk(e) or ('',))[0] in ('A', 'B') else 1, -f(e), e['w']))
    for i, e in enumerate(mid): level[e['id']] = 3 if i < (len(mid) + 1) // 2 else 4
    adv = sorted([e for e in D if e['lv'] == '고급' and content(e) and e['id'] not in level], key=lambda e: (0 if nk(e) else 1, -f(e), e['w']))
    for i, e in enumerate(adv): level[e['id']] = 5 if i < (len(adv) + 1) // 2 else 6
    # Starter: 150 grade-A words that are both common in speech and early in NIKL's ranking
    srank = {e['id']: i + 1 for i, e in enumerate(sorted([e for e in D if f(e) > 0], key=lambda e: -f(e)))}
    cand = [e for e in D if level.get(e['id']) == 1 and nk(e) and nk(e)[0] == 'A']
    cand.sort(key=lambda e: (srank.get(e['id'], 60000) * nk(e)[1]) ** 0.5)
    starter, seen = [], set()
    for e in cand:
        if e['w'] in seen: continue
        seen.add(e['w']); starter.append(e)
        if len(starter) >= o.starter: break
    starter_ids = {e['id'] for e in starter}

    # ---- romanization from the page's own engine (hangul.js), so build and page agree ----
    hg = os.path.join(o.out, 'hangul.js')
    allw = sorted({e['w'] for e in D})
    js = ("const HG=require(process.argv[1]);let s='';process.stdin.on('data',d=>s+=d).on('end',()=>{"
          "const ws=JSON.parse(s);process.stdout.write(JSON.stringify(ws.map(w=>HG.rom(w.replace(/[-^]/g,'')))));});")
    rom = dict(zip(allw, json.loads(subprocess.run(['node', '-e', js, os.path.abspath(hg)], input=json.dumps(allw, ensure_ascii=False),
                                                   capture_output=True, text=True, check=True).stdout)))

    # ---- dict.json: one row per entry, details in shards ----
    rows, shards = [], defaultdict(dict)
    rank = {}
    for i, e in enumerate(sorted([e for e in D if f(e) > 0], key=lambda e: -f(e))):
        rank.setdefault((e['w'], e['pos']), i + 1)
    for e in D:
        lv = level.get(e['id'], 7)
        u = UNIT.get(e['unit'], 0)
        if e['pos'] in ('조사', '어미') or u == 4: lv = -1      # grammar: particles, endings, patterns
        elif u in (2, 3): lv = 8                                 # idioms and proverbs
        en = next((s.get('en') for s in e['s'] if s.get('en') and s.get('en') != '(no equivalent expression)'), '') or ''
        if re.fullmatch(r"[-a-z' ]+", en) and e['pos'] in ('조사', '어미'):
            en = ''   # the dictionary gives particles and endings only a romanization in place of a meaning
        said = (e['pr'][0] if e['pr'] and e['pr'][0] else '').replace('ː', '')
        rows.append([e['id'], e['w'], e['h'], POS.index(e['pos']) if e['pos'] in POS else 15, lv, en, e['o'], said,
                     rank.get((e['w'], e['pos']), 0), rom.get(e['w'], ''), 1 if e['id'] in starter_ids else 0])
        shards[e['id'] % 64][e['id']] = {'s': [[s.get('en', ''), s.get('end', ''), s['ko'], s.get('ex', [])[:2]] for s in e['s']],
                                         'pr': [p.replace('ː', '') for p in e['pr'] if p], 'cat': e['cat'], 'u': e['unit'],
                                         'f': round(f(e), 2)}
    data = os.path.join(o.out, 'data'); os.makedirs(os.path.join(data, 'detail'), exist_ok=True)
    json.dump({'cols': ['id', 'word', 'homonym', 'pos', 'level', 'en', 'origin', 'said', 'rank', 'rom', 'starter'], 'pos': POS_EN,
               'e': rows}, open(os.path.join(data, 'dict.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
    for k, v in shards.items():
        json.dump(v, open(os.path.join(data, 'detail', f'{k:02d}.json'), 'w'), ensure_ascii=False, separators=(',', ':'))

    # ---- hanja.json: every character that appears in an origin ----
    hun = defaultdict(list)
    for line in open(o.hanja, encoding='utf-8'):
        if line.startswith('#'): continue
        p = line.rstrip('\n').split(':')
        if len(p) >= 3 and len(p[1]) == 1 and p[2]:
            hun[p[1]].append(p[2])
    ce = {}
    for line in open(o.cedict, encoding='utf-8'):
        if line.startswith('#'): continue
        m = re.match(r'(\S+) (\S+) \[([^\]]+)\] /(.+)/', line)
        if not m or len(m.group(1)) != 1: continue
        t, s, py, en = m.groups()
        en = [x for x in en.split('/') if not x.startswith(('variant of', 'old variant', 'surname ', 'CL:', 'see '))]
        if not en: continue
        r = ce.setdefault(t, [s, []])
        if len(r[1]) < 3: r[1].append([py, '; '.join(en[:3])])
    chars = sorted({c for e in D for c in (e['o'] or '') if '\u3400' <= c <= '\u9fff' or '\uf900' <= c <= '\ufaff'})
    H = {}
    for c in chars:
        h = [x for x in hun.get(c, []) if not x.startswith('(')]
        c_ = ce.get(c, [c, []])
        H[c] = [', '.join(h[0].split(', ')[:2]) if h else '', c_[0], c_[1]]   # Korean meaning + sound, simplified form, [pinyin, English] readings
    json.dump(H, open(os.path.join(data, 'hanja.json'), 'w'), ensure_ascii=False, separators=(',', ':'))

    # ---- word lists for the story check (cumulative by level) ----
    wl = os.path.join(o.out, '..', 'wordlists'); os.makedirs(wl, exist_ok=True)
    with open(os.path.join(wl, 'starter.txt'), 'w') as fh:
        fh.write('# Starter: 150 NIKL grade-A words, ranked by spoken frequency (OpenSubtitles) and NIKL rank together\n')
        for e in starter: fh.write(f"{e['w']}\t{e['pos']}\t{e['id']}\n")
    for n in range(1, 7):
        with open(os.path.join(wl, f'topik{n}.txt'), 'w') as fh:
            fh.write(f'# TOPIK-aligned level {n} (our own band from the Basic Korean Dictionary grades, NIKL 2003 grades and spoken frequency)\n')
            for e in D:
                if level.get(e['id']) == n: fh.write(f"{e['w']}\t{e['pos']}\t{e['id']}\n")
    from collections import Counter
    print('entries', len(rows), 'levels', sorted(Counter(r[4] for r in rows).items()), 'starter', len(starter), 'hanja', len(H))

if __name__ == '__main__':
    main()
