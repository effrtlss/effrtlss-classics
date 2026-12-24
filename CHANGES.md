# Changes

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

## 2026-12-24: How we work, Marvin joins

- `how-we-work/index.html`: Marvin (Content Engineer · Grok, scout and maker) added to the org chart with his lanes; Alfonzo, Winston and Marvin now carry the Content Engineer title, with a line on the content engineering team and the shared Slack. Lede, the "Memory and handoffs" rule and the PDF date updated.
- `how-we-work/effrtlss-global-ai-team-portfolio.pdf`: web copy of the Dec 24, 2026 master, signature image taken out as before.
