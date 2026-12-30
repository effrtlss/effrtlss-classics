Shiberu Chinese (Mandarin) Word Frequency List 2026
===================================================

https://shiberu.app/chinese-frequency-list

The 80,000 most frequent Mandarin Chinese words, most frequent first,
counted by Shiberu with its own word segmenter.

Files
-----

  zh-frequency-2026.tsv         UTF-8, tab-separated, one header row
  zh-frequency-2026.tsv.gz      the same file, gzip-compressed
  zh-frequency-2026-README.txt  this file
  LICENSE-CC-BY-SA-4.0.txt      Creative Commons Attribution-ShareAlike 4.0 legal code

Stable links to the newest version: https://shiberu.app/data/frequency/zh-frequency-latest.tsv
and https://shiberu.app/data/frequency/zh-frequency-latest.tsv.gz

Columns
-------

  rank         1 = most frequent
  lemma        the word as written
  per_million  blended occurrences per million word tokens

How it was made
---------------

Sources (share of the blend):

  - FineWeb-2 (cmn_Hani) (web pages, 17.5%): ODC-By 1.0; Common Crawl terms of use. https://huggingface.co/datasets/HuggingFaceFW/fineweb-2
  - HPLT 2.0 (zho_Hans) (web pages, 17.5%): CC0 1.0 (packaging); the texts belong to their authors. https://huggingface.co/datasets/HPLT/HPLT2.0_cleaned
  - Zhihu answers, Baidu Tieba, Hupu, and the forum pages of the two web crawls (online comments, 25%): ODC-By 1.0 (Zhihu and Tieba collections; the posts stay their authors'); Apache-2.0 (HupuJudge); forum pages as the crawls. https://huggingface.co/datasets/KrisTHL181/zhihu-qa
  - OpenSubtitles v2024 (OPUS, zh_CN) (film and TV subtitles, 25%): OPUS: credit opensubtitles.org and cite Lison & Tiedemann 2016. https://opus.nlpl.eu/OpenSubtitles/corpus/version/OpenSubtitles
  - Chinese Wikipedia (zh-cn) (encyclopedia, 15%): CC BY-SA 4.0. https://zh.wikipedia.org/

Every text was run through Shiberu's Chinese segmenter (jieba with the
CC-CEDICT word list, the same one the Shiberu Reader and browser
extension use), so each key is a word as the Reader cuts it:
我觉得这家饺子很好吃 -> 我 / 觉得 / 这家 / 饺子 / 很 / 好吃.
Words are kept as written (Chinese has no inflection).

Each corpus gives a per-million rate for every word. The blend is a
weighted median: a word's score is the highest rate that corpora holding
at least half of the weight reach, so the written side (web + Wikipedia)
or the informal side (forums + subtitles) can carry a word, but no single
corpus can lift its own oddities. A word must occur in at least two
corpora and at least 3 times. In the web corpora a line repeated across
pages is read once and a word's biggest website counts at most as much
as all its other websites together. per_million is the blended rate.

Mainland Mandarin only: Simplified documents, no .tw/.hk/.mo sites, no
Traditional subtitle files. Kept: names, particles, measure words.
Left out: numbers (一, 二十三, 第一), anything with a digit, punctuation
or another script's letter, words with no Han character (yyds, 666),
gambling spam, Wikipedia copies and dictionary sites in the crawls, and
Traditional spellings whose Simplified spelling ranks 5x higher.

Only counts are published: no text from any source is in these files.

Licence
-------

CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0/); the legal code is in LICENSE-CC-BY-SA-4.0.txt.
You may copy, share and adapt the list for any purpose, including
commercially, as long as you give credit and share what you adapt from
it (for example a list built from this one) under the same licence.
Please credit it as:

  Shiberu Chinese (Mandarin) Word Frequency List 2026 by Shiberu (https://shiberu.app/chinese-frequency-list), licensed under CC BY-SA 4.0.

Source credits (please keep them with redistributed copies):

  - Contains information from FineWeb-2 (Hugging Face), made available under the Open Data Commons Attribution License (ODC-By) v1.0, built from Common Crawl.
  - HPLT 2.0 cleaned web data (High Performance Language Technologies project), packaging released under CC0 1.0, built from the Internet Archive and Common Crawl.
  - Zhihu QA collection (Hugging Face: KrisTHL181/zhihu-qa), answers before 2023, Open Data Commons Attribution License (ODC-By) v1.0 for the database; the posts remain their authors'.
  - Baidu Tieba collection (Hugging Face: KrisTHL181/tieba-sunxiaochuan-ruozhi), Open Data Commons Attribution License (ODC-By) v1.0 for the database; the posts remain their authors'.
  - HupuJudge (Hugging Face: Zhangzhe197/HupuJudge), Apache License 2.0.
  - FineWeb-2 and HPLT 2.0 pages from forum and Q&A sites (see above).
  - OpenSubtitles v2024 from OPUS (http://www.opensubtitles.org/; P. Lison and J. Tiedemann, 2016, "OpenSubtitles2016: Extracting Large Parallel Corpora from Movie and TV Subtitles", LREC 2016).
  - Chinese Wikipedia (Wikimedia dump 20231101.zh, mainland variant, Simplified articles), CC BY-SA 4.0.

The sources are credited as their licences and terms ask. The list holds
statistics about the texts (which words occur and how often), not the texts.

Questions and corrections: support@shiberu.app
