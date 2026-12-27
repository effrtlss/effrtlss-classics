# Explore Chengyu: how to rebuild

Everything the chengyu pages on effrtlss.one are made from is in this folder, so the site can be rebuilt on any computer or moved to any web host.

## Rebuild (one step)

From the top of this repository, with Python 3 (nothing to install):

    python3 tools/chengyu/build.py tools/chengyu/chengyu_master.json chengyu . --books tools/chengyu/books.json --related tools/chengyu/related.json

This writes:

- `chengyu/chengyu.json`: the data the lookup page reads
- `chengyu/<characters>/index.html`: one page per chengyu (removes pages for chengyu no longer in the master)
- the chengyu pages in `sitemap.xml` (between the `<!-- chengyu pages -->` markers)

The lookup page itself (`chengyu/index.html`, `cy.css`, `cy.js`) is hand-written and not touched by the build.

## When the master grows (Kongzi Vol II and III)

1. Replace `chengyu_master.json` with the new master.
2. Unpack the new finished epubs and run `extract_books.py` (see its first lines) to refresh `books.json`: it takes each chengyu box's interlinear lines, natural translation and the "Find a Chengyu by Meaning" themes. No chapter text is copied.
3. Optional: `related.py` refreshes `related.json` (needs nltk with WordNet, and wordfreq).
4. Run the rebuild above and commit.

A chengyu with no box in `books.json` yet still gets a page, using the master's own pinyin, literal gloss and meaning.

## Files

- `chengyu_master.json`: the rolling chengyu master (one record per chengyu per source section)
- `build.py`, `pages.py`: the build
- `seasons.py`: hand-picked lists for the seasonal chengyu of the week
- `sayings.py`: hand-made phrase list for "Same idea" results
- `wordsearch.py`: shared word rules (the same rules are in `chengyu/cy.js`)
- `extract_books.py`, `books.json`: lines from the finished epubs
- `related.py`, `related.json`, `related_cuts.txt`: the related-words list

## Moving hosts

The site is plain static files: no server code, no database, nothing specific to GitHub Pages (`CNAME` and the GitHub settings only matter there). Links are site-relative (`/chengyu/...`), so the site works on any host that serves it at the root of effrtlss.one. The chengyu pages live in folders named with Chinese characters; every common static host serves these. The chengyu of the week is worked out in the visitor's browser from the date, so nothing has to run on a schedule.
