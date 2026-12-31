# effrtlss / korean

The Korean interactive reader, built on effrtlss / mandarin's design and controls, for a day-one learner.
First preview: claude.ai artifact "effrtlss / korean" (Dec 31, 2026). Not live on effrtlss.one yet (waits on Joel's yes).

## What's in it
- Hangul from zero (web/course.js): 10 lessons, each adds letters; practice words use only letters taught so far; build-blocks grid; reading layers (with romanization / Hangul only / listen first); 6-question check (5 right marks a lesson done).
- Stories (stories-raw/*.json → web/stories/): 3 Starter (Starter 150 list) + 5 TOPIK 1 (level-1 list), each with a surprise ending, 100% on list.
- Word Inspector: how it's built (dictionary word + particles/endings with grammar notes), letters (blocks → jamo), how it's said (sound-change rules), Hanja roots (Korean meaning + sound, Chinese form, pinyin, link to effrtlss.one/mandarin/#dict/<char>, other words with the character), dictionary senses.
- Dictionary: the whole Basic Korean Dictionary (56,555 entries incl. idioms and grammar), search by Hangul, romanization or English, level chips.
- Grammar: pattern cards in five groups (sentence order, particles, verb endings, politeness and honorifics, numbers and counters), web/grammar.js; each card lists the story sentences that use it, and a tapped ending in a story opens its card.
- Dictionary idiom filters: 사자성어, 속담, 관용어 (tools/build_idioms.py -> web/data/idioms.json; 속담/관용어 from the dictionary's own unit field, 사자성어 = 4-syllable word with 4-Hanja origin that CC-CEDICT marks "(idiom)" or that the dictionary defines by its literal picture, "…다는 뜻으로"). Seven link to Explore Chengyu and effrtlss / mandarin.
- Cards: Meaning cards and Dictation (hear a word, type it in Hangul; your words or the 150 Starter words; block-by-block feedback, two-step hint). The saved-word list is folded away during review.
- Credits: one Sources & credits page (#credits), linked from a quiet footer.
- Write: stroke order for all 40 letters (web/strokes.js, drawn by us): Watch, Trace, With hints, From memory, with a finish card (letter sound, N of 40, next letter, a word to write). Words: blockStrokes() places the letters in syllable layouts; Starter words (web/data/starter.json) or Word Bank words, same four steps, and a 5-word test.
- Progress: library shows stories read, seals and Hangul lessons; the quiz ends on a finish card (score, seal, try the next mode, next story).
- Cards: Word Bank with spaced review; Copy for Anki (CSV). (Downloads are blocked in the artifact viewer.)
- Audio: Yoonkyung (ElevenLabs, eleven_multilingual_v2) for story sentences, lesson words and grammar examples (web/audio/*.mp3, map in web/data/audio.json, word timings in sources/audio); single dictionary words and anything unrecorded use the device's Korean voice. Speeds incl. word by word, highlighting, Read from here.

## Hash routes (plain names only, artifact rule)
#hangul, #hangul-h1..h10, #stories, #<story id>, #dict, #dict-<entry id>, #write, #write-<1..40 in KSTROKES.ORDER>, #write-word-<dict id>, #write-test, #cards, #grammar, #grammar-<key>, #credits.

## Sources (all free for commercial use)
- Basic Korean Dictionary (한국어기초사전, NIKL), CC BY-SA 2.0 KR. XML of June 2026 from github.com/spellcheck-ko/korean-dict-nikl (krdict/001-011.xml, NIKL's own "사전 전체 내려받기"). Media URLs dropped (not open). Our changed data is shared under the same licence.
- NIKL Korean Learning Vocabulary List (2003), KOGL Type 1: sources/nikl-2003/ (NIKL columns only, from julienshim/combined_korean_vocabulary_list). The TOPIK 2015 public list in that repo is NOT used (licence unclear).
- FrequencyWords ko 2018 (OpenSubtitles), CC BY-SA 4.0; counted per dictionary word with Kiwi.
- Kiwi 0.26 (kiwipiepy), Apache-2.0 (≤0.23.2 were LGPL): word splitting at build time.
- libhangul data/hanja/hanja.txt, BSD-3: word → hanja and each hanja's Korean meaning + sound.
- CC-CEDICT (gbraad/cc-cedict mirror), CC BY-SA 4.0: simplified forms, pinyin and English of hanja.
- Ours: hangul.js (blocks, sound changes, Revised Romanization; matches krdict pronunciation for 92.9% of beginner+intermediate words), strokes.js, course.js, grammar.js (NIKL's grammar grades are KOGL Type 4, not usable), stories.

## Levels (our own TOPIK-aligned bands)
1 = NIKL grade A words + the 400 most-spoken krdict beginner words (1,037); 2 = rest of krdict 초급 (1,504); 3-4 = 중급 split (NIKL A/B first, then frequency); 5-6 = 고급 split; Starter = 150 grade-A words ranked by spoken rank × NIKL rank. Lists in wordlists/.

## Rebuild
Inputs (session disk, re-download): krdict XML (above), FrequencyWords ko_full.txt, libhangul hanja.txt, CC-CEDICT cedict_1_0_ts_utf-8_mdbg.txt. `python3 -m pip install kiwipiepy`.
1. `python3 -I tools/parse_krdict.py XML_DIR krdict.json`
2. `python3 -I tools/lemma_freq.py ko_full.txt lemma-freq.tsv 200000`
3. `python3 -I tools/build_dict.py --krdict krdict.json --freq lemma-freq.tsv --hanja hanja.txt --cedict cedict.txt --nikl sources/nikl-2003/nikl-2003-levels.tsv --out web`
4b. `python3 -I tools/build_idioms.py web/data CEDICT.txt /mnt/project-files/effrtlss/chengyu/chengyu_master.json`
4. `python3 -I tools/build_stories.py stories-raw web` (stops if a story uses a word above its level; spec fields: names, exceptions, forms = our own split where Kiwi guesses wrong, pick, key, quizPool).

## Known gaps
- Lexical tensing (김밥 [김빱], 사이시옷) and ㄴ insertion aren't predicted for story words; dictionary entries show krdict's own pronunciation.
- Verb-stem tensing after ㄴ/ㅁ (신고 [신꼬]) not applied.
- Hangul letters only in Write; writing whole blocks/words is next.
- Not yet tested on an iPhone (Safari Korean voice, boundary events).
