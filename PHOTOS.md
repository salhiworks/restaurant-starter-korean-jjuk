# Pictures in this starter

Every picture of food, the kitchen and the stall in this starter
is an **AI illustration**. They were generated for the fictional Jjuk
on the Profit Studio owner's Higgsfield account (GPT Image 2.6) in
December 2026. None of them is a photograph of a real restaurant's food.
While the site runs as a demo or a preview, its footer says so. A live site
says so in one quiet footer line ("Illustrative food pictures made with AI.")
for as long as it still shows one of them; the line goes away by itself once
you have replaced them all.

**Replace them with photographs of your own food and room before you open.**
A menu picture tells a customer what they will get, so it has to be yours.

- **Menu pictures:** add your own to each item in the dashboard's Menu
  section. (In the demo, the menu pictures are files in `public/photos/`,
  attached to the items by `src/demo/photos.json`.)
- **The two pull pictures, the kitchen and the stall:** replace them in the
  dashboard's Website Editor.
- **The link preview:** replace `public/photos/share.jpg`.

| Picture | What it shows | Where it appears |
|---|---|---|
| `pull-wide.png` | A mozzarella corn dog pulled apart sideways, strands of cheese between the halves | Home page on computers and tablets; order placed, tracking and "not found" (Website Editor: "The pull, wide") |
| `pull-tall.png` | The same, pulled apart from top to bottom | Home page on phones (Website Editor: "The pull, tall") |
| `share.jpg` | The wide pull on sky blue | Link previews (`index.html`) |
| `mozzarella.png`, `half-half.png`, `potato.png`, `ramyeon.png`, `squid-ink.png`, `box.png` | Five corn dogs and the box of three | The menu: Corn dogs |
| `tteokbokki.png`, `rose.png`, `soy.png` | Three pans from above | The menu: Tteokbokki |
| `gimbap-bulgogi.png`, `gimbap-tuna.png`, `mandu-pork.png`, `mandu-kimchi.png` | Two rolls and two kinds of mandu | The menu: Gimbap & mandu |
| `chicken-yangnyeom.png`, `chicken-soy.png`, `chicken-plain.png` | Three yellow cups | The menu: Fried chicken cups |
| `fishcake.png`, `sotteok.png`, `dakkochi.png` | Three skewers | The menu: Skewers |
| `hotteok.png`, `bungeoppang.png` | A torn hotteok, three fish | The menu: Sweet |
| `yuja.jpg`, `banana.jpg`, `sikhye.jpg` | Three drinks on tangerine | The menu: Drinks |
| `batter.jpg` | A corn dog rolled in panko | How to pull (Website Editor: "In the kitchen") |
| `stall.jpg` | The stall at night under its tarp | Home page and the visit page (Website Editor: "The place") |

Every dish was shot in the same hard flash from the upper left, on one flat
colour; that colour was then taken out on this computer to leave the food on a
transparent ground (nothing was drawn or added). The full record for each
picture is in `photos.provenance.json`: model, prompt, job id, reference
picture, date and the original's checksum. When you replace them, keep one
light for all of them, straight from the side or straight from above, and cut
them out: the colour blocks and the hard shadow do the rest.

The cheese is not drawn. The website cuts the strands out of the photograph
and stretches them, so your own picture works in the same way: clear gaps
between the strands, nothing behind them.

## Licence

The starter's code is MIT. The pictures are not covered by that licence;
they come with their own terms:

- **You may** use, copy, crop, resize and publish them as part of a website
  built from this starter, for yourself or for a client.
- **Say they are AI-generated** wherever a live site still shows one (the
  footer line above does it; keep it). Never present them as photographs of
  real food or as made by a person. Where you are, the law may ask for more
  (for example the EU AI Act's labelling rules): that part is yours.
- **You may not** sell or hand them out on their own (as stock, a picture
  pack or part of another template). You may not use them, or anything made
  from them, to train, fine-tune or distil any AI or machine-learning model.
- **Keep the marking.** Every file carries XMP metadata. It says the file is
  AI-generated (IPTC digital source type `trainedAlgorithmicMedia`) and may
  not be used for AI training (PLUS data mining
  `DMI-PROHIBITED-AIMLTRAINING`). It also holds the generation job id and
  these terms. Do not strip it.
- **Keep the provenance records.** `provenance/c2pa/` holds, for every picture whose original
  carried one, its signed C2PA manifest (OpenAI's and Higgsfield's), unchanged;
  `photos.provenance.json` says which one belongs to which picture. Hand them
  on with the pictures.
- **No exclusivity, no warranty.** The same model can produce similar images,
  and AI-generated images may have no copyright protection.

The pictures were generated under Higgsfield's Terms of Use (version of
2026-10-23, §4.4), which let the account holder sublicense their rights in
generated images to third parties.

Fonts: Black Han Sans and Gothic A1, both under the SIL Open Font License,
self-hosted. `src/fonts/jjuk-display.woff2` is a cut of Black Han Sans with
the letters and syllables this starter uses, under its own name and the same
licence (`src/fonts/LICENSE-black-han-sans.txt`), plus an é made from its e.
