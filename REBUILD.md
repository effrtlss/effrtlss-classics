# effrtlss.one: the recipe

The site is called effrtlss ONE. effrtlss classics is the book imprint and the home page section.

How every part of effrtlss.one is made, how to rebuild it, and how to move it to another host. The whole site is plain static files: no server code, no database, nothing that runs on a schedule. Anything that can serve files at the root of a domain can host it.

Updated December 31, 2026.

## What is where

| Section | Address | Made from | Rebuild |
|---|---|---|---|
| Home | `/` | `index.html`, `site.css`, `links.js`, `covers/` | Hand-edited files. Edit and commit. |
| Buy buttons | every page | `links.js` | The one place to set each book's status and Amazon link. |
| Reading room | `/reading-room/` | Finished epubs (Google Drive, "effrtlss classics - finished ebooks") | `tools/reading-room/` (see its README) |
| How we work | `/how-we-work/` | `how-we-work/index.html` and the portfolio PDF | Page is hand-edited. The PDF is a web copy of the AI team portfolio master, without the signature. |
| The Alloys | `/alloys/` | `alloys/index.html` | Hand-edited. Monthly awards page; nominee lists are updated by hand from the scout notes. |
| The Alloys, January 2027 | `/alloys/2027/01/` | `alloys/2027/01/index.html` | Hand-edited permanent round page. How to add the next month is in `alloys/README.md`. Nominee search data is `alloys/index.json`. |
| Goods | `/goods/` | `goods/index.html` and `goods/images/` | Hand-edited. Amazon listings only: clean `/dp/` links, no cart, checkout or prices. Product photos are the square JPGs in `goods/images/`. |
| Explore Chengyu | `/chengyu/` and `/chengyu/<characters>/` | `tools/chengyu/chengyu_master.json` plus lines from the finished epubs | `tools/chengyu/` (see its README): one command |
| Chengyu tools: Listen, Write it, Save | every chengyu page, the lookup and the weekly chengyu | `chengyu/cyx.js`, `chengyu/audio/`, `chengyu/strokes/`, `chengyu/vendor/` | See "Chengyu voice, strokes and flash cards" below |
| Chengyu flash cards | `/chengyu/cards/` | `chengyu/cards/index.html`, `chengyu/cards/cards.js`, `chengyu/chengyu.json` | Hand-edited. Progress is kept in each visitor's browser. |
| Write chengyu | `/chengyu/write/` | `chengyu/write/index.html`, `chengyu/write/write.js` | Hand-edited. Opens on the chengyu of the week; `?c=<characters>` opens another. Its calendar block is a copy of the one in `chengyu/cy.js`: change both together. |
| Character parts | tap a character on a chengyu page, a flashcard answer or Write chengyu | `chengyu/parts.json` (with `chengyu/parts/LGPL`), drawn by `chengyu/cyx.js` | `tools/chengyu/parts.py`, from Make Me a Hanzi's `dictionary.txt` (see below) |
| Chengyu credits | `/chengyu/credits/` | `chengyu/credits/index.html` | Hand-edited; linked from the one-line chengyu footer. |
| Webtoons | `/webtoons/`, then `/webtoons/zhuangzi/chNN/` (chapters 1–3) and `/webtoons/zhuangzi/chNN/epNN/` (chapters 4–7, in parts) | `webtoons/` (hub `index.html`, shared `ewu.css`, one folder per chapter or part, each with its `panels/` WebP images) | Hand-edited static pages. Joel's artist (Gemini Agent) delivers a deploy zip per chapter or part; speech and captions are then set to the wording of the finished translation. The hub lists every chapter in book order; each page has Previous/Next links and a small script that remembers the reader's place (localStorage `ewu-last`), which the hub shows as "Continue where you left off". When a new book or part goes live, add it to the hub list and to the Previous/Next links of its neighbours. |
| effrtlss / korean | `/korean/` and `/korean/credits/` | `tools/korean/` (stories, dictionary and idiom builds; see its README) | Rebuild steps in `tools/korean/README.md`; copy its `web/` output into `korean/`. |
| Search engines | `sitemap.xml`, `robots.txt`, `llms.txt` | Hand-edited; the chengyu pages are added to `sitemap.xml` by the chengyu build | |
| effrtlss / mandarin | `/mandarin/` (stories `#<id>`, `#dict`, `#write`), `/mandarin/credits/` | `tools/mandarin/` (stories, word lists, sentences, build scripts) plus outside sources listed in its README | `tools/mandarin/README.md`: two commands. Plain files; `mandarin/` keeps its own copies of `cyx.js` (with sharded strokes), `cy.css`, parts and strokes. Saved words share `cy-saved` with Explore Chengyu. |
| Explore Mohican | mohican.effrtlss.one | A separate repository, `effrtlss/explore-mahican-site` | Its own repository |

