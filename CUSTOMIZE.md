# Making Jjuk yours

Most of the site is changed in the restaurant's dashboard, without touching
code. A few things are set once in the files, before the first deploy.

## In the dashboard (no code)

- **Menu, prices, sizes and choices (coat, dust, heat, dips), what is sold
  out, opening and ordering hours, closures, delivery areas, payment methods,
  tax, pausing orders.** The website shows them as the dashboard sets them.
- **Allergens** are set per item. An item should list everything its choices can
  bring too (a milk, a dip, an extra, a bread), as "may contain" when it depends
  on the choice. The demo's menu is fictional: enter what your own recipes hold.
- **Korean names:** write them after the English in the same field, as in
  "Fish cake skewer 어묵꼬치". The website sets the two apart by itself. A
  name in English only, or in Korean only, works too.
- **Menu pictures:** add a photograph of your own to each item in the Menu
  section. The blocks look best with the food cut out on a transparent
  background (PNG or WebP); an ordinary photograph works in the *Glasses* and
  *Pair* layouts. An item without a picture is set in words, which looks
  intended: no empty frames.
- **The Website page** (fields declared in `src/content/schema.ts`):
  - *Name and colour:* the name, the round sticker (one to three letters, in
    Korean if you like), a line above the address, and the action colour (four
    choices, each checked against black text).
  - *Top of the home page:* the big word (up to nine letters A to Z stretch),
    the headline, the dish offered on the first screen, the words on the pull
    button, and the two pull pictures: a wide one for computers and tablets
    and a tall one for phones. Both are cut out on a transparent background,
    with strands across the middle: the website finds the strands itself and
    stretches those. A picture without strands is shown as it is, and the
    button goes away.
  - *How the menu is laid out:* one row per category: its layout (rack, pans,
    rolls, cups, skewers, pair, glasses or a plain list), its colour, and a
    short name for the tab. A category without a row gets a plain list, so a
    new one never breaks the page.
  - *Note over the menu:* one line for news; off to begin with.
  - *The "How to pull" page:* heading, introduction, steps, one picture.
  - *The visit page:* heading, text, how to get here, the place.
  - *Footer:* links (email, social) and the small print (allergens).

  Save a draft, look at it in the preview beside the fields, then publish.
  Earlier versions stay in History.

## In the files, once, before the first deploy

- **`index.html`:** the title, the description, the link-preview (Open Graph)
  tags and the `Restaurant` structured data. Search engines and link previews
  read this file as it is, before any published words arrive, so write your
  own name, street, city, phone and email here (the words should match what
  you publish on the Website page).
- **The link preview:** `public/photos/share.jpg` (1200 × 630) is a file,
  not a field.
- **The AI illustrations:** every food and room picture in this starter is an
  AI illustration made for the demo. Replace them with photographs of your own
  food and room before you open (`PHOTOS.md` lists each one, where it appears
  and its terms). Until the last one is replaced, the footer of your live site
  carries one small line saying the food pictures were made with AI.
- **The favicon:** `public/favicon.svg` is a stretched strand of cheese on
  sky blue.
- **The coat picture:** when a choice begins with the name of another dish in
  the same category ("Potato cubes", and there is a Potato dog), the item
  window shows that dish's picture while the choice is on. It works by name,
  needs no setting, and does nothing when there is no match.

## The look

- **Colours and type** are CSS variables at the top of `src/styles.css`. The
  action colour comes from the dashboard; the grounds (cheese, tangerine, sky,
  black, white) are set there. Names and headings are Black Han Sans, all
  other text is Gothic A1, both self-hosted.
- **Keep it usable:** text contrast of at least 4.5:1, touch targets of at
  least 44 × 44 px, a visible focus ring, no sideways scrolling from 320 px
  up, and no motion when the visitor asks for reduced motion.
- **The dashboard's colour** is the `accent` and `accentText` props in
  `src/site/Admin.tsx`. The dashboard itself stays as the engine makes it.

## The demo restaurant

`src/demo/fixture.json` is the demo's menu, settings, hours and delivery
areas: a snapshot of what the engine returns, made by
`npm run snapshot-fixture` from a local engine database. Keep it fictional:
no real people, phone numbers or addresses (555-0100 to 555-0199 numbers and
`.example` domains are reserved for fiction; `npm test` checks this).

## Do not change

- The demo and preview notices in the footer and above "Place order", the
  "Demo order" labels and the "Demo dashboard" line (translate them if you
  need to; do not remove them).
- The mode logic in `src/lib/engine.ts`.
- The hidden spam-trap field in checkout.
- The tracking link format (`/track#t=…`).
- A field id in `src/content/schema.ts` that has been published: add new
  fields instead (and raise the schema's `version`).
