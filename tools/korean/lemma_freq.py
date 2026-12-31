#!/usr/bin/env python3
"""Spoken lemma frequency from FrequencyWords ko_full.txt (OpenSubtitles 2018, CC BY-SA 4.0).
Each subtitle word form is split with Kiwi (Apache-2.0); counts are summed per dictionary form and part of speech.
Usage: python3 -I lemma_freq.py ko_full.txt OUT.tsv [TOPN]"""
import sys
from collections import Counter
from kiwipiepy import Kiwi
TAGPOS = {'NNG': '명사', 'NNP': '명사', 'NNB': '의존 명사', 'NP': '대명사', 'NR': '수사', 'VV': '동사', 'VA': '형용사',
          'VX': '보조', 'VCN': '형용사', 'MAG': '부사', 'MAJ': '부사', 'MM': '관형사', 'IC': '감탄사', 'XR': '어근'}
def main(src, out, topn):
    rows = []
    for i, line in enumerate(open(src, encoding='utf-8')):
        if i >= topn: break
        w, n = line.rstrip('\n').rsplit(' ', 1)
        rows.append((w, int(n)))
    kiwi = Kiwi()
    c = Counter(); total = sum(n for _, n in rows)
    for (w, n), toks in zip(rows, kiwi.tokenize([w for w, _ in rows])):
        toks = list(toks)
        for i, t in enumerate(toks):
            tag = t.tag.split('-')[0]   # VV-I, VA-R ... = irregular stems
            nxt = toks[i + 1].tag.split('-')[0] if i + 1 < len(toks) else ''
            if tag in ('NNG', 'XR') and nxt in ('XSV', 'XSA') and toks[i + 1].form in ('하', '되', '시키', '스럽', '롭'):
                c[(t.form + toks[i + 1].form + '다', '동사' if nxt == 'XSV' else '형용사')] += n   # 공부 + 하 = 공부하다
                if tag == 'XR': continue
            if tag in TAGPOS:
                form = t.form + ('다' if tag in ('VV', 'VA', 'VX') else '')
                if tag == 'VCN': form = '아니다'
                c[(form, TAGPOS[tag])] += n
    with open(out, 'w', encoding='utf-8') as f:
        f.write(f'# lemma\tpos\tcount\tper_million (of {total} subtitle words in the top {topn} forms)\n')
        for (form, pos), n in c.most_common():
            f.write(f'{form}\t{pos}\t{n}\t{n / total * 1e6:.2f}\n')
    print(len(c), 'lemmas')
if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2], int(sys.argv[3]) if len(sys.argv) > 3 else 200000)
