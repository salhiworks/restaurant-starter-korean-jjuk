# How Jjuk uses the Restaurant Engine

| | `npm run dev` | `npm run build:demo` | `npm run build` |
|---|---|---|---|
| Mode | preview | demo | production |
| Orders | simulated in this browser | simulated in this browser | sent to the restaurant |
| Dashboard (`/admin`) | not available (a page says so) | demo dashboard, no sign-in, changes stay in this browser | real sign-in; roles checked by the database |
| Supabase | never contacted | never contacted, even if configured | the restaurant's own project |
| Says what it is | footer notice, "Reset the demo" + above "Place order" | footer notice, "Demo dashboard", "Reset the demo" + above "Place order" | nothing extra |
| Search engines | noindex | noindex | indexable (`/admin` and `/track` disallowed) |
| Needs | nothing | nothing | `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` |

`npm run dev` serves the preview on http://127.0.0.1:5780; `npm run serve:demo`
serves the demo build from `dist/` on the same port. `npm run build:preview`
builds the preview for hosting a draft site.

The Vite plugin in `vite.config.ts` (`restaurantEngine({ starterId, fixture })`)
picks the mode from the command and gives it to the code through
`virtual:restaurant-engine/runtime` and the constant `__RESTAURANT_MODE__`
(`src/lib/engine.ts`). Code for the demo and the preview is written behind
`__RESTAURANT_MODE__`, so a production build drops it. Each build checks
itself: a demo or preview build contains no Supabase client and no Supabase
values; a production build contains no demo engine and no secret-shaped
string, and refuses to build without its two public values.

## Nothing over the website

No mode puts a banner, bar or toolbar over the site. The demo and the preview
say what they are in the footer (the engine's notice, then the dashboard link,
"Demo dashboard" in the demo, and "Reset the demo"), again directly above
"Place order" at checkout, and on the order pages ("Demo order"). "Reset the
demo" asks first, then puts this browser's demo back to the snapshot: orders,
menu changes and published website edits made here are removed.

## Where things are

- `src/lib/engine.ts`: the only file that touches the runtime.
- `src/lib/store.ts`: one menu controller, one cart and one checkout, from
  `@profitstudio/restaurant-engine/storefront`.
- `src/lib/content.tsx`: the owner's website content (`useSiteContent`), read
  once for the whole site; `src/content/schema.ts` declares the fields and
  their defaults.
- `src/site/`: `Frame` (the bar of tabs, the order button, footer), `Home`
  (the pull and the menu's blocks), `Pull` with `pull-stage`, `strands` and
  `stretch-type` (finding the strands in the photograph, drawing them, and the
  word that stretches with them), `DishCard` (sizes and choices), `Order` (the
  order, as a card and as the `/cart` page), `Checkout`, `Track` (order placed
  and tracking), `HowToPull`, `Visit` (with `WeekHours`, the week read from the
  dashboard), `Admin` (the engine's dashboard), and the pieces they share
  (`StatusLine`, `Num`, `Summary`, `names`, `ui`).
- `src/lib/images.ts` + `src/photo-widths.json`, `src/photo-avif.json`: which
  sizes of each picture exist, for `srcset`.
- `src/demo/fixture.json`: the demo restaurant (menu, settings, hours,
  delivery areas), a snapshot from a local engine database
  (`npm run snapshot-fixture`). `src/demo/photos.json` gives the demo's menu
  items their pictures.
- `public/photos/`: the pictures (AI illustrations for the demo; see
  `PHOTOS.md`).
- `package.json`: the engine version this starter is pinned to, exactly (`1.0.0-beta.1`, from npm).
- `tests/`: `npm test` (content schema, business data, fictional data, the
  three builds); `scripts/check-secrets.mjs`: `npm run check:secrets`.

## Hosting (only with the restaurant's approval)

The build writes `.htaccess` (Apache and LiteSpeed, as on Hostinger) and
`vercel.json` (Vercel) into `dist/`: any path that is not a file serves
`index.html`, so deep links work; a missing file under `assets/` stays a 404;
links send no referrer; the demo and the preview are never indexed. Upload
the whole `dist/` folder: there is no server code. The checks to run on a
host are in the engine's `docs/VITE.md` ("Hosting checks").
