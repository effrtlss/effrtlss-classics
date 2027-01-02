# Changes

## 2026-12-27: the Collections menu is now Classics Collections.

## 2026-12-27: the site is now called effrtlss ONE (header, tab titles, site name for search and sharing). effrtlss classics stays the name of the books and the home page section.

## 2026-12-27: chengyu pages show pinyin and English on Previous and Next.

## 2026-12-16: ready for search engines

Joel asked for both sites to be set up so search engines can find them. Added on top of the copy of the effrtlss classics artifact:

- **Page info in `<head>`** (block marked `search-setup`, after the description): a fuller title, the canonical address `https://effrtlss.one/`, share-preview tags (Open Graph and X/Twitter) with `og-image.jpg`, and schema.org data (WebSite, the imprint, and the titles on sale with their Amazon pages).
- **A `<noscript>` summary** of the collections and titles right after `<body>`, for search engines and browsers without JavaScript. People with JavaScript never see it.
- **Tab icon (favicon) set** from Joel's red effrtlss logo: `favicon.ico` (16, 32, 48), `favicon.svg`, `favicon-32.png`, `favicon-48.png`, `apple-touch-icon.png` (180), and `icon-192.png` / `icon-512.png` in `site.webmanifest`. The small sizes are a simplified 16-bar version of the barcode so they stay sharp.
- **`robots.txt`**, **`sitemap.xml`**, **`og-image.jpg`** (1200×630 share preview) and an IndexNow key file for Bing and other engines.

When `index.html` is next copied from the artifact, run `patch_classics.py` (in the Mohican project folder, `explore-mohican/search-setup/`) again to put these back.

## 2026-12-16

- Added llms.txt: a plain summary of the imprint and its collections for AI tools.

## 2026-12-22: Muh-he-ka-ne-ok Second Edition on sale

- `links.js`: `sb` is now live with its Amazon page, https://www.amazon.com/dp/B0HX4HL3CH (Kindle since Dec 21).
- `index.html`: the Native Voices page and catalogue now present the Second Edition as on sale (header, blurb, Buy on Amazon), the first edition row is off the page (as with Liezi), and the collection card counts the title instead of saying "In the works". The schema.org data and the `<noscript>` summary point to the new Amazon page.
- `llms.txt` and `sitemap.xml` updated to match.

## 2026-12-23: How we work page

