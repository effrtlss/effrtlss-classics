"""Pack into each story file the dictionary rows, senses, Hanja and 'Also in' lists its words need, so the Word
Inspector opens at once on a phone without loading the 4.7 MB dictionary. Run after build_stories.py.
usage: python3 -I tools/story_pack.py web"""
import json, re, sys, glob
web = sys.argv[1]
D = json.load(open(f'{web}/data/dict.json')); rows = {r[0]: r for r in D['e']}
H = json.load(open(f'{web}/data/hanja.json'))
det = {}
for f in glob.glob(f'{web}/data/detail/*.json'):
    for k, v in json.load(open(f)).items(): det[int(k)] = v
HAN = re.compile(r'[\u3400-\u9fff\uf900-\ufaff]')
lvo = lambda r: (0 if r[10] else r[4])
cands = [r for r in D['e'] if r[6] and 0 <= r[4] <= 6]
def kin(c):
    ks = sorted((r for r in cands if c in r[6]), key=lambda r: (lvo(r), r[8] or 9e9))[:9]
    return [r[0] for r in ks]
for f in sorted(glob.glob(f'{web}/stories/*-0*.json')):
    s = json.load(open(f))
    ids = {m[2] for sen in s['sentences'] for t in sen['t'] for m in t['m'] if m[2]} | set(s.get('vocab', []))
    hj, kn = {}, {}
    for i in list(ids):
        for c in HAN.findall(rows[i][6] or ''):
            if c not in hj: hj[c] = H.get(c) or ['', c, []]; kn[c] = kin(c)
    allids = ids | {k for v in kn.values() for k in v}
    s['pack'] = {'cols': D['cols'], 'rows': [rows[i] for i in sorted(allids)],
                 'det': {str(i): {**det[i], 's': [x[:3] + [x[3][:1]] if len(x) > 3 else x for x in det[i].get('s', [])[:4]]} for i in sorted(ids) if i in det},
                 'hj': hj, 'kin': kn}
    json.dump(s, open(f, 'w'), ensure_ascii=False, separators=(',', ':'))
    print(f.split('/')[-1], len(allids), 'words', len(hj), 'hanja')
