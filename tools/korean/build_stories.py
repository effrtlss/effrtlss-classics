#!/usr/bin/env python3
"""effrtlss / korean: build the stories.
Usage: python3 -I build_stories.py STORIES_RAW_DIR WEB_DIR
Each story spec (stories-raw/<id>.json) gives the Korean, an English line and a gloss for every written word.
The build splits each word with Kiwi (Apache-2.0) into its dictionary word and its particles and endings, links the
dictionary word to the Basic Korean Dictionary entry (data/dict.json), names each ending from grammar.js, adds the
spoken form and Revised Romanization from hangul.js, and checks every dictionary word against the story's level:
Starter stories use only the Starter 150; TOPIK 1 stories use Starter + TOPIK 1. Names and listed exceptions pass.
A story that fails the check stops the build (set "vocabCheck": "report" to warn instead)."""
import json, os, re, subprocess, sys
from kiwipiepy import Kiwi

TAGPOS = {'VCN': '형용사', 'NNG': '명사', 'NNP': '명사', 'NNB': '의존 명사', 'NP': '대명사', 'NR': '수사', 'VV': '동사', 'VA': '형용사',
          'MAG': '부사', 'MAJ': '부사', 'MM': '관형사', 'IC': '감탄사', 'XR': '명사'}
POS = ['명사', '대명사', '수사', '동사', '형용사', '부사', '관형사', '감탄사', '조사', '어미', '접사', '의존 명사', '보조 동사', '보조 형용사', '품사 없음', '']
LEVEL = {'Starter': 0, 'TOPIK 1': 1, 'TOPIK 2': 2}
LEAD, TRAIL = re.compile(r'^[“"‘\'(《]+'), re.compile(r'[.,!?…”"’\')》~]+$')

NAMETAIL = {'': [], '는': [('는', 'JX')], '은': [('은', 'JX')], '가': [('가', 'JKS')], '이': [('이', 'JKS')], '를': [('를', 'JKO')], '을': [('을', 'JKO')],
            '도': [('도', 'JX')], '의': [('의', 'JKG')], '하고': [('하고', 'JKB')], '한테': [('한테', 'JKB')], '에게': [('에게', 'JKB')], '야': [('야', 'JKV')],
            '아': [('아', 'JKV')], '예요': [('이', 'VCP'), ('에요', 'EF')], '이에요': [('이', 'VCP'), ('에요', 'EF')], '만': [('만', 'JX')], '랑': [('랑', 'JKB')],
            '이랑': [('이랑', 'JKB')], '씨': [('씨', 'NNB')], '네': [('네', 'XSN')], '처럼': [('처럼', 'JKB')], '보다': [('보다', 'JKB')]}
JAMO = str.maketrans({'ᆫ': 'ㄴ', 'ᆯ': 'ㄹ', 'ᆸ': 'ㅂ', 'ᆷ': 'ㅁ', 'ᆼ': 'ㅇ', 'ᆻ': 'ㅆ'})
def grammar_key(toks, i):
    t = toks[i]; tag = t.tag.split('-')[0]; f = t.form.translate(JAMO)
    nxt = toks[i + 1] if i + 1 < len(toks) else None
    nf, nt = (nxt.form, nxt.tag.split('-')[0]) if nxt else ('', '')
    if tag == 'JX':
        return {'은': 'topic', '는': 'topic', 'ㄴ': 'topic', '도': 'also', '만': 'man', '부터': 'buteo', '까지': 'kkaji', '요': 'polite'}.get(f, 'ending')
    if tag == 'JKS': return 'subj'
    if tag == 'JKO': return 'obj'
    if tag == 'JKG': return 'poss'
    if tag == 'JKV': return 'voc'
    if tag == 'JKQ': return 'quote'
    if tag in ('JKB', 'JC'):
        return {'에': 'e_at', '에서': 'eseo', '한테': 'hante', '에게': 'hante', '한테서': 'hante', '께': 'hante', '으로': 'ro', '로': 'ro',
                '하고': 'with', '랑': 'with', '이랑': 'with', '와': 'with', '과': 'with', '보다': 'boda'}.get(f, 'ending')
    if tag == 'VCP': return 'cop'
    if tag == 'EP':
        return 'past' if f in ('었', '았', '였', 'ㅆ', '어ㅆ', '아ㅆ') else 'hon' if f in ('시', '으시', '세') else 'will' if f == '겠' else 'ending'
    if tag == 'EF':
        if f in ('어요', '아요', '에요', '요', '여요', '세요', '으세요', '예요', '이에요', '래요'): return 'polite'
        if f in ('습니다', 'ㅂ니다', '습니까', 'ㅂ니까', '읍니다'): return 'formal'
        if f in ('네요',): return 'neyo'
        if f in ('죠', '지요'): return 'jiyo'
        if f in ('ㄹ까요', '을까요'): return 'shall'
        if f in ('어', '아', '야', '지', '여'): return 'casual'
        return 'ending'
    if tag == 'EC' and f in ('어요', '아요', '여요', '에요', '세요'): return 'polite'   # Kiwi sometimes tags a final 어요 as EC
    if tag == 'EC':
        if f == '고' and nt == 'VX' and nf == '싶': return 'want'
        if f == '지' and nt == 'VX' and nf == '않': return 'neg'
        if f == '지' and nt == 'VX' and nf == '말': return 'dont'
        if f in ('어', '아', '여') and nt == 'VX' and nf in ('보', '주', '드리'): return 'try' if nf == '보' else 'give'
        if f in ('어야', '아야', '여야'): return 'eoya'
        return {'고': 'go', '어서': 'so', '아서': 'so', '여서': 'so', '지만': 'but', '러': 'purpose', '으러': 'purpose', '니까': 'because',
                '으니까': 'because', '는데': 'neunde', '은데': 'neunde', 'ㄴ데': 'neunde', '게': 'ge', '다고': 'quote', '라고': 'quote'}.get(f, 'ending')
    if tag == 'ETM':
        if f in ('ㄹ', '을') and nf == '거' and nt == 'NNB': return 'fut'
        return 'mod'
    if tag == 'ETN': return 'gi'
    if tag in ('XSV', 'XSA'): return 'ha' if f == '하' else 'doe' if f == '되' else 'ending'
    if tag == 'XSN': return {'들': 'deul', '님': 'nim'}.get(f, 'ending')
    if tag == 'VX': return {'싶': 'want', '않': 'neg', '보': 'try', '주': 'give', '드리': 'give', '말': 'dont'}.get(f, 'ending')
    return None

