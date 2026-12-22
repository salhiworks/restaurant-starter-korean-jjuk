// What the restaurant owner may change on this website from the dashboard
// (Website page). The starter owns the design; the engine owns the menu,
// prices, hours, delivery areas and ordering. Fictional business, en-US.
//
// Field ids are a contract with stored values: add new ids, never reuse or
// rename one (a removed id's value is simply ignored). Bump `version` when
// the schema changes.
import { defineSiteContent } from '@profitstudio/restaurant-engine';

const photo = (path: string, alt: string, w: number, h: number) => ({ $t: 'image' as const, path, alt, w, h });

export const JJUK_CONTENT = defineSiteContent({
  starterId: 'korean-jjuk',
  version: 1,
  sections: [
    {
      id: 'brand',
      label: 'Name and colour',
      description: 'How the restaurant appears in the bar, the footer and the browser tab.',
      fields: [
        { id: 'brand.name', kind: 'text', label: 'Restaurant name', help: 'Shown in the footer, in messages and in the browser tab.', default: 'Jjuk', maxLength: 40, required: true },
        { id: 'brand.sticker', kind: 'text', label: 'Sticker', help: 'One to three letters for the round sticker that leads home. Korean works.', default: '쭉', maxLength: 3, required: true },
        { id: 'brand.place', kind: 'text', label: 'Neighbourhood', help: 'A few words above the address: a district, a landmark.', default: 'Under the orange tarp', maxLength: 50 },
        {
          id: 'brand.accent', kind: 'color', label: 'Action colour', help: 'Used for what a customer can press: the order button and the buttons that add food. Black text must stay readable on it.',
          default: '#ff5a1f', contrastWith: '#111111', minContrast: 4.5,
          options: ['#ff5a1f', '#ffd23f', '#8ad4f5', '#ff8fb1'],
        },
      ],
    },
    {
      id: 'top',
      label: 'Top of the home page',
      description: 'The first screen: the pull, the big word behind it, one sentence, and one thing to order.',
      fields: [
        { id: 'top.word', kind: 'text', label: 'Big word', help: 'Stretches with the cheese. Up to nine letters from A to Z; anything else is set in the ordinary display letters.', default: 'JJUK', maxLength: 9, required: true },
        { id: 'top.headline', kind: 'text', label: 'Headline', help: 'One sentence.', default: 'Jjuk is the sound of cheese that won’t let go.', maxLength: 70, required: true },
        { id: 'top.item', kind: 'text', label: 'Dish to order first', help: 'The name of a dish on your menu, as you wrote it there (the English part is enough). If it is not on the menu or sold out, a link to the menu takes its place.', default: 'Mozzarella dog', maxLength: 80 },
        { id: 'top.button', kind: 'text', label: 'Words on the pull button', default: 'Pull the cheese', maxLength: 24, required: true },
        {
          id: 'top.pull', kind: 'image', label: 'The pull, wide',
          help: 'For computers and tablets: one thing pulled apart sideways, cut out on a transparent background (PNG or WebP), strands across the middle. The website finds the strands itself; a picture without them is simply shown.',
          minWidth: 1600, aspectRatio: 48 / 13, altRequired: true, required: true,
          default: photo('photos/pull-wide.png', 'A Korean mozzarella corn dog pulled apart sideways, with long strands of melted cheese between the two halves', 2560, 693),
        },
        {
          id: 'top.pullTall', kind: 'image', label: 'The pull, tall',
          help: 'For phones: the same thing pulled apart from top to bottom, cut out on a transparent background.',
          minWidth: 900, aspectRatio: 18 / 50, altRequired: true, required: true,
          default: photo('photos/pull-tall.png', 'A Korean mozzarella corn dog pulled apart from top to bottom, with long strands of melted cheese between the two halves', 900, 2500),
        },
      ],
    },
    {
      id: 'stall',
      label: 'How the menu is laid out',
      description: 'The dishes, prices and pictures come from your menu. Here you choose how each category looks. A category that is not listed gets a plain list.',
      fields: [
        {
          id: 'stall.blocks', kind: 'list', label: 'Category looks', help: 'One row per category. The order on the page follows your menu.', itemLabel: 'Category', max: 14,
          fields: [
            { id: 'category', kind: 'text', label: 'Category', help: 'Its name on your menu; the English part is enough.', default: '', maxLength: 60, required: true },
            { id: 'short', kind: 'text', label: 'Name on the tab', help: 'A shorter name for the bar. Empty: the category’s own name.', default: '', maxLength: 18 },
            {
              id: 'layout', kind: 'choice', label: 'Layout', default: 'list',
              options: [
                { value: 'rack', label: 'Rack: tall pictures standing side by side' }, { value: 'pans', label: 'Pans: very large round pictures' },
                { value: 'rolls', label: 'Rolls: long pictures and round ones' }, { value: 'cups', label: 'Cups: large pictures standing on the edge' },
                { value: 'skewers', label: 'Skewers: long pictures across the page' }, { value: 'pair', label: 'Pair: two large pictures' },
                { value: 'glasses', label: 'Glasses: tall photographs' }, { value: 'list', label: 'List: words only' },
              ],
            },
            {
              id: 'ground', kind: 'choice', label: 'Colour', default: 'white',
              options: [{ value: 'cheese', label: 'Cheese yellow' }, { value: 'tangerine', label: 'Tangerine' }, { value: 'sky', label: 'Sky blue' }, { value: 'black', label: 'Black' }, { value: 'white', label: 'White' }],
            },
          ],
          default: [
            { category: 'Corn dogs', short: 'Corn dogs', layout: 'rack', ground: 'cheese' },
            { category: 'Tteokbokki', short: 'Tteokbokki', layout: 'pans', ground: 'tangerine' },
            { category: 'Gimbap & mandu', short: 'Gimbap', layout: 'rolls', ground: 'sky' },
            { category: 'Fried chicken cups', short: 'Chicken', layout: 'cups', ground: 'black' },
            { category: 'Skewers', short: 'Skewers', layout: 'skewers', ground: 'white' },
            { category: 'Sweet', short: 'Sweet', layout: 'pair', ground: 'cheese' },
            { category: 'Drinks', short: 'Drinks', layout: 'glasses', ground: 'tangerine' },
          ],
        },
      ],
    },
    {
      id: 'notice',
      label: 'Note over the menu',
      description: 'One line for a special, a holiday or news. Switch it off when there is nothing to say.',
      visibility: 'notice.show',
      fields: [
        { id: 'notice.show', kind: 'toggle', label: 'Show the note', help: 'Turn off to hide the note above the menu without losing its words.', default: false },
        { id: 'notice.text', kind: 'text', label: 'Message', help: 'One sentence: what is new and when.', default: 'New in the fryer: the squid ink dog.', maxLength: 110, required: true },
      ],
    },
    {
      id: 'how',
      label: 'The “How to pull” page',
      description: 'The story page, also previewed on the home page. Three to five steps read best.',
      fields: [
        { id: 'how.title', kind: 'text', label: 'Heading', default: 'How to get the long one', maxLength: 44, required: true },
        {
          id: 'how.intro', kind: 'longText', label: 'Introduction', help: 'Two or three sentences above the steps.', maxLength: 360,
          default: 'Every dog leaves the fryer full of liquid cheese. What happens next is up to you.',
        },
        {
          id: 'how.steps', kind: 'list', label: 'Steps', help: 'In the order they happen. Up to six.', itemLabel: 'Step', min: 1, max: 6,
          fields: [
            { id: 'title', kind: 'text', label: 'Title', default: '', maxLength: 36, required: true },
            { id: 'text', kind: 'longText', label: 'Text', default: '', maxLength: 220 },
          ],
          default: [
            { title: 'Don’t wait', text: 'We batter and fry it when you order. The first few minutes are the stretchy ones, so eat it by the stall.' },
            { title: 'Bite the tip', text: 'One bite, straight through the crust. That is where the cheese lets the steam out.' },
            { title: 'Pull, slowly', text: 'Hold the stick still and move your head back. Fast snaps it. Slow gives you an arm’s length.' },
            { title: 'Dust, then dip', text: 'Sugar on the crust first, ketchup or honey mustard after. Sweet, salty, done.' },
          ],
        },
        {
          id: 'how.batter', kind: 'image', label: 'In the kitchen', help: 'Wide (3:2): the food being made.', minWidth: 1200, aspectRatio: 3 / 2, altRequired: true,
          default: photo('photos/batter.jpg', 'A battered corn dog being rolled in panko crumbs, with potato cubes in the next tray', 1600, 1067),
        },
      ],
    },
    {
      id: 'visit',
      label: 'The visit page',
      description: 'Hours, the address and delivery areas come from your restaurant settings. These are the words and the picture around them.',
      fields: [
        { id: 'visit.title', kind: 'text', label: 'Heading', default: 'Look for the orange tarp', maxLength: 44, required: true },
        {
          id: 'visit.body', kind: 'longText', label: 'Text', help: 'A few sentences about the place. Leave an empty line between paragraphs.', maxLength: 500,
          default: 'There is one counter and no chairs. Order at the front, wait by the broth tank, eat standing up.\n\nIf you ordered online, walk past the line and say your name at the left end of the counter.',
        },
        { id: 'visit.parking', kind: 'text', label: 'Getting here', help: 'Parking, transit or the nearest landmark.', default: 'Behind the brick laundry. Street parking on both sides; bikes can come all the way in.', maxLength: 120 },
        {
          id: 'visit.image', kind: 'image', label: 'The place', help: 'Wide (4:3): the stall, the counter or the front door. Also shown on the home page.', minWidth: 1200, aspectRatio: 4 / 3, altRequired: true,
          default: photo('photos/stall.jpg', 'A street food stall at night under an orange tarp: two cooks, a pan of tteokbokki and a rack of corn dogs', 1600, 1200),
        },
      ],
    },
    {
      id: 'footer',
      label: 'Footer',
      advanced: true,
      fields: [
        {
          id: 'footer.links', kind: 'list', label: 'Links', help: 'Up to five: email, phone, social pages. Each needs the words people see.', itemLabel: 'Link', max: 5,
          fields: [{ id: 'link', kind: 'link', label: 'Link', default: null, allow: ['https', 'mailto', 'tel'], required: true }],
          default: [{ link: { $t: 'link', href: 'mailto:hello@jjuk.example', label: 'Email us' } }],
        },
        { id: 'footer.note', kind: 'text', label: 'Small print', help: 'A short line at the bottom of every page, like an allergy note.', default: 'Everything fried shares two fryers. Allergens are listed on every dish; ask us if that matters to you.', maxLength: 140 },
      ],
    },
  ],
});
