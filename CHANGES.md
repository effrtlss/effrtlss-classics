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
