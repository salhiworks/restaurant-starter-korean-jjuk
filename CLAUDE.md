# Jjuk 쭉 — instructions for AI agents

A Korean street food stall's ordering website ("The cheese pull") built on
**@profitstudio/restaurant-engine**, pinned in `restaurant-engine.lock.json`.
Jjuk in Tarp Alley, Atlanta, is fictional: every name, number,
address and picture here is made up for the demonstration. A restaurant that
uses this starter replaces them with its own (`CUSTOMIZE.md`).

Read `RESTAURANT_ENGINE.md` for the three modes and where things are, and
`CUSTOMIZE.md` for what you may change.

## Rules (do not break these)

1. **The engine decides; the website shows.** Menu, prices, sizes, choices,
   what is sold out, opening and ordering hours, delivery areas, taxes, totals
   and order status all come from the engine, and the database is the
   authority. Never type a price, a currency, an opening time or a status into
   the website's code, and never compute one to decide anything: show what the
   engine returns (`tests/business-data.test.mjs` checks this).
2. **The mode is chosen when the site is built, never in the browser.**
   `npm run dev` = preview, `npm run build:demo` = public demo, `npm run build`
   = production. There is no fallback from production to the demo, no "demo
   login" and no switch between modes in the page.
3. **No secrets in this website.** Only the Supabase project URL and its
   *publishable* key may be `VITE_` variables, and the Vite plugin refuses
   secret, service-role and personal access keys. Never ask anyone to paste a
   key into a chat: the restaurant puts the two values in
   `.env.production.local` (git-ignored) or in its host's build settings
   itself. Never read or print `.env` files. `npm run check:secrets` must pass
   before anything is committed or shared.
4. **The demo always says it is a demo, and nothing covers the website.**
   There is no banner, bar or floating toolbar in any mode. In the demo and the
   preview, the footer carries the engine's notice, the dashboard link and
   "Reset the demo"; checkout repeats the notice directly above "Place order"
   (the button is described by it); the order pages say "Demo order"; and the
   dashboard keeps its "Demo dashboard" line. You may translate these words;
   you may not remove or hide them. All of it sits behind
   `__RESTAURANT_MODE__`, so a production build contains none of it. When the
   demo is shown inside Profit Studio, its controls belong to Profit Studio's
   demo viewer, not to this site.
5. **The dashboard is the engine's, unchanged.** `/admin` renders
   `<RestaurantAdmin>` from `@profitstudio/restaurant-engine/admin`. Restyle
   the website as you like; do not fork, restyle or rearrange the dashboard.
   Its `accent` and `accentText` props in `src/site/Admin.tsx` are the
   supported brand colours.
6. **Tracking links are secrets.** A tracking link (`/track#t=…`) opens one
   customer's order: keep the token in the URL fragment, and out of
   analytics, logs and error reports.
7. **Upgrading the engine is its own step.** Change the exact version in
   `package.json` and in `restaurant-engine.lock.json` together, run
   `npm install`, `npm run verify-engine`, then the engine's setup check
   (`npx --no-install restaurant-engine plan`) before deploying.
8. **What the owner edits is declared once.** `src/content/schema.ts` lists
   every field the owner can change on the dashboard's Website page, with its
   default. Show those values through `useContent()` as text, never as HTML.
   Business data is never a content field. Field ids are a contract with
   values already published: add fields, never rename or reuse one
   (`tests/content.test.mjs` keeps the list).
9. **The design holds at every size.** No sideways scrolling from 320 px up,
   text contrast of at least 4.5:1, touch targets of at least 44 × 44 px, a
   visible focus ring (`--ring` follows the ground it stands on), the skip
   link first, and motion that stops with reduced motion. The pull never
   takes over scrolling, always has its button, and is a finished picture
   when it stands still. Check with the collection's browser suite.

10. **Korean has to be right.** Dish and category names carry
    their Korean after the English ("Mozzarella dog 치즈 핫도그"); the website
    splits the two by script and marks the Korean with `lang="ko"`. Do not
    transliterate, invent or shorten it, and have new words read by someone
    who reads Korean. The display font is a small
    cut of Black Han Sans with the syllables used here; any other syllable
    loads the full Korean family by itself, so new words need no work.

## Checks before you say "done"

```sh
npm run typecheck          # TypeScript
npm test                   # content, business data, fictional data, the three builds
npm run check:secrets      # no keys, .env files or home-directory paths
npm run verify-engine      # pinned engine, schema, plugin, imports
npm run build:demo         # the public demo and its safety check
```

In the Profit Studio collection this starter comes from, `npm run test:browser`
(at the collection's root) also runs it in real browsers: the demo journey,
the dashboard, the Website editor, four widths in Chrome and WebKit, and the
`.htaccess` on Apache.

A build that fails its safety check is fixed, never bypassed.