def main(raw, web):
    D = json.load(open(os.path.join(web, 'data', 'dict.json')))
    by = {}
    for r in D['e']:
        by.setdefault(r[1], []).append(r)
    kiwi = Kiwi()
    specs = [json.load(open(os.path.join(raw, f))) for f in sorted(os.listdir(raw)) if f.endswith('.json')]
    specs.sort(key=lambda s: (LEVEL.get(s['level'], 9), s.get('order', 0), s['id']))
    words_all = []
    for s in specs:
        for sen in s['sentences']:
            for w in sen['ko'].split():
                words_all.append(TRAIL.sub('', LEAD.sub('', w)))
    js = ("const HG=require(process.argv[1]);let s='';process.stdin.on('data',d=>s+=d).on('end',()=>{const ws=JSON.parse(s);"
          "process.stdout.write(JSON.stringify(ws.map(w=>{const p=HG.pronounce(w);return [HG.rom(w),p.said,p.rules];})))});")
    pr = json.loads(subprocess.run(['node', '-e', js, os.path.abspath(os.path.join(web, 'hangul.js'))], input=json.dumps(words_all, ensure_ascii=False),
                                   capture_output=True, text=True, check=True).stdout)
    prmap = dict(zip(words_all, pr))
    gram = open(os.path.join(web, 'grammar.js'), encoding='utf-8').read()
    glv = {k: int(v) for k, v in re.findall(r'^\s*(\w+):\s*\{[^\n]*?lv:\s*(\d)', gram, re.M)}
    out_dir = os.path.join(web, 'stories'); os.makedirs(out_dir, exist_ok=True)
    index, failed = [], []

    def allowed(lemma, pos, ceiling):
        c = [r for r in by.get(lemma, []) if POS[r[3]] == pos or (pos == '동사' and POS[r[3]] in ('보조 동사', '형용사')) or (pos == '형용사' and POS[r[3]] in ('보조 형용사', '동사'))]
        return any((r[10] if ceiling == 0 else (r[10] or 0 < r[4] <= ceiling)) for r in c)

    def pick(lemma, pos, ceiling, override):
        if lemma in override: return next((r for r in by.get(lemma, []) if r[0] == override[lemma]), None)
        c = [r for r in by.get(lemma, []) if POS[r[3]] == pos or (pos == '동사' and POS[r[3]] == '보조 동사') or (pos == '형용사' and POS[r[3]] in ('보조 형용사', '동사'))]
        if not c: c = by.get(lemma, [])
        if not c: return None
        key = lambda r: (0 if (r[10] and ceiling == 0) else 1, r[4] if r[4] > 0 else 9, -1 if r[8] else 0, r[8] or 10 ** 9)
        return sorted(c, key=key)[0]

    for s in specs:
        ceiling = LEVEL[s['level']]
        names = set(s.get('names', {}).keys()); exc = set(s.get('exceptions', [])); override = s.get('pick', {})
        problems, gproblems, vocab = [], [], []
        sentences = []
        for si, sen in enumerate(s['sentences']):
            raw_words = sen['ko'].split()
            gl = sen.get('g', [])
            if len(gl) != len(raw_words):
                problems.append(f"sentence {si + 1}: {len(raw_words)} words but {len(gl)} glosses"); gl = (gl + [''] * len(raw_words))[:len(raw_words)]
            toks_out = []
            for wi, rw in enumerate(raw_words):
                lead = LEAD.match(rw); lead = lead.group(0) if lead else ''
                core = LEAD.sub('', rw); trail = TRAIL.search(core); trail = trail.group(0) if trail else ''
                z = TRAIL.sub('', core)
                nm = next((n for n in sorted(names, key=len, reverse=True) if z.startswith(n) and z[len(n):] in NAMETAIL), None)
                if z not in s.get('forms', {}) and nm:   # a name plus a particle: keep the name whole (Kiwi reads 지우는 as the verb 지우다)
                    class T:
                        def __init__(self, f, t): self.form, self.tag = f, t
                    toks = [T(nm, 'NNP')] + [T(f, t) for f, t in NAMETAIL[z[len(nm):]]]
                elif z in s.get('forms', {}):   # the spec's own split where Kiwi guesses wrong (한 시간: 한 is 'one', not 하 + ㄴ)
                    class T:
                        def __init__(self, f, t): self.form, self.tag = f, t
                    toks = [T(f, t) for f, t in s['forms'][z]]
                else:
                    toks = kiwi.tokenize(z)
                m, i = [], 0
                while i < len(toks):
                    t = toks[i]; tag = t.tag.split('-')[0]
                    nxt = toks[i + 1] if i + 1 < len(toks) else None
                    if tag in ('NNG', 'XR') and nxt and nxt.tag.split('-')[0] in ('XSV', 'XSA') and nxt.form in ('하', '되'):
                        lemma = t.form + nxt.form + '다'; pos = '동사' if nxt.tag.startswith('XSV') else '형용사'
                        r = pick(lemma, pos, ceiling, override) or pick(lemma, '형용사' if pos == '동사' else '동사', ceiling, override)
                        base = pick(t.form, '명사', ceiling, override)
                        m.append([t.form + nxt.form, 'V', r[0] if r else (base[0] if base else 0), '', lemma])
                        if not (allowed(lemma, pos, ceiling) or allowed(t.form, '명사', ceiling)) and lemma not in exc and t.form not in exc:
                            problems.append(f"{lemma} ({'level ' + str(r[4]) if r else 'not in dictionary'})")
                        vocab.append(r[0] if r else (base[0] if base else 0))
                        i += 2; continue
                    if tag in TAGPOS:
                        lemma = t.form + ('다' if tag in ('VV', 'VA', 'VCN') else '')
                        if tag == 'NNP' and t.form in names:
                            m.append([t.form, 'N', 0, '', t.form]); i += 1; continue
                        r = pick(lemma, TAGPOS[tag], ceiling, override)
                        m.append([t.form, tag[0] if tag[0] in 'NV' else tag, r[0] if r else 0, '', lemma])
                        ok = allowed(lemma, TAGPOS[tag], ceiling)
                        if not ok and lemma not in exc:
                            problems.append(f"{lemma}/{tag} ({'level ' + str(r[4]) if r else 'not in dictionary'})")
                        if r: vocab.append(r[0])
                    elif tag in ('SN', 'SL', 'SH', 'SW', 'SF', 'SP', 'SS', 'SE', 'SO'):
                        m.append([t.form, tag, 0, '', t.form])
                    else:
                        g = grammar_key(toks, i) or 'ending'
                        if glv.get(g, 2) > ceiling and g not in s.get('grammarOk', []):
                            gproblems.append(f"{t.form}/{t.tag} = {g} (lv {glv.get(g)})")
                        m.append([t.form, tag, 0, g, t.form])
                    i += 1
                rom, said, rules = prmap.get(z, ['', z, []])
                tok = {'z': z, 'r': rom, 'g': gl[wi], 'm': m}
                if said != z: tok['s'] = said
                if rules: tok['ru'] = rules
                if lead: tok['l'] = lead
                if trail: tok['p'] = trail
                if z in s.get('key', []): tok['k'] = 1
                toks_out.append(tok)
            sentences.append({'en': sen['en'], 't': toks_out})
        rep = {'id': s['id'], 'problems': sorted(set(problems)), 'grammar': sorted(set(gproblems))}
        if rep['problems'] or rep['grammar']:
            print(json.dumps(rep, ensure_ascii=False))
            if rep['problems'] and s.get('vocabCheck') != 'report':
                failed.append(s['id'])
        words = len([t for x in sentences for t in x['t']])
        story = {k: s[k] for k in ('id', 'title', 'en', 'level', 'track', 'summary', 'surprise', 'minutes') if k in s}
        story.update({'sentences': sentences, 'names': s.get('names', {}), 'quizPool': s.get('quizPool', []), 'onList': 0 if rep['problems'] else 100,
                      'vocab': sorted(set(v for v in vocab if v)), 'words': words})
        json.dump(story, open(os.path.join(out_dir, s['id'] + '.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
        index.append({k: story[k] for k in ('id', 'title', 'en', 'level', 'track', 'summary', 'minutes', 'onList', 'words') if k in story} |
                     {'vocab': story['vocab'], 'blocks': sum(len(re.findall('[가-힣]', t['z'])) for x in sentences for t in x['t'])})
    json.dump(index, open(os.path.join(out_dir, 'index.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
    print(len(index), 'stories;', 'FAILED: ' + ', '.join(failed) if failed else 'all on their lists')
    if failed: sys.exit(1)

if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
