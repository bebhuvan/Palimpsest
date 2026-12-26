<p align="center">
  <a href="https://palimpsest.world"><img src=".github/readme/globe.webp" alt="The Palimpsest globe in 1200 CE: realms of the time drawn in colour with their names, trade routes as blue arcs, and the five stories nearest that year listed beside it" width="100%"></a>
</p>

<h1 align="center">Palimpsest — an atlas of when</h1>

<p align="center">
  <b>Drag a timeline from 3400 BCE to today and watch the world redraw itself.</b><br>
  A free, open historical globe: who ruled where, who traded with whom, and how ideas, crops and words travelled.
</p>

<p align="center">
  <a href="https://palimpsest.world"><b>palimpsest.world</b></a> ·
  <a href="https://palimpsest.world/dossier">Stories</a> ·
  <a href="https://palimpsest.world/trail">Trails</a> ·
  <a href="https://palimpsest.world/polity">Realms</a> ·
  <a href="https://palimpsest.world/ai">How AI is used</a>
</p>

---

Most maps of the past show one empire at a time. Palimpsest shows everyone at once. Pick a year and the globe draws every realm alive then, the cities and languages on the ground, and the routes, letters, wars and faiths that connected them. It is built to be cosmopolitan on purpose: no single country's story sits at the centre.

## What you can do