- New page `how-we-work/index.html` (https://effrtlss.one/how-we-work/): effrtlss global as a single-person organization fully staffed by AIs, the six divisions, a compact org chart, the house rules, and a download of the AI team portfolio.
- `how-we-work/effrtlss-global-ai-team-portfolio.pdf`: a web copy of "Joel DesArmo - AI team portfolio - MASTER.pdf" (Dec 23, 2026) with the signature image taken out. Everything else is the same as the master.
- `index.html`: "How we work" added to the About menu. If `index.html` is copied from the artifact again, add this link back.
- `sitemap.xml` and `llms.txt` list the new page.

## 2026-12-24: Reminiscences Second Edition on sale

- `links.js`: `rem-2` is now live with its Amazon page, https://www.amazon.com/dp/B0HXNBCQJ8
- `index.html`: the first edition row and cover are off the Money, Markets & Speculation page (as with Stockbridge). The schema.org data and the `<noscript>` summary point to the new Amazon page.
- `llms.txt` and `sitemap.xml` updated to match.

## 2026-12-25: Explore Mohican described as a language resource

- Joel asked that Explore Mohican be called "a free Mohican language resource", not a dictionary. Changed in `index.html` (the `<noscript>` summary, the Native Voices card and the footer), the footer of `how-we-work/index.html`, and `llms.txt`. If `index.html` is copied from the artifact again, carry this wording over.

## 2026-12-25: Reading room (preview, not linked yet)

- New folder `reading-room/` (https://effrtlss.one/reading-room/): a shelf of the effrtlss classics; each book opens at its contents and reads page by page (slide or page-curl turns, text size, night mode, remembers your place in this browser).
- Only the free sample of each book is published: front matter, one or two chapters (or passages), a short taste of the back matter, "About This Edition" and "Also in". Locked chapters appear only as titles in the contents; their text is in no file. No epub is in the repository.
- `noindex` on the page, and it is not in the menu, `sitemap.xml` or `llms.txt` until Joel approves it.
- Buy buttons read `links.js`, so they update with the rest of the site.
- Built by `build.py` in the project folder `effrtlss/reading-room/` from the finished epubs in Drive. The Dao De Jing Second Edition sample is still to come (its epub is over the Drive connector's 10 MB limit).

## 2026-12-25: Reading room live and in the menu

- Joel asked for a top-level menu button: "Reading room" is now in the header menu of `index.html`, `how-we-work/index.html` and the reading room itself. If `index.html` is copied from the artifact again, add this link back.
- The reading room page is open to search engines now (no more noindex) and is in `sitemap.xml` and `llms.txt`.
- One Buy button per book: the contents list and the in-between pages no longer repeat it; the reader's top bar has it, and the in-between and end pages bring that bar into view.
- Page flip is the default turn. On wide screens the book lies open as two pages and the page flips across the spine, with the next page printed on its back. Slide stays in the Aa menu.
- Later the same day: Joel found the page flip jarring, so Slide is the default turn again (Page flip stays in the Aa menu), and swiping no longer lets iPhone Safari bounce the whole screen.
- Dao De Jing Second Edition sample added (front matter, chapters 1, 3, 8, 11 and 63, a taste of the Chengyu Index and Annotated Bibliography; about 12% of the book), from the epub Joel attached in chat. All nine books now open in the reading room.
- Dao De Jing Second Edition's Buy button sells the 1st edition (the `ddj-1` entry in `links.js`) until `ddj-2` is set to live. The stand-in is the `STANDIN` table at the top of `reading-room/rr.js`.
- Dao De Jing 1st edition Amazon link added to `links.js` (`ddj-1`), so its Buy buttons on the home page and in the reading room open the book itself.

## 2026-12-25: Footer trademark

- The copyright line in the site footer now reads `effrtlss™` on `index.html`, `how-we-work/index.html` and `reading-room/index.html`. The mark is `™` only, and only in those footers.

## 2026-12-25: @effrtlssglobal social links

- Joel asked to add @effrtlssglobal (now on X, Instagram, Threads and Facebook). The About the imprint links on the home page get a second line for it, under the existing @effrtlss / @effrtlss1 line, which stays as it was. The same four addresses are added to the schema.org `sameAs` list (with @effrtlss1) and to `llms.txt`.
- Later the same day, Joel found the handles hard to read, so the About the imprint links are now four tidy rows, each a small label and its links: Books (Amazon), @effrtlss (Instagram, TikTok, YouTube, Threads, and X, which opens @effrtlss1), @effrtlssglobal (X, Instagram, Threads, Facebook) and Listen (both Spotify shows). Styles are `.links .lk` in `site.css`; on phones the label sits above its links. Only addresses confirmed in the signals desk docs or Joel's Slack note are used: no @effrtlss Facebook, LinkedIn or Substack link yet. `llms.txt` and the schema.org `sameAs` list match.
- Joel listed more @effrtlss accounts. Substack (effrtlss.substack.com, from a live post Marvin logged) joins the first row, now labeled Read, and SoundCloud (soundcloud.com/effrtlss, the address in the show-notes credit) joins Listen. This keeps every row on one line on wide screens. The @effrtlss Facebook page and the LinkedIn company page are left off until their addresses are confirmed.
- The About the imprint text column is a little wider than the 为无为 column on wide screens (1.4 to 1), so the Listen row fits on one line.
- @effrtlss Facebook added to the @effrtlss row: https://www.facebook.com/effrtlss, the Page link in Joel's Facebook Page settings (his screenshot, Dec 25). LinkedIn is still to come.
- Joel (relayed from the signals channel) asked for the rows in the order Read, Listen, effrtlss, effrtlssglobal, with the two social labels as just "effrtlss" and "effrtlssglobal" (no @).

## 2026-12-27: Chengyu page and the phone Menu button

- New folder `chengyu/` (https://effrtlss.one/chengyu/), Joel's yes on Dec 27: all 728 chengyu from the effrtlss classics (from the rolling chengyu master), each shown like the books' chengyu boxes (characters, pinyin, word gloss, then a natural translation), with its meaning, example, story, source and a link into the reading room or to Amazon.
- Explore Chengyu: search in plain English, characters or pinyin (tone marks, tone numbers, none, or first letters), with results grouped like the Explore Mohican Phrases page (Same idea, Every word, Some of your words, Related words). Browse by the 17 themes of "Find a Chengyu by Meaning", by book, in pinyin order, with A to Z and page jumps.
- Chengyu of the week: changes by itself every Monday (America/Chicago), leaning on festivals and seasons; no weekly updates needed.
- `chengyu/chengyu.json` is built by `build.py` in the project folder `effrtlss/chengyu/` from the chengyu master plus lines taken from the finished epubs (interlinear lines, translations, themes; no chapter text). Re-run it when the master grows (Kongzi Vol II and III). A `tone` field in the master will show on each entry once it is there.
- "Chengyu" added to the header menu on `index.html`, `how-we-work/index.html` and `reading-room/index.html`. If `index.html` is copied from the artifact again, add it back.
- On phones (620px and narrower) the header is now the wordmark and one Menu button; the links open below it. Button and script on all four pages; styles at the end of `site.css` (`.mbtn`, `header.open`). Pages now load `site.css?v=2026-12-27a`.
- Added to `sitemap.xml` and `llms.txt`.
- Later the same day, Joel: the menu link is now "Explore Chengyu", with "Explore Mohican" right after it (below it in the phone menu), on all four pages.

## 2026-12-27: A page for every chengyu

- Joel's yes: each of the 728 chengyu now has its own page at `chengyu/<characters>/` (for example https://effrtlss.one/chengyu/鹏程万里/), with its own title and description, the interlinear block, translation, meaning, examples, the story from each book, reading-room and Amazon links, themes, shares-a-character links, previous/next in pinyin order, and schema.org `DefinedTerm` data. All are in `sitemap.xml` between the `<!-- chengyu pages -->` markers.
- The lookup links to them: "Open its page" on every entry, "Full entry" on the chengyu of the week, and Copy link copies the page address. The lookup also opens straight to a search (`/chengyu/?q=心`) or a theme (`/chengyu/?theme=...`), which the pages use for their character and theme links.
- Everything needed to rebuild is in `tools/chengyu/` (the chengyu master, the build and its inputs) with a README. One command rebuilds the data, the pages and the sitemap entries with plain Python 3, so the site can be rebuilt anywhere and moved to any static host.

## 2026-12-27: The recipe

- Joel asked for the site's recipe to be written down so it can be rebuilt anywhere. `REBUILD.md` at the top of the repository lists each section, what it is made from, how to rebuild it and how to move hosts (copy the files, repoint the Porkbun DNS). The reading room's build script now also lives here, in `tools/reading-room/`, beside `tools/chengyu/`.

## 2026-12-28: Voice, Write it, My chengyu and flash cards

- Joel chose all three (Dec 27) and said "Put it live" after four preview rounds (Dec 28).
- Listen: Jenny (ElevenLabs) reads every one of the 728 chengyu, from one small mp3 each in `chengyu/audio/`. 35 readings were given to the voice as respellings so it says the book's reading.
- Write it: each character's strokes play once, then the box takes your writing (Hanzi Writer with Make Me a Hanzi data). Finishing a chengyu shows it whole and plays it once.
- Save and My chengyu: a list kept in the visitor's browser, a box at the top of Explore Chengyu, and Copy for Skritter (one per line).
- Flash cards at `/chengyu/cards/`, ported from Explore Mohican's FSRS cards: three directions, decks by theme, book or My chengyu, stats, save and load progress.
- Explore search: tapping Explore scrolls to a result count and marks it.
- Chengyu footer cut to one line with a Credits link (`/chengyu/credits/`). Menu: Explore Chengyu became a dropdown on every page.
- Phones: bold text uses the loaded font weight, and text size adjustment is off, so iOS no longer enlarges some lines.

## 2026-12-28: Menu in Joel's words, and Write chengyu

- Joel set the Explore Chengyu menu to three items: Find chengyu, Write chengyu, Chengyu flashcards. My chengyu left the menu and stays in the box at the top of Find chengyu and in the flash card decks.
- New page `/chengyu/write/`: Write it set into the page, opening on the chengyu of the week, with This week, My chengyu and a search to pick another.

## 2026-12-28: Character parts

- Joel said yes to showing how characters are built, then "Make it live please".
- Tap any character (the chengyu of the week, the lookup's word-by-word lines, every chengyu page, a flashcard's answer side, Write chengyu) to see its parts drawn in colour, what each part means, which part gives the meaning and which the sound where the data says so, and other chengyu with each part. Tappable characters have a dotted underline and a hint line.
- Data: Make Me a Hanzi's dictionary (LGPL), cut to `chengyu/parts.json` by `tools/chengyu/parts.py`; credit on `/chengyu/credits/`.

## 2026-12-28/29: Flash cards, Review and Test

- Built with Joel round by round on his phone, then "Fix pinyin, then live".
- Review (flip) and Test (answer first: show characters, English, pinyin or Jenny's voice; answer by writing or pinyin, picked right under the Test tile). One-tap Start that remembers the setup; Change setup for the rest, including two-button grading, the voice on reveal and Save my progress / Restore.
- Pinyin answers with tone-mark buttons, fair grading for spoken tones and flagged second readings; Hint flashes the chengyu on every card; optional "Type the pinyin" on the answer side; ✕ End with a count and a wrap-up; one status line on the answer side.
- Copy for Skritter moved off the flash cards page into the My chengyu box (Joel: "Move it").

## 2026-12-29: Webtoons

- Joel's chapter 1 webtoon package (Zhuangzi Vol. I, "Free and Unfettered Roaming", 17 AI-painted panels) went live at `/webtoons/` with a hub listing the seven Inner Chapters. Joel: "Put it live" after three preview rounds.
- The webtoon reads the book in order, one chapter per episode. Speech and captions use the wording of his Vol. I translation and its names (Huizi, Great Toon, summer cicada, stinktree, spirit person, Mount Gu-ye, Village of Not-Even-Anything).
- Preview fixes before going live: "Unabridged" and tech labels removed, panel codes removed, lines that covered faces or key art moved into caption strips above or below the picture.
- Menu: "Webtoons" added after "Reading room" on every page (also in `chengyu/index.html`, which the chengyu build copies the menu from). Both pages added to `sitemap.xml`.

## 2026-12-29: Webtoon links

- Joel: "Add those links".
- Chapter 1 appendix: the six chengyu from the book link to their Explore Chengyu pages, with a one-line hint. The five companion phrases have no chengyu page and stay unlinked.
- Reading room: Unpolished Jade Vol. I's page has a "Read it as a webtoon" button (chapter 1). The list of webtoon links is `WEBTOON` in `reading-room/rr.js`; add a book there when its webtoon goes live.

## 2026-12-30: effrtlss / mandarin

- Joel: "How about we go live." The Chinese graded reader, built and previewed with him round by round (Dec 29–30), is now at `/mandarin/`.
- 20 stories (10 Starter, 10 HSK 1), every word checked against the HSK 3.0 lists (syllabus of November 2025). The Starter list is the 170 most common HSK 1 words by the Shiberu frequency list. The rainy-night placeholder story stays out.
- Dictionary of every HSK 3.0 word: all readings and meanings (CC-CEDICT), the real HSK level, how each character is built, frequency (Overall from Shiberu, Written from Chinese Wikipedia, Spoken from film subtitles), our example sentences.
- Read & write: the syllabus's 1,200 handwriting characters by level, tagged in the dictionary, and a Write tab to write them from memory (exam-style sentences for HSK 1–2 and HSK 3; a word from the list for HSK 4 to 7–9 for now). Word Bank: Write them from memory, and a pen on each saved word.
- `/mandarin/credits/` lists every source and licence. Our adapted data is shared alike: dict, detail and freq files under CC BY-SA 4.0, `parts.json` under GPLv2 (it carries CHISE IDS data); licence texts in `mandarin/licenses/`.
- Menu: "Mandarin readers" dropdown added after Explore Chengyu on every page that has the site menu (also `chengyu/index.html`, which the chengyu build copies). `/mandarin/` and its credits added to `sitemap.xml`; a line in `llms.txt`.
- Build tools and our source files in `tools/mandarin/` (see its README).

## 2026-12-31: effrtlss / mandarin, round 2

- From Joel's notes on the live reader (and Winston's review).
- Menu links checked: Dictionary and Write from memory already open `/mandarin/#dict` and `/mandarin/#write`; nothing pointed at dictionary.html or write.html.
- Home page: an "effrtlss / mandarin" door under The collections.
- Dictionary: All is the default (it was "In the stories"). It is now complete: every HSK 3.0 word and character, our 728 chengyu (marked Chengyu, each linked to its Explore Chengyu page; a Chengyu chip lists them), and the rest of CC-CEDICT, about 98,000 more entries ("Beyond HSK"), in `mandarin/data/cedict.json`, loaded the first time someone searches.
- Write: two modes. Practice takes each character through Watch, Trace, With hints and From memory. Test keeps the exam style, with a choice of help: With outline, With hints or On your own.

## 2026-12-31: Korean library batch 1, syllables silent

- Joel: "pause our ElevenLabs use for now and turn off all audio for syllables". Letter-card syllables, block-grid tiles, the letter inspector's syllable and the Write finish card play nothing now; letter names, words, sentences and stories keep their audio. New stories use the device voice.
- Joel: "masssively increase our reading library". Batch 1: Starter 004-006 and a TOPIK 1 serial, "Jiu's cat, Bap" chapters 1-3 (topik1-006..008), each word on its level's list (build_stories.py check). 14 stories in all.
- Stories with 10 or more quiz questions show all 10, and 8 right earns the seal. Cache busters `?v=4`.

## 2026-12-31 (evening): Learn Hangul uses the device voice

- Joel heard wrong sounds on lesson 6's tight-sound tiles (싸 played another syllable, 쓰 and 씨 garbled). A transcript check found 13 tight-sound tiles cut one syllable off in the recording.
- Joel: "Let's stop using ElevenLabs for learn Hangul . Only for full story reads". So `audio/hangul.mp3` and `audio/grammar.mp3` are removed and `data/audio.json` keeps only the story map; letters, block tiles, lesson words and grammar examples use the device's Korean voice (tiles at rate 0.7).
- Taps no longer zoom the page on iPhone (`touch-action: manipulation`), which is what made the block grid look wider than the screen. Cache busters `?v=3`.
- Credits updated: Yoonkyung reads story sentences only.

## 2026-12-31 (later): Korean Hangul lesson voices fixed

- Joel: "the effrtlss Korean learn Hangul all the voicing is all jacked up."
- What was wrong: the lesson word clips (`audio/words.mp3`) were cut at the wrong times, so taps played part of the next word; letter cards and block grids had no recording and fell back to the phone voice; the player started the recording after the tap, which iPhone Safari can refuse.
- Now every Hangul lesson sound is Yoonkyung from one file, `korean/audio/hangul.mp3` (277 clips: syllables, letter names, lesson words). Lone syllables were read with ElevenLabs v3 (v2 garbled them), and all clips were checked by ElevenLabs Scribe transcripts. `words.mp3` removed.
- Letter cards show the letter's name (기역) as well as its sound in a syllable (가). Practice grids use the six basic vowels and drop the rare blocks 햬, 홰 and 훠.
- The player now starts inside the tap, muted until it reaches the clip. Cache busters: `ko.css?v=2`, `reader-ko.js?v=2`.

## 2026-12-31: effrtlss / korean

- Joel: "Put it live." The Korean reader, built and previewed with him round by round on his phone (Dec 30–31), is now at `/korean/`.
- For a day-one learner: ten Hangul lessons with stroke order for all 40 letters, then 3 Starter and 5 TOPIK 1 stories, every dictionary word checked against its level's list (Starter 150 and the NIKL 2003 grade A words).
- Yoonkyung (ElevenLabs) reads the story sentences, lesson words and grammar examples (`korean/audio/`, map in `korean/data/audio.json`); single dictionary words use the device's Korean voice.
- Also: Grammar tab, word inspector (parts, sound changes, Hanja roots linked to `/mandarin/#dict`), the whole Basic Korean Dictionary with 사자성어, 속담 and 관용어 filters (사자성어 in Explore Chengyu link to their pages), Write (letters and whole words, Practice and a test), Cards with Meaning and Dictation, library progress and finish moments.
- `/korean/credits/` lists every source and licence; adapted dictionary data is shared under CC BY-SA 2.0 KR (CC BY-SA 4.0 for the frequency and Chinese readings).
- Menu: "Korean readers" dropdown after Mandarin readers on every page with the site menu (also `chengyu/index.html`, which the chengyu build copies). Home page: an "effrtlss / korean" door after the Mandarin one. Both pages in `sitemap.xml`; a line in `llms.txt`.
- Build tools and our source files in `tools/korean/` (see its README).

## 2026-12-31: effrtlss / mandarin, fixes from effrtlss / korean

- Joel: "the Korean fixes can be copied over. yes please".
- Word Inspector: the page behind stays still while the sheet scrolls (the body is held in place while it is open, and the sheet keeps its own scrolling), and the data it needs loads quietly while you read, so a tapped word opens at once.
- Quiz finish: a check mark that draws itself, a soft two-note chime (the same as Korean's), the score, any seal earned, "N of 20 stories read" with a bar, and buttons for the next story or the next reading mode.
- Library: a progress line with a bar ("N of 20 stories read") and a ✓ Read mark on finished stories.

## 2027-01-02: Webtoons: tap any picture in an episode to see it full size (pinch or double-tap to zoom, swipe for the next picture, swipe down or × to close). Shared script webtoons/viewer.js, loaded on every episode page.

## 2026-12-31: Webtoons: a "Who's here" strip under each page's cover lists that page's characters, in the words of the book's Who's Who. The artist's end-of-page Who's Who notes are gone. Three chapter 5 names fixed earlier the same day.

## 2026-12-31: The whole of Zhuangzi Vol. I as a webtoon

- Joel: the full Vol. I webtoon is finished (art by his artist, Gemini Agent; 17 deploy zips in Drive, "Zhuangzi Vol 1 - Webtoon Deploy ZIPs (Ch 01-07)"). All seven chapters now read in book order at `/webtoons/`: chapters 1–3 as single pages, chapters 4–7 in parts (3, 3, 4 and 3).
- Chapter 1 stays the version Joel approved on Dec 29 (the new zip's chapter 1 was the earlier draft).
- Every speech bubble, caption and appendix quote in chapters 2–7 was set to the wording of the Vol. I translation and its names (lines with no counterpart in the book were removed). Panel codes, production notes and tech labels hidden or removed.
- Each page: Previous / All chapters / Next links at top and bottom, a "Pick up where you left off" button when you come back to a page, and the hub's "Continue where you left off" link (kept only in the visitor's browser). Chengyu in the notes link to Explore Chengyu where a page exists.
- Phones: text size adjustment is off on the webtoon pages too, so iOS no longer enlarges the header and bubbles.
- Reading room: Unpolished Jade Vol. I's "Read it as a webtoon" button now opens the series (all 7 chapters). Sitemap lists every part.


## 2026-12-31: effrtlss / mandarin, more reading (batch 1)
- Joel: "Let's just build up the reading content" and "massively increase our reading library". Long pieces and serials come first.
- New: The Bookshop Cat (书店里的猫), an HSK 1 serial. Chapter 1, 老师没有来 (529 characters, every word on the HSK 1 list), with a 10-question quiz (gist, detail, vocabulary, order, inference).
- Reader: a story with "series" shows its serial and chapter, links the chapters and says when the next one is on its way; a story with "qn" asks every question in its pool, and a seal takes 8 of 10. Bookmark (localStorage "rd-mark"): the reader remembers the first sentence on screen, offers "Pick up at sentence N", and the library shows a Continue reading card.

- Dec 31: The Bookshop Cat chapters 2 (书书来了, 515 characters) and 3 (李老师), every word on the HSK 1 list, 10-question quizzes.

- Dec 31: The Bookshop Cat chapters 4 (他在哪儿) and 5 (星期六上午, the last), HSK 1, 10-question quizzes. A serial's last chapter says it is the end.

- Dec 31: HSK 2 opens with Home for New Year (回家过年), an HSK 2 serial. Chapter 1, 飞机不飞了 (532 characters, every word on the HSK 1–2 lists). The reader now asks for the story list fresh each visit, so new stories show at once.

- Dec 31: Home for New Year chapter 2, 站票 (516 characters), HSK 2.

- Dec 31: Home for New Year chapter 3, 奶奶的本子, HSK 2.

- Dec 31: Home for New Year chapters 4 (门口的女孩儿) and 5 (新年快乐, the last), HSK 2.

## 2026-12-31: Goods

- New page `goods/index.html` (https://effrtlss.one/goods/): five Amazon listings from Joel's share links, each with a Buy on Amazon link. Sold on Amazon only: no cart, checkout, payment or download.
- Listings, from the Amazon pages: Koonamanthe are You Feeling Good Mohican T-Shirt (B0HXZTWYKL); Koonamanthe Are You Feeling Good Mohican Pullover Hoodie (B0HY3R6178); Koonamanthe are You Feeling Good Mohican Magnetic Case for iPhone 18 Pro (B0HYF911CY); Koonamanthe are You Feeling Good Mohican PopSockets Adhesive PopGrip (B0HY7G5H1J); The ICONIC Run Crypto Tee: Bitcoin // Milwaukee edition (B07TXT8H8X). Brand on each is effrtlss. No product photos in the repository, so the cards are text only. Prices are left off.
- "Goods" added to the site menu after Explore Mohican, on every page that has that menu (the 728 chengyu pages included). The Mandarin, Korean and Webtoon readers keep their own headers.
- `sitemap.xml` and `llms.txt` list the new page.
- Later the same day: Joel sent the Amazon listing photos. They are in `goods/images/`, one square picture at the top of each card, each linking to the same Amazon page. The Koonamanthe tee photo is the share image for `/goods/`. The phone-case photo shows the same design on an iPhone 17 case.
- The iPhone case card no longer names one model. Joel confirmed from Amazon that the listing has 48 model options, magnetic and standard, including iPhone 16, 16 Plus, 17, 17 Pro, 17 Pro Max, 18 Pro and 18 Pro Max. The card title is “Koonamanthe are You Feeling Good Mohican iPhone Case”, with the line “Available in 48 iPhone models, magnetic and standard. Choose yours on Amazon.” The Buy link stays https://www.amazon.com/dp/B0HYF911CY.
- The PopSockets card no longer names one style. Joel confirmed the Amazon listing has three styles: Adhesive PopGrip, Magnetic PopGrip, and Magnetic PopWallet. The card title is “Koonamanthe are You Feeling Good Mohican PopSockets”, the format label is PopSockets, and the card says to choose a style on Amazon. The Buy link stays https://www.amazon.com/dp/B0HY7G5H1J.
- Joel says the clothing comes in a variety of colors. The Koonamanthe tee, Koonamanthe hoodie and BTC MKE tee cards each say “Available in several colors. Choose yours on Amazon.” The photo alt text names the color shown.
- Compact on phones (Joel, Dec 31): at 760px and narrower, each card puts a small photo beside the text, with smaller type and button. The Koonamanthe greeting paragraph repeated on the four Koonamanthe cards is cut; the note under the list still explains the greeting.
- New intro (Joel, Dec 31): under the Goods heading, “effrtlss goods”, then “Small things made with the same care as the books. Wear the ideas. Sold on Amazon.”

- Dec 31: HSK 3 opens with The Song Upstairs (楼上的歌), an HSK 3 serial. Chapter 1, 十一点的歌 (about 555 characters, every word on the HSK 1–3 lists).

- Dec 31: The Song Upstairs chapter 2, 八点的课, HSK 3.

- Dec 31: The Song Upstairs chapter 3, 四十年前, HSK 3. storygen composes a gloss for a word made of known parts.

- Dec 31: The Song Upstairs chapters 4 (医院里的歌) and 5 (第一名, the last), HSK 3.

- Dec 31: Starter stories 11 (爱睡觉的狗) and 12 (妈妈的公司), about twice the length of the first ten, 6-question quizzes.

- Dec 31: HSK 1 stories 11 (哥哥的女朋友) and 12 (一百块钱), about 300 characters each, 10-question quizzes.

- Dec 31: HSK 2 stories 1 (跑步) and 2 (左边还是右边), 10-question quizzes.

- Dec 31: HSK 3 story 1, 红色的伞, 10-question quiz.

- Dec 31: HSK 2 story 3 (妻子的生日) and HSK 3 story 2 (电梯里的老人), 10-question quizzes.

- Dec 31: The Snowman (雪人), HSK 1 serial in three chapters, 10-question quizzes.

- Dec 31: HSK 3 stories 3 (地铁上的女孩儿) and 4 (奶奶学手机), 10-question quizzes.

- Dec 31: HSK 2 story 4 (新同学), 10-question quiz.

## 2026-12-31: Site menu regrouped

- Joel chose five menu items, in order: Learn, Read, Listen, Goods, About, on all 739 pages with the site menu.
- Learn groups Mandarin readers, Korean readers, Explore Chengyu and Explore Mohican; Read groups the three Classics Collections with Reading room and Webtoons; Listen is new, with the two Spotify podcasts (effrtlss thoughts; The Uncarved Block: effrtlss thoughts with Winston), opening in a new tab. Every earlier menu link is still in one dropdown.
- `site.css`: styles for grouped panels (small labels, two columns on wide screens, a stacked list in the phone menu); every dropdown now opens leftward from its item so it stays on screen.
- Later the same day (Joel: “need nav levels clear”): the menu is strictly two levels. Learn and Read are plain lists (Learn: Mandarin readers, Korean readers, Explore Chengyu, Explore Mohican; Read: the three collections, Reading room, Webtoons); the group labels and the third-level links are gone. In the phone menu the second level is indented under a thin rule, smaller and muted. `site.css?v=2026-12-31n` on every page.

## 2026-12-31: Listen page

- New page `listen/index.html` (https://effrtlss.one/listen/): one card per podcast, effrtlss thoughts and The Uncarved Block: effrtlss thoughts with Winston, each with Spotify’s show embed player, a line about the show and a Follow on Spotify link. Its footer says the players are Spotify’s own, under Spotify’s privacy policy.
- Listen in the site menu is now a single link to `/listen/` (no dropdown), on all 739 pages.
- `sitemap.xml` and `llms.txt` list the page.
- Learn menu labels (Joel): effrtlss mandarin, effrtlss korean, Explore Chengyu, Explore Mohican.
- Learn menu labels in Title Caps (Joel): Effrtlss Mandarin, Effrtlss Korean, Explore Chengyu, Explore Mohican. Page titles unchanged.

## 2027-01-01: Design fixes (Joel, Dec 31)

- Home: the book covers show once, in the shelf. The fan of covers beside the intro and the covers on the three collection cards are gone, so the intro is never under a cover. The shelf is a grid that wraps (6 across on a computer, 4 on a tablet, 3 on a phone), with no sideways scrolling. On wide screens the rust 为无为 sits to the left of the intro. Commits 5293b07 and 1f97819.
- Mandarin stories: one compact reading bar, as in effrtlss / korean: play, stop, position, Aa and speed. Reading mode, Pinyin, Gloss and character size open under Aa (`mandarin/index.html`, `reader.js?v=8`, `reader.css?v=6`). Commit c004237.
- Webtoons page (`webtoons/index.html` only, episodes and `ewu.css` untouched): the effrtlss ONE header and menu, site colours (rust accent) and type (Oswald and Literata), and "effrtlss" in lowercase. Joel likes the old Webtoons look and may want it back: to undo, revert commits 95562ad and b03b9e1 (`git revert 95562ad b03b9e1`). Until then, leave `webtoons/index.html` out of site-wide `site.css?v=` bumps so the revert stays clean.
- Later on Jan 1: Joel asked to revert the Webtoons look. Commits 95562ad and b03b9e1 are reverted, so `webtoons/index.html` is exactly as before (its own header, colours and type). The home page and Mandarin fixes stay.

## 2027-01-01: Liezi on Webtoons

- Riding on Clouds: The Wisdom of Liezi, Volume I, Chapter 1 (four episodes) is live at `webtoons/liezi/ch01/ep01/` to `ep04/`, from Joel's Drive files named "fixed 2026-12-31" (the trimmed, split-speech versions, with the redrawn Rong Qiqi panels P3_02 and P3_03).
- Built like the Zhuangzi episodes (same reading column, `main.book`): pictures moved out of the HTML into each episode's `panels/` folder, the shared `../../../ewu.css?v=4` in place of the embedded copy, previous/next links between episodes and to the Webtoons page. The "Ch. 2 Coming Soon" pill on Episode 4 is dropped.
- The Webtoons page has a Series 02 card for Liezi under Zhuangzi, with its own "Continue reading" button (kept in the browser as `ewu-last-liezi`, so it doesn't replace Zhuangzi's).
- `sitemap.xml` lists the four episodes.
- Speech bubbles (Joel, Jan 1). Liezi Ch. 1, all four episodes: every bubble now names its speaker, and the first bubble of each turn points up at the panel above, with no tail on the rest of the turn (styles in each episode's own `<style>`; `ewu.css` unchanged). Zhuangzi Ch. 1: on page 6 Zhuangzi's "tangleweed" shout moved off Huizi and points left at Zhuangzi in the boat; on page 4 Xu You's tail points down at Xu You, not back at Yao. Both are HTML bubbles, so no art changed.
- 2027-01-01: Webtoons header: added a small "← effrtlss ONE" link back to the site home on the Webtoons home and all 20 episode pages (ewu.css v5).
- Liezi Ch. 2, Episode 5, "The Dreaming Emperor & Riding the Wind" (Joel, Jan 1), at `webtoons/liezi/ch02/ep05/`, from Drive's "effrtlss_webtoons_liezi_ch02_ep05_deploy - fixed 2026-12-31.zip" (its own page styles kept; the zip's older copy of `ewu.css` not used). Ch. 1 Ep. 4 now links on to it; its footer still reads "Ep. 6 Coming Soon".
- Credit line in every episode footer, Zhuangzi and Liezi (Joel, Jan 1), copied from Gemini's Ep. 5 review file: "Vibe translated by Joel DesArmo with Claude AI · All illustrations vibe inked by Joel DesArmo with Gemini AI".
- Webtoons home reworked into series cards (Joel, Jan 1): one card per book with its cover, Start/Continue reading, the newest episode and a link to the book's own page (`webtoons/zhuangzi/`, `webtoons/liezi/`), which holds the full episode list. Cards wrap on a phone. Each book has its own accent colour on its card, its page, its episodes' header line and footer links: Zhuangzi crimson, Liezi sky blue (`body.ser ser-…` classes, `ewu.css` v6). Footer "All chapters/All episodes" links now open the book's page; every episode URL is unchanged.
- One top bar on every site (Joel, Jan 1). The Webtoons pages (home, both book pages, all 21 episodes) and the Mandarin and Korean readers now open with the same header as the effrtlss ONE home page: the barcode mark and "effrtlss ONE" on the left, and the same Menu (Learn, Read, Listen, Goods, About, same submenus) on the right, a Menu button on phones. Markup is a copy of the home header with every class prefixed `eo-`; its styles are `/topbar.css` and its script `/topbar.js`, so the pages' own styles are untouched. It scrolls away, and each page keeps its own sticky bar and navigation below it. Keep `topbar.css` in step with the header rules in `site.css`. The "← effrtlss ONE" pill added earlier today is gone; the Webtoons home's brand now stays on the Webtoons home, and its extra "effrtlss.one" button is gone; the readers' breadcrumb drops its "effrtlss ONE ›" link (ewu.css v7).
- Top bar hardened for pages whose own CSS styles every `header` (it resets position and offsets), and its script now finds `.eo-top` (topbar v2). Explore Mohican loads the same `https://effrtlss.one/topbar.css` and `topbar.js`, so one edit here updates it too.
- Liezi Ch. 1 Ep. 3 (Joel, Jan 1): Confucius now wears the cinnabar robe in panels 2 and 8, swapped in from Drive's "cinnabar 2026-12-31" panels; nothing else on the page changed.
- Liezi Ch. 2, Episode 6, "Whole Spirit & The Cliff’s Edge" (Joel, Jan 1), from Drive's "effrtlss_webtoons_liezi_ch02_ep06_deploy - fixed 2026-12-31.zip": its panels and page styles kept; given the top bar, the Liezi sky-blue series colour, the reading column (`main.book`) and the standard episode footer with the credit line in place of the zip's own footer (whose nav pills had no styles here). Ep. 5 links on to it; the Liezi page and the home card list it as newest; sitemap updated.
- Liezi Ch. 2, Episode 7, "Wild Beasts & Masters of Water" (Joel, Jan 1), from Drive's "effrtlss_webtoons_liezi_ch02_ep07_deploy - fixed 2026-12-31.zip", built like Ep. 6 (top bar, sky blue, reading column, standard footer with credit, chengyu headings). Ep. 6 links on; Liezi page, home card and sitemap updated.
- Zhuangzi webtoon cover (Joel, Jan 1): the Webtoons home card and the Zhuangzi book page now show the webtoon edition's own cover, Unpolished Jade (front cover cropped from the KDP paperback cover PDF, trim only, no spine or bleed), as `webtoons/zhuangzi/cover.jpg` (480 px) and `cover-900.jpg`. They used the interlinear ebook's `covers/zz1.jpg`, which stays for the ebook on the home page and reading room. No episode page used a book cover.

## 2027-01-01: How we work, Marvin joins (Joel: "include Marvin in how we work")

- `how-we-work/index.html`: Marvin (Content Engineer · Grok, scout and maker) added to the org chart with his lanes; Alfonzo, Winston and Marvin now carry the Content Engineer title (approved by Joel Dec 24), with a line on the content engineering team and the shared Slack. Lede, the "Memory and handoffs" rule and the PDF date updated. Header and menu untouched.
- `how-we-work/effrtlss-global-ai-team-portfolio.pdf`: web copy of the Dec 24, 2026 portfolio master, signature image taken out as before.

## 2027-01-01: The Alloys

- New page `alloys/index.html` (https://effrtlss.one/alloys/): The Alloys, monthly awards for the best openly AI-made creative work. Gold for the human, platinum for the machine. Five categories, eligibility, judging by an AI panel, how to enter with #AlloyAwards, and January 2027 nominees pending final verification. Unconfirmed scout items are left off. No winners yet. The nominee window is December 1, 2026 through January 1, 2027, matching the scout notes.
- About menu: The Alloys added after How we work, on every page that already has the site menu. The five top-level items stay Learn, Read, Listen, Goods, About.
- Home About section links to `/alloys/`. `sitemap.xml` and `llms.txt` list the page.
- Judging and eligibility copy rewritten as page prose. The no-winner line stays “Nothing clears the bar.”
- Tagline on `/alloys/` changed from “Great work is an alloy of both.” to “Great work can be an alloy of both.” (Joel, Jan 1).
- Fact-check corrections on the January nominees: Harriet Moser’s Christmas disclosure quote matches her YouTube description; Claudia Quits Anthropic credited to Erik Jessen (Claudia Unsupervised); CONTACT credited to Michael Allingag (DIFFRACT.STUDIO); bycatch dated Dec 21, 2026 CT; Act Natural dated Dec 9, 2026 CT; Peace Was Never That Hard quotes the AI-tooling disclosure instead of the section heading. Dates on the page are Central Time.
- One nominee per creator in each category (Joel). Creative Writing keeps An Abacus in the Fog; Music keeps A Very Merry Christmas. The January list is now 18 nominees.
- Judging is now 100% by an AI panel (Joel). The 70% / 30% split and Joel as a judge are gone. The panel scores every eligible entry independently on craft, originality, human and AI collaboration, and impact, before seeing the others’ scores. Eligibility is checked separately, before judging. The no-winner line stays “Nothing clears the bar.”
- The Alloys is its own top-level menu item, directly after About, on every page that has the site menu, including the phone Menu. It is no longer inside About. The home About section still links to `/alloys/`. The Effrtlss Mohican Learn links stay as they are.
- `/alloys/` replaces the short nominee notes and the old How to enter section with one Nomination process section: two ways in (self-nominated with #AlloyAwards, or scouted while the tag is new), the monthly steps, and the timeline. Researchy checks eligibility and does not vote. Marvin picks up to five nominees per category. Winston, Alfonzo and Gemini score the nominees on their own. Whoever picks the nominees never judges them. The January nominees intro notes that the first round was fully scouted, because the tag is new. Judging stays a 100% AI panel. The no-winner line stays “Nothing clears the bar.”
- `/alloys/` adds Creative Alloy of the Year, after eligibility and before the January nominees. At year’s end the monthly winners compete for one grand prize. Category brackets crown five champions, then Winston, Alfonzo and Gemini score those champions on the same rubric. The top score is the Creative Alloy of the Year.
- Permanent January 2027 page at `/alloys/2027/01/`, with the 18 nominee cards, the round window, the pending status, winner slots, and Wayback links where a snapshot was returned. `/alloys/` keeps the January nominees, links to that page, and adds an Archive section with a client-side filter. `/alloys/index.json` lists the nominees. `alloys/README.md` says how to add the next month.
- A small `#AlloyAwards` sits under the title on `/alloys/` and on each month page, in the gold tone used on the Gold and Platinum card.
- The machine metal is silver (Joel). Tagline: “Gold for the human. Silver for the machine. Great work can be an alloy of both.” The card reads GOLD / the human and SILVER / the machine, in a bright silver tone. `/alloys/` adds “Why gold and silver” after the intro and before the five categories. Home card, meta descriptions, and `alloys/README.md` use silver. `llms.txt` did not mention platinum.
- “Why gold and silver” closes on electrum: Lydia’s early coins, Egyptian pyramid and obelisk caps, and “Gold is the vision. Silver is the execution. The winning work is the electrum.” The page does not describe a winner’s badge, so no Electrum badge line was added.

- Jan 2 2027, effrtlss / mandarin: a Cards tab like effrtlss / korean's (meaning cards with spaced review for the Word Bank and 19 premade topic decks: numbers, colors, family, time, food, school, sports, tech, weather, body, animals, nature, travel, town, home, clothes, jobs, feelings, shopping), and a Top 100 option in the dictionary: the 100 most used words in order, from the Shiberu 2026 frequency list (CC BY-SA 4.0).

- Jan 2 2027, effrtlss / mandarin: Cards tab redesigned for calm: every deck kept, now one deck line with Change that opens a plain list; Chinese first / English first as quiet text; See all words; long credits replaced on Cards by a Sources and credits link.

- Jan 2 2027, effrtlss / mandarin: tapping Cards opens a deck menu under the tab bar (every deck, with its Chinese name and size); the Deck line opens the same menu; the header at phone width now uses effrtlss / korean's sizes, and the breadcrumb reads mandarin.

- Jan 2 2027, effrtlss / korean: the Cards deck menu from effrtlss / mandarin: tapping Cards opens every deck under the tab bar, and the Deck line opens the same menu (the row of deck chips is gone).

- Jan 2 2027, effrtlss / mandarin and effrtlss / korean: Cards is a plain tab again; the deck's own name at the top (Numbers 数字 / 숫자 ▾) opens a bottom sheet of every deck, grouped Your words, Topics and Top 100; Mandarin gains a Top 100 deck.

- Jan 2 2027, effrtlss / mandarin Write: one set at a time, its name (HSK 1–2 ▾) opens a sheet of sets; Practice / Test and help levels as quiet text; short sans intro; one Next: <character> button; every tile shows its meaning, with a small dot once written from memory; remembers the last set; the writing box now fits the card at any text size.

- Jan 2 2027, effrtlss / mandarin Write: From memory only counts a clean pass (no hint shown, no more than 2 misses in all); otherwise it reads Written with help. Try again from memory., nothing is counted, and Try again returns straight to From memory. Picking a step while Watch is playing no longer gets overridden when the animation ends.

- Jan 2 2027, effrtlss / mandarin: a Progress page from a pill beside Word Bank: stories read, words known and days in a row; Reading by level and quiz average; Words Met / Learning / Known (Known = recalled in Cards on two days at least two days apart, or written from memory with no help; a miss moves it back); Cards studied and due today; Writing from memory and with help, with a per-character reset. Saved on this device only. Tracking of quiz totals, study days, look-ups and card recall days starts now.

- Jan 2 2027, effrtlss / mandarin: on the Progress page, Quiz average now averages the best score on each story and opens a sheet listing every quizzed story (title, pinyin, level, best score, tries, last score, date), newest first; tap a story to open it. Per-story scores are kept from today.
