# The roads between us

`/year-in-review/2026` is public. Its reviewed fallback is `report.json`, version 2.
It deliberately does not import WordPress posts at runtime. Edit source links, event
copy, menu titles and the watchlist in `editorial.js`. Opening and methodology
live in `CommunityYearInReviewPage.jsx`. Scene and data components are in
`src/components/CommunityYearInReview`. Keep numeric statements tied to the snapshot.

## Refresh after the last UTC day closes

From the map repository, with the bot repository next to it:

```powershell
$edition = Resolve-Path src/content/year-in-review/2026
Push-Location ../virtualstreets-update-bot
python -m scripts.generate_community_report --year 2026 --env env --export "$edition/report.json"
python -m unittest discover -s tests -p test_community_report.py
Pop-Location
python scripts/prepare-review-assets.py
node scripts/check-year.mjs
npm run build
```

Run with Python 3.10+, bot dependencies, Pillow and Node 18+. `--env` accepts
the local `MYSQL_*` or bot `DB_*` format. Without it the bot configuration
applies. The default is read-only; **only** `--save` explicitly publishes to
the MySQL report cache. Never publish raw archives. The Netlify handler chooses
a compatible database report no older than the reviewed snapshot, otherwise
the snapshot. Vite uses the snapshot. Check narrative dates, conditional claims
and source links again before publishing an updated edition.

If direct database access is unavailable, run `node scripts/download-mapped-year.mjs`
from the map repository first, and **replace** `--env env` above with
`--mapped "$edition/raw/mapped.json"`. This edition omits rows without locations.
The downloader fails if the API cap is hit. It requests the full sightings archive
because the map endpoint filters by `spot_date`, then keeps only 2026 postings
and the set of prior-year contributor IDs. Both paths exclude the current incomplete UTC day.

## Data and media

- `app/parser/community_report_parser.py` in the bot is the single calculation source.
  `time.days` starts January 1: `[links, sightings, authors, leading country code, leading link count]`.
  `geo.cells` holds `[code, longitude, latitude, zero-based quarter, links, sightings]`.
  Country codes are labels, not evidence of a country's first-ever coverage.
  `events` compares the seven days before an anchor with the seven starting on it.
- `public/assets/yir/places/credits.json` is the photo manifest. Assign one unique
  file and subject to each scene ID. The asset script checks perceptual similarity
  and duplicate source URLs, and generates `photographs.json`.
  Verify crops and attribution visually too. `road.webp` is AI concept art only.
  Actual Street View is linked by panorama ID, never copied into the artwork.
- For new scenes, check desktop, narrow mobile, keyboard navigation, photo dialogs
  and reduced motion. Chapter anchors are shareable and should remain stable.
