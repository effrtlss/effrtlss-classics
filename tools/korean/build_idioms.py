"""Sort the dictionary's idioms into 사자성어, 속담 and 관용어 for the Dictionary filters -> web/data/idioms.json.
속담 and 관용어: the Basic Korean Dictionary's own unit field (속담 = proverb, 관용구 = idiomatic phrase).
사자성어: a single word of four syllables whose Hanja origin is four characters AND either CC-CEDICT lists it as an
idiom (its definition has "(idiom)", Korean variant characters such as 晩 and 爲 mapped to their Chinese forms) or the
dictionary's own Korean definition explains it by its literal picture ("…다는 뜻으로"), the way it defines sayings.
So a long Sino-Korean noun such as 고등학교 is not counted, and any 사자성어 neither source marks is left out rather
than guessed. Each one carries its simplified form (for effrtlss / mandarin)
whether Explore Chengyu (effrtlss.one/chengyu/) has a page for it, and whether CC-CEDICT has it as a Chinese idiom.
usage: python3 -I tools/build_idioms.py web/data CEDICT.txt CHENGYU_MASTER.json"""
import json, re, sys, glob
data, cedict, master = sys.argv[1:4]
D = json.load(open(f'{data}/dict.json')); C = D['cols']; ci = {c: i for i, c in enumerate(C)}
H = json.load(open(f'{data}/hanja.json'))
units, DET = {}, {}
for f in glob.glob(f'{data}/detail/*.json'):
    for k, v in json.load(open(f)).items():
        if isinstance(v, dict):
            DET[int(k)] = v
            if v.get('u'): units[int(k)] = v['u']
idiom = {}
for line in open(cedict, encoding='utf-8'):
    if line.startswith('#'): continue
    m = re.match(r'(\S+) (\S+) \[[^\]]*\] /(.*)/', line)
    if m and '(idiom)' in m.group(3): idiom[m.group(1)] = m.group(2); idiom[m.group(2)] = m.group(2)
cy = {re.sub(r'[^\u4e00-\u9fff]', '', r['chengyu']) for r in json.load(open(master))}
VAR = str.maketrans({'晩': '晚', '爲': '為', '靑': '青', '敎': '教', '眞': '真', '僞': '偽', '卽': '即', '旣': '既', '黃': '黃', '値': '值', '溫': '溫', '步': '步', '淸': '清', '情': '情', '强': '強', '兎': '兔', '鬪': '鬥', '戶': '戶', '說': '說', '者': '者', '都': '都', '每': '每', '海': '海', '虛': '虛', '曾': '曾', '揷': '插', '尙': '尚', '頰': '頰', '冷': '冷', '狀': '狀'})
HAN = re.compile(r'^[\u4e00-\u9fff\uf900-\ufaff]{4}$')
sok, gwan, saja = [], [], {}
for r in D['e']:
    i, w, o = r[ci['id']], r[ci['word']], r[ci['origin']]
    u = units.get(i, '')
    if u == '속담': sok.append(i)
    elif u == '관용구': gwan.append(i)
    elif u == '단어' and len(w) == 4 and re.fullmatch(r'[가-힣]{4}', w) and HAN.match(o or ''):
        o2 = o.translate(VAR)
        simp = ''.join((H.get(c) or [None, c])[1] or c for c in o2)
        hit = idiom.get(o2) or idiom.get(simp)
        det = DET.get(i) or {}
        ko = det['s'][0][2] if det.get('s') else ''
        if hit or '뜻으로' in ko: saja[i] = [hit or simp, 1 if (hit or simp) in cy else 0, 1 if hit else 0]
json.dump({'sok': sok, 'gwan': gwan, 'saja': saja}, open(f'{data}/idioms.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print('속담', len(sok), '관용어', len(gwan), '사자성어', len(saja), 'in Explore Chengyu', sum(v[1] for v in saja.values()))
