# Jjuk 쭉 — The cheese pull

**Live demo:** https://restaurant-demo-korean-jjuk.vercel.app (simulated orders; the dashboard is included, and changes stay in your browser).

An ordering website for a Korean street food stall, built on the Profit Studio
Restaurant & Ordering Engine. *Jjuk* is the Korean sound of something
stretching, so the site does: the home page opens on a mozzarella corn dog
pulled in two across the screen, and scrolling, dragging or a button pulls it
further, with the big word behind it. The menu is a run of flat colour blocks,
each laid out the way its food is served; tracking stretches the cheese a
little more at every step until it snaps. Menu, pickup and delivery, scheduled
orders, checkout, live order tracking and the restaurant's dashboard are
included.

Jjuk is a fictional business; its pictures are AI illustrations (`PHOTOS.md`).

```sh
npm install
npm run dev            # preview on http://127.0.0.1:5780 (simulated orders, no dashboard)
npm run build:demo     # the public demo in dist/ (demo dashboard, simulated orders)
npm run serve:demo     # serve that build locally
npm run build          # production (needs the restaurant's two public Supabase values)
npm test               # content, business data, fictional data and the three builds
```

Read `AGENTS.md` before changing anything, `CUSTOMIZE.md` for what to change
and where, `RESTAURANT_ENGINE.md` for how the three modes work, and
`DESIGN.md` for why it looks the way it does.

Code: MIT. Pictures: their own terms, in `PHOTOS.md`.
