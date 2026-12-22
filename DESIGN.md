# Jjuk 쭉 — "The cheese pull"

Why the starter looks the way it does, and what the review rounds changed.

## Subject, audience, the page's one job

Jjuk is a fictional street food stall under an orange tarp in Tarp Alley,
Atlanta: rice-flour corn dogs, tteokbokki, gimbap, fried chicken in cups.
People order on a phone, standing up, often late. The page's one job: make
someone want the thing on the stick, and put it in the order with one thumb.

*Jjuk* (쭉) is the Korean sound of something stretching. It is the name, the
picture and the behaviour of the site.

## Signature: the pull

The home page opens on a mozzarella corn dog pulled in two, wider than the
window, with a black word as tall as the stage behind it.

The cheese is photographed, not drawn. The website finds the strands in the
picture by itself, keeps the two halves whole, and stretches the strands as
the halves move apart: each one sags by its own weight, thins as it lengthens
and keeps the light and shade of the photograph. The thin threads let go
first, and a broken one draws back to its root. The word stretches with the
cheese and loses height as it gains width, as if it were made of it.

It moves in four ways: a small tug on arrival, scrolling (the page is never
held), dragging, and the button "Pull the cheese". At rest it is the
photograph, untouched, so it is also the still picture, the picture without
WebGL and the picture with reduced motion.

On a phone the pull is a second photograph, taken from top to bottom, standing
on the black counter that holds the headline, the dish and the bar.

The idea carries on where it means something: on the tracking page the cheese
is pulled a little further at every step and snaps when the food is ready, and
a page that does not exist is a pull that snapped.

## Palette

| Name | Value | Use |
|---|---|---|
| Cheese | `#FFD23F` | Corn dogs, sweets, the order card, headings on black |
| Tangerine | `#FF5A1F` | The tarp: tteokbokki, drinks, every main button |
| Sky | `#8AD4F5` | Behind the pull; gimbap and mandu |
| Black | `#111111` | The word, the counter, the bar, chicken cups |
| White | `#FFFFFF` | Skewers, checkout, the page links |

Text is black on every colour and cheese or white on black; all of it passes
4.5:1. The drinks block takes the exact orange its photographs were shot on
(`#FC4F14`), so the glasses stand in the block and not in rectangles.

## Type

- **Black Han Sans** for names and headings: a heavy Korean signboard face
  whose Latin has the same weight, so "Corn dogs 핫도그" is one line of type
  and not two. The first paint loads a cut of it with the letters used here.
- **Gothic A1** for everything read, prices and times included; also Korean.
- **The stretch word** is drawn for this site: single-stroke capitals A to Z
  whose bars keep their thickness while the letters widen. No font does that
  over this range.

Korean follows the English in the name and is marked `lang="ko"`.

## Layout

```
wide                                    upright
+--------------------------------+      +--------------+
|              J J U K    pages  |      | 쭉     pages |
| ((((  )======strands====( ))))|      |   ((((()     |
|              J J U K           |      | J  ||||  K   |
| headline     (pull)   dish Add |      |   ((((()     |
+-- 쭉  tabs --------- Order ----+      | headline     |
                                        | dish     Add |
                                        +- tabs  Order-+
```

The bar of tabs stands at the foot of the first screen, then stays at the top
on wide screens; on phones it is at the bottom, by the thumb.

The menu is a run of flat colour blocks, and each block is laid out the way
its food is served:

- corn dogs stand upright in a black counter, the box of three beside its name;
- tteokbokki pans hang over the edge of the window;
- gimbap lies across it, from the left and from the right;
- chicken cups stand on the floor of their block;
- skewers come in from the left edge, stick first;
- drinks stand in their own colour.

Which category gets which block is set in the Website Editor. A dish without a
picture is a line of type.

## Pictures

One light for everything: a hard flash from the upper left, like a phone
picture at night, with one hard shadow. The food was shot on a flat colour and
cut out. There are no outlines, stickers with borders or offset boxes: the
flash shadow belongs to the food only.

## Motion

Only the pull, the word, and small answers to a press. Transforms, opacity and
one canvas that draws only while something moves. With reduced motion nothing
moves by itself and the button shows the stretched state at once.

## What was avoided

- Neon signs, brush lettering, K-pop pink, flags. The stall is a tarp, a flash
  and a signboard.
- The black outline and offset shadow that loud colour usually brings.
- A picture beside a headline with two buttons, and a grid of equal cards.
- Turning the pull into a film that holds the page. It answers; it never waits.

Against the rest of the collection: Burger Assembly takes its food apart in
labelled layers and Taqueria Lumbre paints its wall in flat colours. This one
has no labels, diagrams or painted lettering; its colour is only ground, and
the photograph is what moves.

## Review rounds

### Round 1 (every page at 1440, 1024, 820 and 390)

The three weakest things:

1. **A snapped thread looked broken in the wrong way.** The loose ends were as
   long as the whole strand and folded into kinks. A broken thread now keeps
   only the cheese near its root, tapers to a point and droops.
2. **The page links could not be read over pictures** on phones and tablets.
   They are a white pill on every page now.
3. **Tablets were the desktop page made narrow.** Skewer rows ran into each
   other, the chicken cups broke into two and one with a black hole beside
   them, and the footer's links hung under the name. Each has its own
   arrangement between 720 and 1100 pixels.

Also fixed: the word on the tracking page was SENT and became unreadable when
stretched (it stays JJUK until the food is ready, then says READY); the order
count covered a price; "Choose a size" was invisible on black; order codes
were set in a thinner weight than the words beside them; "Rosé" had an é from
another font.

### Round 2 (the same pages again, plus closed hours, an order for later, and every tracking step)

The three weakest things:

1. **On a phone the halves left the picture** on the tracking and "not found"
   pages, so only cheese was left at the edges. The same steps pull less far on
   a narrow screen, so the crust of both halves stays in view.
2. **The day was cut off** when ordering for later ("Wednesda…"). Day and time
   now share the row by what they need, and stack when there is no room.
3. **On tablets the second row of corn dogs** had its names at the edge of the
   window and the dogs in the middle, and the first pan covered the end of the
   line above it. Names now start under their dog; the line wraps before the
   pan.

Also fixed: links in the footer narrower than 44 pixels, a focused control
hidden behind the bottom bar on phones, and "(next day)" breaking in two in the
opening hours.

## Still true

- A pull picture needs clear gaps between the strands to stretch well; one
  without them is shown as a still.
- The stretch word takes the letters A to Z, nine at most. Longer names belong
  in the headline.
