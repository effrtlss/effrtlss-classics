"""strokes.py DATA_DIR OUT_DIR : copy the stroke-order data for every character in the chengyu.

DATA_DIR is the unpacked folder ("package/") of the npm package hanzi-writer-data (2.0.1), made from
Make Me a Hanzi (Arphic Public License; keep ARPHICPL.TXT beside the files).
Get it with:  npm pack hanzi-writer-data@2.0.1  and unpack the .tgz.
Each file is trimmed to what Hanzi Writer needs (strokes, medians, radStrokes when present)."""
import json, os, sys
src, out = sys.argv[1], sys.argv[2]
here = os.path.dirname(os.path.abspath(__file__))
entries = json.load(open(os.path.join(here, '..', '..', 'chengyu', 'chengyu.json')))['entries']
chars = sorted({c for e in entries for c in e['zh'] if '\u4e00' <= c <= '\u9fff'})
missing = []
for c in chars:
    p = os.path.join(src, c + '.json')
    if not os.path.exists(p): missing.append(c); continue
    d = json.load(open(p))
    keep = {k: d[k] for k in ('strokes', 'medians', 'radStrokes') if k in d}
    with open(os.path.join(out, c + '.json'), 'w') as f: json.dump(keep, f, ensure_ascii=False, separators=(',', ':'))
print(f'{len(chars) - len(missing)} characters written; no data for: {"".join(missing) or "none"}')
