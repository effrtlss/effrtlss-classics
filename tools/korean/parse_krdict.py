#!/usr/bin/env python3
"""Parse the Basic Korean Dictionary (krdict, NIKL, CC BY-SA 2.0 KR) LMF XML into one JSON list.
Usage: python3 -I parse_krdict.py XML_DIR OUT.json
Keeps: id, word, homonym, part of speech, pronunciation(s), level, origin (hanja/loan), semantic category,
senses with Korean definition, English lemma + definition, and up to 3 example sentences (krdict's own).
Sound/picture URLs are dropped (media files are not under the open licence)."""
import sys, os, re, io, json, xml.etree.ElementTree as ET
CTRL = re.compile(r'[\x00-\x08\x0b\x0c\x0e-\x1f]')

def feats(el):
    d = {}
    for f in el.findall('feat'):
        d.setdefault(f.get('att'), []).append(f.get('val'))
    return d

def main(src, out):
    entries = []
    for fn in sorted(os.listdir(src)):
        if not fn.endswith('.xml'):
            continue
        text = CTRL.sub('', open(os.path.join(src, fn), encoding='utf-8').read())  # a few entries carry stray control characters
        for _, el in ET.iterparse(io.BytesIO(text.encode('utf-8'))):
            if el.tag != 'LexicalEntry':
                continue
            f = feats(el)
            lem = el.find('Lemma')
            lf = feats(lem) if lem is not None else {}
            e = {'id': int(el.get('val')), 'w': (lf.get('writtenForm') or [''])[0],
                 'h': int((f.get('homonym_number') or ['0'])[0] or 0),
                 'unit': (f.get('lexicalUnit') or [''])[0], 'pos': (f.get('partOfSpeech') or [''])[0],
                 'lv': (f.get('vocabularyLevel') or [''])[0], 'o': (f.get('origin') or [''])[0],
                 'cat': (f.get('semanticCategory') or [''])[0]}
            prons = []
            for wf in el.findall('WordForm'):
                g = feats(wf)
                if (g.get('type') or [''])[0] == '발음':
                    prons += g.get('pronunciation', [])
            e['pr'] = prons
            forms = []
            for wf in el.findall('WordForm'):
                g = feats(wf)
                if (g.get('type') or [''])[0] in ('활용', '준말'):
                    forms += g.get('writtenForm', [])
            if forms:
                e['forms'] = forms
            senses = []
            for s in el.findall('Sense'):
                g = feats(s)
                sn = {'ko': (g.get('definition') or [''])[0]}
                for eq in s.findall('Equivalent'):
                    q = feats(eq)
                    if (q.get('language') or [''])[0] == '영어':
                        sn['en'] = (q.get('lemma') or [''])[0]
                        sn['end'] = (q.get('definition') or [''])[0]
                ex = []
                for se in s.findall('SenseExample'):
                    q = feats(se)
                    if (q.get('type') or [''])[0] == '문장':
                        ex += q.get('example', [])
                if ex:
                    sn['ex'] = ex[:3]
                senses.append(sn)
            e['s'] = senses
            entries.append(e)
            el.clear()
    json.dump(entries, open(out, 'w'), ensure_ascii=False)
    print(len(entries), 'entries')

if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