- **Scrub through time.** 1,556 realms, from the Sumerian city-states to the present, drawn year by year from the [Cliopatria](https://github.com/Seshat-Global-History-Databank/cliopatria) border dataset.
- **Look through six lenses**: Crowns & Peoples, Trade, Crops & Routes, Faiths & Scripts, Wars, Plagues & Earth, Craft, Science & Art, and Eyewitnesses. Each one gives a short account of the year and the part of the world on screen, with its entries numbered on the map. Press play and time stops at each great event under that lens while the globe turns to it, or open the whole record of the place in view, first to last.
- **Read 220 story dossiers**: one place and moment each, such as Rome, Kushan Gandhara and Eastern Han in 150 CE, every one built from cited sources.
- **Follow 84 origin trails** that start from something in your hand today (zero, coffee, paper, the chilli pepper) and walk back through the places that passed it on.
- **Stand on any spot** and ask what was here in a given year: the realm, the nearest cities, the languages, letters and museum objects from that ground.
- **Search everything**: 15,000 people, places, letters, books and years.
- **Install it as an app** on a phone or a computer: it opens full screen from the Home Screen and keeps the pages you have read, and the parts of the map you have looked at, for use offline. **Save the map** in the menu keeps the whole map on the device (about 29 MB), so every era opens without a connection.

<table>
  <tr>
    <td width="50%"><a href="https://palimpsest.world/dossier/rome-kushan-han-150"><img src=".github/readme/dossier.webp" alt="A story dossier: Rome, Kushan Gandhara and Eastern Han, with a small globe tracing their three connections"></a><br><sub><b>Story dossiers</b>: one moment, its connections, its sources.</sub></td>
    <td width="50%"><a href="https://palimpsest.world/trail/how-zero-reached-you"><img src=".github/readme/trail.webp" alt="An origin trail: How Zero Reached Your Keyboard, with three stops from Ujjain to Baghdad to Nuremberg"></a><br><sub><b>Origin trails</b>: how zero reached your keyboard, in three stops.</sub></td>
  </tr>
  <tr>
    <td width="50%"><a href="https://palimpsest.world/polity/ottoman-empire"><img src=".github/readme/realm.webp" alt="A realm page for the Ottoman Empire, 1305 to 1923, with its capitals on a small globe"></a><br><sub><b>Realm almanacs</b>: rulers, turning points and cities for every realm.</sub></td>
    <td width="50%"><a href="https://palimpsest.world/?year=1500"><img src=".github/readme/dark.webp" alt="The globe in 1500 CE in dark mode, with routes across the Indian Ocean"></a><br><sub><b>Dark mode</b>: the world in 1500 CE.</sub></td>
  </tr>
</table>

<p align="center">
  <img src=".github/readme/mobile.webp" alt="Palimpsest on a phone: the globe at 200 BCE with the timeline in a sheet below" width="280"><br>
  <sub>Built for phones too.</sub>
</p>

## Where the history comes from

Facts come from published datasets, compiled by code: borders from **Cliopatria** (Seshat), city populations from **Chandler and Modelski**, languages from **Glottolog**, people and places from **Wikidata** and **Wikipedia** (read in several languages), objects from open **museum collections**, relief from **Natural Earth**, plus digitised primary letters and books. Every claim carries a citation, and the build refuses records without one.

Two larger shelves sit beside these. **The Library** lists every pre-1931 book that seven great scanning libraries put on the Internet Archive (Toronto, California, Cornell, Princeton Theological Seminary, Getty, Wellcome and Connecticut): only catalogue records, each linking to its scan. It can be read two ways for a year: books _printed then_, and books _about that time_ (from the library's subject headings). Books whose catalogue names no place stay "unplaced" rather than being guessed into Europe. **Wikisource works** are every poem, speech, letter, treaty, law, play and book on 30 language Wikisources that Wikidata describes, dated and placed from Wikidata; a work Wikidata gives no date is dated from its author's life and labelled that way.

Language models draft the readable prose (briefings, almanacs, notes on connections) from that gathered evidence, and every drafted section names the model that wrote it. Borders, dates, coordinates and populations are never written by a model. The full account is at [palimpsest.world/ai](https://palimpsest.world/ai), and every source and licence is listed at [palimpsest.world/credits](https://palimpsest.world/credits).

## How it is built

Everything is compiled ahead of time and served as static files, so the site is cheap to run and easy to mirror.

- [`packages/schema`](./packages/schema): the data contracts (Zod), BCE/CE date maths and great-circle geometry. Bad data stops the build.
- [`pipeline`](./pipeline): reads the raw datasets into a local SQLite vault and compiles map tiles (PMTiles), a versioned JSON API and the search index.
- [`apps/web`](./apps/web): the site, in SvelteKit and Svelte 5, with the globe drawn by MapLibre GL. Every story, trail and realm is also a plain, prerendered page that works without WebGL.
- The site is an installable web app. [`static/manifest.webmanifest`](./apps/web/static/manifest.webmanifest) names it, its icons and shortcuts; [`src/service-worker`](./apps/web/src/service-worker/index.ts) keeps the app's code, the home and map pages and every page and data file the reader has opened (and pictures from this site, or from sites that allow it), so they open offline. Map archives are read in byte ranges; the worker keeps each piece it has served (the Cache API cannot hold a 206, so a piece is kept as a 200 under a key naming its bytes) and answers from the device first, which is safe because an archive's file name changes whenever its content does. **Save the map** in the Index downloads the land, coastline and era archives whole ([`src/lib/offline-atlas.ts`](./apps/web/src/lib/offline-atlas.ts)); the shaded relief, half the bytes, is left to the pieces kept while reading. Addresses with a query (old `/polity?slug=` links) always ask the network first. Each deploy is a new "edition": it downloads in the background and the page offers "A new edition is ready, Reload" rather than swapping mid-read.
- If a deployed service worker ever breaks pages, readers stuck on it will not see the Reload offer. Deploy a replacement `apps/web/src/service-worker/index.ts` whose `install` calls `self.skipWaiting()` and whose `activate` deletes every cache (`caches.keys()`), calls `self.registration.unregister()`, then reloads each open window (`self.clients.matchAll()` → `client.navigate(client.url)`). Browsers check the worker on every visit (it is served `no-cache`), so this reaches readers as they come back. Restore the real worker in a later deploy.
- [`apps/worker`](./apps/worker): a Cloudflare Worker that serves the build, with search and "what was here" queries answered from Cloudflare D1. Map tiles come from Cloudflare R2.

## Run it locally

Prerequisites: **Node.js 26 or newer** and **npm**.

```bash
npm install          # install workspace dependencies
npm run seed         # compile tiles, cities, languages, dossiers, trails, the API and sitemap into apps/web/static/
npm run dev          # start the local site at http://localhost:5173
npm run check        # guardrails, lint, type checks, dependency rules, dead code, duplication and tests
npm run sheets       # draw every page's still maps into apps/web/static/sheets/ (needs a seed; the first run takes minutes)
npm run build        # seed + story maps + preview cards + the static production build
npm run icons        # redraw the app icons in apps/web/static/icons/ from the Palimpsest mark (after changing it)
```

The install sheet's screenshots in `apps/web/static/screenshots/` are taken from a production build with headless Chromium; with `npm run --workspace=@palimpsest/web preview -- --port 4173` running:

```bash
chromium --headless=new --use-angle=swiftshader --enable-unsafe-swiftshader --hide-scrollbars --virtual-time-budget=20000 --window-size=1280,800 --screenshot=apps/web/static/screenshots/globe-wide.png "http://localhost:4173/?year=1543&dossier=year-1543"
chromium --headless=new --use-angle=swiftshader --enable-unsafe-swiftshader --hide-scrollbars --virtual-time-budget=20000 --window-size=390,844 --force-device-scale-factor=2 --screenshot=apps/web/static/screenshots/globe-narrow.png "http://localhost:4173/?year=1200"
chromium --headless=new --hide-scrollbars --virtual-time-budget=10000 --window-size=390,844 --force-device-scale-factor=2 --screenshot=apps/web/static/screenshots/realms-narrow.png http://localhost:4173/polity
```

To pin new Wikidata and Wikipedia material into the vault: `npm run harvest -- Q423644 --langs en,zh,ar,es`.

### Map land and terrain (optional raw files)

The story maps need `data/raw/cliopatria-v0.2.0.zip` and stop the build without it. To build from a bare checkout, as GitHub's check does, run `PALIMPSEST_STAND_IN_MAPS=1 npm run build`: every map is then a plain grey picture, so never deploy that build.

Two public-domain Natural Earth files in `data/raw/` add land to the small globes and shaded terrain to the map. Without them the site still builds; the globes draw no land and the map has no relief.

- `data/raw/ne50.geojson`: Natural Earth 1:50m admin-0 countries as GeoJSON. `npm run seed` turns it into `land.json`.
- `data/raw/SR_50M.zip`: Natural Earth 1:50m shaded relief, from `https://naciscdn.org/naturalearth/50m/raster/SR_50M.zip`. Then run `node pipeline/src/cli.ts relief` once (needs the `vips` command-line tool), and `npm run seed` copies the tiles (27 MB) into the site.

### The written text (`corpus/`)

Everything a language model wrote for the site is in [`corpus/written`](./corpus/written), one line per text: `people.core.jsonl` holds the People of the Age, `story.jsonl` the dossiers, `realm.jsonl` and `polity.almanac.jsonl` the realms. Corrections made by hand are code, in `pipeline/src/compile/catalogs/`. `corpus/sources.tsv` lists every source page the texts were written from, with its revision, licence and SHA-256.

```bash
npm run corpus:restore   # put the texts back into data/ on a fresh checkout; never writes over what is already there
npm run corpus:save      # save them again after writing or changing any; commit the result
```

What is not here, because it is too large for GitHub: the copies of those source pages (12 GB, in `data/vault`), the scanned-book catalogues and openings (870 MB), and the public datasets in `data/raw` (Cliopatria, Glottolog, Natural Earth). **A build without them has far fewer pages, so never deploy one.** `npm run published` guards the pages that are live.

## Deploy (Cloudflare)

The site runs as one Cloudflare Worker (`wrangler.jsonc`) serving the static build from `apps/web/build`, plus a D1 database (`palimpsest-index`) for search, ground and culture queries. It is served only at `https://palimpsest.world` (the `workers.dev` address is off). Map tiles (`.pmtiles`) are served separately from the public R2 bucket `palimpsest-tiles` at `https://tiles.palimpsest.world`: Cloudflare's CDN answers the map's byte-range requests from cache there, so tiles never run (or bill) the Worker. Production builds point at that address automatically (`apps/web/src/lib/tile-origin.ts`); `npm run dev` keeps reading tiles locally.

```bash
npm run check                      # must pass
npm run build                      # rebuild site + tiles + D1 seed SQL
npx wrangler deploy --dry-run      # validate bundle and asset limits
npm run r2:sync:tiles              # upload new/changed tiles (content-hashed names, so old pages keep working)
npm run d1:seed:remote             # reload the live D1 database (drops and recreates its tables)
npx wrangler deploy                # publish
npm run published                  # list the pages now live, so later builds keep them; commit the file
npm run corpus:save                # save the written text into corpus/; commit it
npx wrangler deploy -c wrangler.www.jsonc   # www → bare-domain redirect (only when it changes)
```

The Library lives in its own D1 database, `palimpsest-library`, refreshed separately because it is large (hundreds of thousands of rows):

```bash
npm run harvest:library            # re-download the catalogues (about 20 minutes; raw files in data/raw/ia-library)
npm run library:build              # decide every record; report in data/research/library-report.json
npm run library:seed:local         # load into local D1 for `wrangler dev`
npm run library:seed:remote        # reload the live library database
npm run library:describe-trial     # trial: describe 200 sampled books from their opening pages (needs NVIDIA_API_KEY in .env)
npm run harvest:wikisource-works   # Wikisource works from Wikidata via QLever (optional language codes, e.g. `-- en zh`)
npm run wikisource-works:build     # pin them into the vault; the next `npm run build` publishes them
```

First-time setup only:

1. `npx wrangler d1 create palimpsest-index`, then put the returned `database_id` into `wrangler.jsonc`.
2. `npx wrangler d1 create palimpsest-library`, then put its `database_id` into the `LIBRARY_DB` binding in `wrangler.jsonc` (deploys fail until then).
3. `npx wrangler r2 bucket create palimpsest-tiles`, then `npx wrangler r2 bucket cors set palimpsest-tiles --file r2-tiles-cors.json`.
4. `npx wrangler r2 bucket domain add palimpsest-tiles --domain tiles.palimpsest.world --zone-id <palimpsest.world zone ID>`.
5. Visitor counts come from Cloudflare Web Analytics (cookieless beacon injected at the edge; allowed in the CSP in `apps/web/vite.config.ts`).

## Contributing

Corrections to the history are as welcome as code. Open an issue with the page and the source that disagrees. For how the project is planned and run, see [`docs-vision.md`](./docs-vision.md) (why it exists), [`BUILD_PLAN.md`](./BUILD_PLAN.md) (the technical plan) and [`AGENTS.md`](./AGENTS.md) (the rules every change follows).

## Licence

Code: MIT. Content and compiled data: CC BY-SA 4.0 (share-alike, because much of it adapts Wikipedia). Third-party material keeps its own licence, listed on [/credits](https://palimpsest.world/credits). See [`LICENSE`](./LICENSE).
