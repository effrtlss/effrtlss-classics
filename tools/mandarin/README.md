# effrtlss / mandarin: build tools

The reader at `/mandarin/` is plain files. These scripts make its data from our stories and word lists and from outside sources that are not kept here (they are large; where to get each is below).

## What is ours (kept here)

- `stories-raw/`: the stories (Starter, HSK 1 and serial chapters), with quizzes and key words.
- `wordlists/hsk30-2025/`: the HSK 3.0 word lists (syllabus of November 2025) and `level-starter.txt`, the 170 most common HSK 1 words by the Shiberu list.
- `wordlists/hsk30-2025-writing/raw.txt`: the 1,200 handwriting characters (书写字) of the same syllabus, by level.
- `examples.tsv` (one sentence per HSK 1 word) and `write-examples.tsv` (exam-style sentences for the HSK 1–2 and HSK 3 handwriting characters; a fourth column fixes a reading the tools get wrong).
- `parts-fix.json`: our corrections to character parts.

## Outside sources (fetch before a rebuild)

| Option | Source | Licence |
|---|---|---|
| `--mmah` | Make Me a Hanzi `dictionary.txt` | LGPL |
| `--strokes` | hanzi-writer-data 2.0.1 package folder | Arphic Public License |
| `--ids` | cjkvi-ids `ids.txt` (CHISE IDS) | GPLv2 |
| `--dict` | bezlant/hsk-3-vocabulary `hsk-3.0-vocabulary.json` | (word list from the syllabus) |
| `--chengyu` | `tools/chengyu/` output `chengyu.json` | ours |
| `--cedict` | CC-CEDICT `cedict_ts.u8` | CC BY-SA 4.0 |
| `--written-chars`, `--written-words` | Wattsy2020/hanzi-frequency TSVs | CC0 |
| `--spoken` | hermitdave/FrequencyWords `content/2018/zh_cn/zh_cn_full.txt` | CC BY-SA 4.0 |
| `--overall` | Shiberu `zh-frequency-2026.tsv` (shiberu.app/chinese-frequency-list) | CC BY-SA 4.0 |

Python 3 and pypinyin (`pip install pypinyin`) for the example sentences' pinyin.

## Rebuild

    python3 -I tools/mandarin/build.py tools/mandarin/stories-raw OUT --mmah MMAH/dictionary.txt --strokes HWD/package --chengyu chengyu/chengyu.json --url ../index.html --lists tools/mandarin/wordlists/hsk30-2025 --dict hsk-3.0-vocabulary.json --ids ids.txt --writing tools/mandarin/wordlists/hsk30-2025-writing/raw.txt
    python3 -I tools/mandarin/build_detail.py OUT --cedict cedict.txt --written-chars hanzi-frequency.tsv --written-words word-frequency.tsv --spoken zh_cn_full.txt --examples tools/mandarin/examples.tsv --overall zh-frequency-2026.tsv --writing tools/mandarin/wordlists/hsk30-2025-writing/raw.txt --write-examples tools/mandarin/write-examples.tsv --chengyu chengyu/chengyu.json

Then copy `OUT/data`, `OUT/stories`, `OUT/strokes`, `OUT/parts.json` and `OUT/words.json` into `mandarin/`, and raise the `?v=` numbers in `mandarin/index.html` if the scripts or styles changed. build.py stops if any story uses a word off its level's list.
