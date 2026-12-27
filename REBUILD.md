# effrtlss.one: the recipe

The site is called effrtlss ONE. effrtlss classics is the book imprint and the home page section.

How every part of effrtlss.one is made, how to rebuild it, and how to move it to another host. The whole site is plain static files: no server code, no database, nothing that runs on a schedule. Anything that can serve files at the root of a domain can host it.

Updated December 27, 2026.

## What is where

| Section | Address | Made from | Rebuild |
|---|---|---|---|
| Home | `/` | `index.html`, `site.css`, `links.js`, `covers/` | Hand-edited files. Edit and commit. |
| Buy buttons | every page | `links.js` | The one place to set each book's status and Amazon link. |
| Reading room | `/reading-room/` | Finished epubs (Google Drive, "effrtlss classics - finished ebooks") | `tools/reading-room/` (see its README) |
| How we work | `/how-we-work/` | `how-we-work/index.html` and the portfolio PDF | Page is hand-edited. The PDF is a web copy of the AI team portfolio master, without the signature. |
| Explore Chengyu | `/chengyu/` and `/chengyu/<characters>/` | `tools/chengyu/chengyu_master.json` plus lines from the finished epubs | `tools/chengyu/` (see its README): one command |
| Search engines | `sitemap.xml`, `robots.txt`, `llms.txt` | Hand-edited; the chengyu pages are added to `sitemap.xml` by the chengyu build | |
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
