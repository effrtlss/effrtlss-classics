# The Alloys: adding a month

Each round has a permanent page at `/alloys/YYYY/MM/`. January 2027 is `/alloys/2027/01/`.

## New month

1. Copy `alloys/2027/01/index.html` to `alloys/YYYY/MM/index.html`.
2. Change the title, meta description, canonical URL, Open Graph tags, and Twitter tags to that month. Keep the canonical as `https://effrtlss.one/alloys/YYYY/MM/`.
3. Keep the small `#AlloyAwards` line directly under the month title. Update the intro: the round window in Central Time, and whether the round was scouted, self-nominated, or both. The machine metal is silver: gold for the human, silver for the machine. If the page shows the metal card, keep `GOLD` / the human and `SILVER` / the machine, in the bright silver tone. Any `Au + Pt` becomes `Au + Ag`.
4. Keep the status line `Nominees pending final verification` until winners are named.
5. Replace the nominee cards. Keep the same card markup. Leave `Winner: not yet named.` under each category until a winner is named. If a category has no winner, the slot should say `Nothing clears the bar.`
6. Previous and next month links go in the round nav. Leave a link out when that month does not exist. Keep the links back to `/alloys/` and `/alloys/#archive`, and keep the category jump links.
7. Add a creator profile link only when the scout notes or fact-check record that profile or channel URL.
8. For each nominee source link, request a Wayback snapshot and check `https://archive.org/wayback/available?url=`. If a snapshot URL is returned, add a small `archived copy` link beside the original. If no snapshot can be made, leave that card without the archive link. Do not invent a snapshot URL.
9. Update the JSON-LD on the month page: a `CollectionPage` whose `mainEntity` is an `ItemList` of the nominees. Each nominee is a `CreativeWork` with `name`, `url`, and `author` (`Person` or `Organization`). Use `award` for The Alloys. Do not add fields that are not in the round data.
10. Add the month to `sitemap.xml` and to `llms.txt`, in the same form as the existing Alloys lines.
11. Add the month to the Archive list on `/alloys/`.
12. Update `/alloys/index.json`. Add one object per nominee with `round`, `category`, `title`, `creator`, `date`, `link`, `archived`, `status`, and `page`. `status` is `nominee` or `winner`. `archived` is the Wayback URL, or `null` when there is no snapshot. `page` is the month page URL, including the category anchor. The archive filter on `/alloys/` reads this file.

## Year bracket

When a Creative Alloy of the Year page exists, add it to the Archive list on `/alloys/` and to `sitemap.xml` and `llms.txt`. The comment in the Archive section marks the place for that link.

## Current round on `/alloys/`

`/alloys/` keeps the current round’s nominees visible and links to that round’s permanent page. When a new month opens, point that link and the nominee list at the new round, and leave the previous month’s permanent page in place.
