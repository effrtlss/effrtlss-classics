# Reading room: how to rebuild

`build.py` turns the finished epubs into the free samples in `reading-room/books/` (front matter, the chapters marked open in the `BOOKS` table at the top, a taste of the back matter, and a manifest per book). Locked chapters are never written: only their titles appear in the contents.

    pip install beautifulsoup4 pillow
    python3 tools/reading-room/build.py SRC reading-room/books covers
    python3 tools/reading-room/verify.py SRC reading-room/books   # checks no locked text leaked

`SRC` holds one unpacked epub per book, in folders named rem, sb, ddj, lz1, lz2, zz1, zz2, zz3, kz1. The epubs are the books themselves: they live in Joel's Google Drive folder "effrtlss classics - finished ebooks" and must never be put in this repository.

The reader itself (`reading-room/index.html`, `rr.css`, `rr.js`) is hand-written and not touched by the build.
