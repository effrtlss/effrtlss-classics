/* ==================================================================
   BUY LINKS AND STATUS: the one place to edit when a book goes Live.
   Every page of the site reads this file.
   ==================================================================
   For each book, set:
     status: "live"   = on sale (shows a Buy on Amazon button)
             "review" = submitted, in review at Amazon
             "soon"   = coming soon
             "works"  = in the works
     url:    the book's own Amazon page, e.g. "https://www.amazon.com/dp/B0XXXXXXXX"
             Leave "" until you have it. A "live" book with no url links to the author page.
*/
window.LINKS = {
  "ddj-1": { status: "live",   url: "https://www.amazon.com/dp/B0HQYG2VLK" },  // Dao De Jing, first edition (on sale now)
  "ddj-2": { status: "live",   url: "https://www.amazon.com/dp/B0HXZWH6H9" },  // Dao De Jing, Second Edition
  "lz-1":  { status: "live",   url: "https://www.amazon.com/dp/B0HVY9ZN6H" },  // Riding on Clouds, Vol I (Second Edition)
  "lz-2":  { status: "live",   url: "https://www.amazon.com/dp/B0HVY6KC8Q" },  // Riding on Clouds, Vol II (Second Edition)
  "zz-1":  { status: "soon",   url: "" },  // Unpolished Jade, Vol I
  "zz-2":  { status: "soon",   url: "" },  // Unpolished Jade, Vol II
  "zz-3":  { status: "soon",   url: "" },  // Unpolished Jade, Vol III
  "kz-1":  { status: "soon",   url: "" },  // Carved and Polished, Vol I
  "kz-2":  { status: "soon",   url: "" },  // Carved and Polished, Vol II
  "kz-3":  { status: "soon",   url: "" },  // Carved and Polished, Vol III
  "rem-2": { status: "live",   url: "https://www.amazon.com/dp/B0HXNBCQJ8" },  // Reminiscences of a Stock Operator (Annotated), 2nd ed.
  "obs":   { status: "live",   url: "https://www.amazon.com/dp/B0HY13MT75" },
  "sb":    { status: "live",   url: "https://www.amazon.com/dp/B0HX4HL3CH" },  // Muh-he-ka-ne-ok: A History of the Stockbridge Nation (Annotated), Second Edition
  "sb-1":  { status: "live",   url: "https://www.amazon.com/dp/B0GRP9VL59" },  // Muh-he-ka-ne-ok, first edition (no longer listed on the site)
  "rem-1": { status: "live",   url: "https://www.amazon.com/dp/B093NH9KFZ" }   // Reminiscences of a Stock Operator, first edition (no longer listed on the site)
};
window.AUTHOR_PAGE = "https://www.amazon.com/author/effrtlss";

/* effrtlss ONE text size control (A+ / A-), shared by every page: see /textsize.js */
(() => { if (window.__oneTz || document.querySelector('script[src*="textsize.js"]')) return; const s = document.createElement("script"); s.src = "/textsize.js?v=1"; s.defer = true; (document.head || document.documentElement).appendChild(s); })();