`CHANGES.md` records every change and decision, newest at the bottom.

### Home page note

The home page began as a Claude artifact. The repository is now the master: changes made here since (menu links, the Menu button, footers, social links) are listed in `CHANGES.md` and would need carrying over if the artifact were ever copied in again.

### What is not in this repository, on purpose

- The epubs and anything unpacked from them (they are the books for sale).
- The AI team portfolio's source file and Joel's signature (the source holds a personal email address). They live in Joel's project files and Google Drive.

## Rebuild commands

Explore Chengyu (Python 3, nothing to install):

    python3 tools/chengyu/build.py tools/chengyu/chengyu_master.json chengyu . --books tools/chengyu/books.json --related tools/chengyu/related.json

Reading room (needs beautifulsoup4 and pillow, and the unpacked epubs):

    python3 tools/reading-room/build.py SRC reading-room/books covers

## Moving to another host

1. Copy every file in this repository to the new host, keeping the folders as they are. `tools/`, `REBUILD.md`, `CHANGES.md` and `.git` are not needed by visitors, but they do no harm if served.
2. Keep these files at the root: `google81ad377a44187c7b.html` (Google Search Console ownership) and `0bea13234ef501b612a1fbfea80c3af6.txt` (search-engine key file). `CNAME` and `.nojekyll` matter only on GitHub Pages.
3. Add effrtlss.one (and www) as the custom domain on the new host.
4. At Porkbun (the domain's registrar), replace the DNS records that point at GitHub: today they are four A records for `effrtlss.one` (185.199.108.153, 185.199.109.153, 185.199.110.153, 185.199.111.153) and a `www` CNAME to `effrtlss.github.io`. Put in the records the new host gives you.
5. Turn on HTTPS at the new host, then check the home page, a book in the reading room, `/chengyu/` and one chengyu page.
6. Explore Mohican has its own `mohican` CNAME at Porkbun, pointing at `effrtlss.github.io`; move it the same way if that site moves too.

Nothing in the pages depends on GitHub: links are site-relative (`/chengyu/...`), and the chengyu of the week is worked out in each visitor's browser from the date.

## Chengyu voice, strokes and flash cards

All three are plain files too. Nothing calls a service while a visitor uses the site.

- **Listen** plays `chengyu/audio/<characters>.mp3`, one recording per chengyu (728 files, about 8 MB). They were made once with ElevenLabs, voice "Jenny" (voice id `VwnQHodRyUyS7HFKSDK7`), model `eleven_multilingual_v2`, in December 2026 (about 5,700 credits).
- **Write it** draws stroke order with Hanzi Writer 3.7.3 (MIT, `chengyu/vendor/hanzi-writer.min.js`, licence beside it). The stroke data is in `chengyu/strokes/<character>.json`, from Make Me a Hanzi through hanzi-writer-data 2.0.1 (Arphic Public License, `chengyu/strokes/ARPHICPL.TXT`; keep it with the files). 骍 has no data, and the panel says so.
- **Save, Copy for Skritter and flash cards** keep everything in the visitor's browser (localStorage keys `cy-saved`, `cy-srs-v1` and a few `cy-` settings). The flash cards use FSRS with the same default weights as Explore Mohican. Copy for Skritter is a quiet link in the My chengyu box on Find chengyu, not on the flash cards page.
- **Flash cards: Review and Test.** Review flips a card (`cy-mode` review, way in `cy-pdir`: `zh`, `en`, `py`). Test asks first (`cy-mode` test, pair in `cy-tdir` as `t:<show>-<answer>`: show `zh` characters, `en` English, `py` pinyin, `au` Jenny's voice; answer `w` writing or `p` pinyin; `zh-w` and `py-p` are left out). Each way and each test pair keeps its own FSRS cards, keyed like `t:en-w:海纳百川`. Writing uses Hanzi Writer's quiz with no outline; pinyin is typed one syllable at a time with the tone picked on buttons that show the marks (never numbers). The card suggests a grade (writing: no slips Good, slips Hard, the glowing-stroke help Again; pinyin: all right Good, one wrong Hard, more Again); a Hint flash keeps it at Hard or below, and the visitor can tap any grade. "Type the pinyin" on an answer side is practice only and never changes the grade. Start always opens a fresh card; ✕ End shows a short wrap-up.
- **Fair pinyin grading** (`pyOk` in `cards.js`): the books give citation tones, so an answer also counts when it is the spoken form (不 as bú, 一 as yí or yì, a third tone said as a second before another third) or, for the chengyu in `ALT_IN`, the second reading in `ALT` (好, 斗, 朝, 强, 危, 期, the readings Joel flagged for a check). The answer side then shows the book's form under the visitor's. Add a chengyu to `ALT_IN` when both readings are heard for it.
- **Save my progress / Restore** (under Change setup) write and read a small JSON file with the saved list, the card history and the setup. Restore adds to what the device has: for each card the newer answer wins.

To redo the stroke files (after adding chengyu):

    npm pack hanzi-writer-data@2.0.1    # in a scratch folder, then unpack the .tgz
    python3 tools/chengyu/strokes.py <scratch>/package chengyu/strokes

To record a new chengyu or redo one, use `tools/chengyu/audio/` (see its README). Each chengyu was read as its characters followed by a one-second pause, 30 to a recording, then cut into clips at the start times that ElevenLabs' free transcription gives. 35 chengyu with a reading that the voice gets wrong were read from a respelling instead (the `say` field in `tools/chengyu/audio/plan.json`, for example 虚与委蛇 read as 虚与威移). The respellings only change what the voice was given; nothing on the pages shows them.

When the audio, strokes or scripts change, raise the `?v=` number on `cyx.js`, `cy.js` or `cy.css` in `chengyu/index.html` and run the chengyu build, so every page asks for the new file.

Site menu (Joel, Dec 31): five items, in this order, strictly two levels: each dropdown is a short list of plain links, with no group labels and no third level. **Learn**: Effrtlss Mandarin (`/mandarin/`), Effrtlss Korean (`/korean/`), Explore Chengyu (`/chengyu/`), Explore Mohican (https://mohican.effrtlss.one/); each home page links its own dictionary, Hangul, writing and flashcard tools. **Read**: Eastern Voices Collection, Money, Markets & Speculation Collection, Native Voices Collection, Reading room (`/reading-room/`), Webtoons (`/webtoons/`). **Listen** is a plain link to `/listen/`, a page with Spotify’s own show players for effrtlss thoughts (show 61DzXXLNuGaRlL0ucJHwpK) and The Uncarved Block: effrtlss thoughts with Winston (show 7prUYvYFNwsJF4QupY7Xud), each with a Follow on Spotify link. **Goods** (`/goods/`) is a plain link. **About**: How they’re made, How we work, About the imprint. **The Alloys** (`/alloys/`) is a plain link directly after About. Every dropdown opens leftward from its item. In the phone menu the second level is indented under a thin rule, smaller and in the muted colour, so the two levels read differently (`site.css`). The menu is written out in `index.html`, `how-we-work/index.html`, `reading-room/index.html`, `goods/index.html`, `chengyu/index.html`, `chengyu/cards/index.html`, `chengyu/credits/index.html`, `chengyu/write/index.html`, `mandarin/credits/index.html`, `mandarin/cards/index.html` and `korean/credits/index.html`; the 728 chengyu pages copy theirs from `chengyu/index.html` when the chengyu build runs. Change it in all of them together. The Mandarin and Korean reader pages keep their own editorial headers. The Webtoons page and its episodes keep their own header (Joel prefers the Webtoons look; a site-header version was tried and reverted on Jan 1, 2027).

"My chengyu" is the visitor's saved list. It is not in the menu: it shows in a box at the top of Find chengyu (also at `/chengyu/#mine`), as the "My chengyu" flash card deck, and as choices on Write chengyu.

To redo the character parts (after adding chengyu), download `dictionary.txt` from Make Me a Hanzi (github.com/skishore/makemeahanzi) into a scratch folder and run:

    python3 tools/chengyu/parts.py <scratch>/dictionary.txt chengyu/parts.json

It keeps only what the file gives for each character in the chengyu (pinyin, definition, first-level parts, which strokes belong to which part, radical, etymology note) and lists, for each part, the chengyu with a character built from it. The data is under the GNU LGPL; keep `chengyu/parts/LGPL` beside it. 骍 has no entry.

