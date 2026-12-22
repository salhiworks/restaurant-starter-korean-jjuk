#!/usr/bin/env node
// Builds Jjuk's demo fixture from REAL engine output (contract C-16).
//
// It creates a throwaway database on the engine's LOCAL stack (Postgres
// template + PostgREST + Supabase Auth, all on this computer), configures the
// fictional restaurant through the engine's own owner API — exactly what an
// owner would do in the dashboard — and snapshots what the database returns:
// the admin menu, settings and configuration. It also records real quotes for
// varied carts (src/demo/parity.json) so the demo engine can be checked
// against the database (tests/demo-parity.test.mjs).
//
// Needs the engine's private workspace (the sibling restaurant-engine repo,
// with `npm run db:start` running):
//   RTE_WORKSPACE=../../../restaurant-engine npm run snapshot-fixture
// Local only; it never contacts a hosted service. Fictional business,
// reserved example domains, 555-01xx phone numbers.
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const site = path.resolve(here, '..');
const workspace = path.resolve(process.env.RTE_WORKSPACE || path.join(site, '..', '..', '..', 'restaurant-engine'));
if (!fs.existsSync(path.join(workspace, 'testing', 'local-stack', 'gateway.mjs'))) {
  console.error(`The engine workspace was not found at ${workspace}. Set RTE_WORKSPACE.`);
  process.exit(1);
}
// An isolated database, state file and ports: never the engine's own preview.
const DB = 'rte_jjuk_fixture';
process.env.RTE_HARNESS_DB = DB;
process.env.RTE_HARNESS_STATE = path.join(os.tmpdir(), 'rte-jjuk-fixture.json');
process.env.RTE_HARNESS_GATEWAY_PORT = '55041';
process.env.RTE_HARNESS_POSTGREST_PORT = '55042';
process.env.RTE_HARNESS_AUTH_PORT = '55043';
const { prepareDatabase, startStack } = await import(path.join(workspace, 'testing', 'local-stack', 'gateway.mjs'));
const H = await import(path.join(workspace, 'apps', 'admin-harness', 'scripts', 'harness.mjs'));

const OWNER = { email: 'owner@jjuk.example', password: 'jjuk-owner-local-only' };
const PHOTOS = JSON.parse(fs.readFileSync(path.join(site, 'src', 'demo', 'photos.json'), 'utf8'));

await prepareDatabase(DB, { fresh: true, auth: true });
const stack = await startStack({ database: DB, auth: true, siteUrl: 'http://127.0.0.1:5780', gatewayPort: 55041, postgrestPort: 55042, authPort: 55043 });
try {
  const service = H.serviceClient();
  const created = await service.auth.admin.createUser({ email: OWNER.email, password: OWNER.password, email_confirm: true });
  if (created.error) throw new Error(created.error.message);
  await H.superuser((db) => db.query("select restaurant.grant_role($1, 'owner')", [OWNER.email]));
  const owner = await H.signedIn(OWNER);
  const call = (fn, args) => H.call(owner, fn, args);

  // ---- The business -------------------------------------------------------
  await call('restaurant_admin_update_settings', {
    p_patch: {
      businessName: 'Jjuk', phone: '+14045550158', email: 'hello@jjuk.example',
      addressLine1: '88 Tarp Alley', locality: 'Atlanta', region: 'GA', postcode: '30312', countryCode: 'US',
      currency: 'USD', locale: 'en-US', timeZone: 'America/New_York',
      pickupEnabled: true, pickupPrepMinutes: 10, deliveryEnabled: true, deliveryPrepMinutes: 35,
      acceptanceMode: 'manual', acceptanceExpiryMinutes: 10, laterTodayEnabled: true, scheduledDaysAhead: 3, slotMinutes: 15,
      // A fictional combined rate for prepared food (the owner sets the real one).
      taxMode: 'exclusive', taxRatePpm: 89000, taxLabel: 'Sales tax', taxDeliveryFee: false,
    },
  });
  const P = (weekday, opens, closes) => ({ weekday, opens, closes });
  // A street stall's day: from lunch until late, past midnight on Friday and Saturday, closed on Monday.
  await call('restaurant_admin_save_hours', {
    p_kind: 'opening',
    p_hours: [P(2, '11:30', '22:00'), P(3, '11:30', '22:00'), P(4, '11:30', '23:00'), P(5, '11:30', '01:00'), P(6, '11:30', '01:00'), P(7, '12:00', '21:00')],
  });
  // Online ordering around the clock, so the DEMO takes orders whenever someone
  // tries it (a demo convenience: a real restaurant sets its own ordering hours).
  await call('restaurant_admin_save_hours', { p_kind: 'ordering', p_hours: [1, 2, 3, 4, 5, 6, 7].map((d) => P(d, '00:00', '00:00')) });
  await call('restaurant_admin_save_zone', { p_zone: { name: 'Old Fourth Ward', fee: 299, minimum: 1500, freeOver: 4000, active: true } });
  await call('restaurant_admin_save_zone', { p_zone: { name: 'Inman Park', fee: 349, minimum: 1800, active: true, postcodes: [{ postcode: '30307' }] } });
  await call('restaurant_admin_save_zone', { p_zone: { name: 'East Atlanta', fee: 499, minimum: 2500, active: true, postcodes: [{ postcode: '30316' }] } });
  await call('restaurant_admin_save_zone', { p_zone: { name: 'West End', fee: 549, minimum: 3000, active: false, postcodes: [{ postcode: '30310' }] } });
  await call('restaurant_admin_save_payment_methods', { p_methods: [{ code: 'cash', enabled: true, pickup: true, delivery: true }, { code: 'card_in_person', enabled: true, pickup: true, delivery: true }] });

  // ---- Option groups --------------------------------------------------------
  // What an option brings into a dish. Every dish that offers it says "may contain",
  // so a choice never adds an allergen the page did not mention.
  const BRINGS = {
    'Melted mozzarella': ['milk'],
    'Boiled egg': ['eggs'],
    'Fried mandu (2)': ['gluten', 'soybeans', 'sesame', 'eggs'],
    'Ramyeon noodles': ['gluten'],
    'Extra fish cake': ['fish', 'gluten', 'eggs', 'crustaceans'],
    'Honey mustard': ['mustard', 'eggs'],
    'Gochujang mayo': ['eggs', 'soybeans', 'gluten'],
    'Ranch': ['milk', 'eggs'],
    'Condensed milk': ['milk'],
    'Cheese powder': ['milk'],
  };
  const broughtBy = new Map();
  const group = async (g) => {
    const { id } = await call('restaurant_admin_save_modifier_group', { p_group: g });
    broughtBy.set(id, g.options.flatMap((x) => BRINGS[x.name] ?? []));
    return id;
  };
  const withOptions = (i) => {
    if (!i.allergens) return i;
    const stated = new Set(i.allergens.map((x) => x.code));
    const added = [...new Set((i.groupIds ?? []).flatMap((id) => broughtBy.get(id) ?? []))].filter((code) => !stated.has(code));
    // A dish is not called gluten-free or dairy-free when one of its own options is not.
    const off = [added.includes('gluten') && 'gluten_free', added.includes('milk') && 'dairy_free'];
    return {
      ...i,
      allergens: [...i.allergens, ...added.map((code) => ({ code, level: 'may_contain' }))],
      ...(i.dietaryTags ? { dietaryTags: i.dietaryTags.filter((tag) => !off.includes(tag)) } : {}),
    };
  };
  const o = (name, priceDelta = 0, isDefault = false) => ({ name, priceDelta, isDefault });
  const filling = await group({ name: 'Filling', min: 1, max: 1, options: [o('All mozzarella', 0, true), o('Half mozzarella, half beef frank'), o('Beef frank')] });
  const coat = await group({ name: 'Coat', description: 'What it is rolled in before the fryer.', min: 1, max: 1, options: [o('Panko crumbs', 0, true), o('Potato cubes', 100), o('Crushed ramyeon', 75)] });
  const dust = await group({ name: 'Dust', description: 'Goes on while it is still hot.', min: 1, max: 1, options: [o('Sugar', 0, true), o('Cinnamon sugar'), o('Cheese powder', 50), o('No dust')] });
  const dip = await group({ name: 'Dip', description: 'On the side, up to three.', min: 0, max: 3, options: [o('Ketchup'), o('Honey mustard', 50), o('Gochujang mayo', 75), o('Sweet chili', 50), o('Condensed milk', 50)] });
  const heat = await group({ name: 'Heat', min: 1, max: 1, options: [o('Mild 순한맛'), o('Medium 보통맛', 0, true), o('Hot 매운맛'), o('Very hot 아주 매운맛')] });
  const pan = await group({ name: 'Add to the pan', description: 'Up to four.', min: 0, max: 4, options: [o('Melted mozzarella', 250), o('Boiled egg', 150), o('Fried mandu (2)', 250), o('Ramyeon noodles', 250), o('Extra fish cake', 200)] });
  const cook = await group({ name: 'Cooked', min: 1, max: 1, options: [o('Steamed 찐만두', 0, true), o('Pan-fried 군만두')] });
  const chickenDip = await group({ name: 'Dip', description: 'Up to two.', min: 0, max: 2, options: [o('Gochujang mayo', 75), o('Honey mustard', 50), o('Ranch', 75)] });
  const pickles = await group({ name: 'On the side', min: 0, max: 1, options: [o('Pickled radish 치킨무', 150)] });
  const bung = await group({ name: 'Inside', min: 1, max: 1, options: [o('Sweet red bean 팥', 0, true), o('Custard 슈크림')] });
  const boxA = await group({ name: 'First dog', min: 1, max: 1, options: [o('Mozzarella', 0, true), o('Half & half'), o('Potato', 75), o('Ramyeon', 50), o('Squid ink', 75)] });
  const boxB = await group({ name: 'Second dog', min: 1, max: 1, options: [o('Mozzarella'), o('Half & half', 0, true), o('Potato', 75), o('Ramyeon', 50), o('Squid ink', 75)] });
  const boxC = await group({ name: 'Third dog', min: 1, max: 1, options: [o('Mozzarella'), o('Half & half'), o('Potato', 75, true), o('Ramyeon', 50), o('Squid ink', 75)] });

  // ---- Menu -------------------------------------------------------------------
  // A dish carries its Korean name after its English one, in one field: the kitchen ticket, the
  // order and the dashboard show both, and the website sets the Korean in its own lettering.
  const cat = async (c) => (await call('restaurant_admin_save_category', { p_category: c })).id;
  const dogs = await cat({ name: 'Corn dogs 핫도그', description: 'Rice-flour batter, on a stick, fried when you order.' });
  const ddeok = await cat({ name: 'Tteokbokki 떡볶이', description: 'Chewy rice cakes simmered in sauce, with fish cake and scallion.' });
  const rolls = await cat({ name: 'Gimbap & mandu 김밥 · 만두', description: 'Rolled and folded every morning.' });
  const chicken = await cat({ name: 'Fried chicken cups 컵치킨', description: 'Boneless thigh, fried twice, in a cup you can walk with.' });
  const sticks = await cat({ name: 'Skewers 꼬치', description: 'One stick, one hand.' });
  const sweet = await cat({ name: 'Sweet 간식', description: 'Hot off the iron.' });
  const drinks = await cat({ name: 'Drinks 음료' });

  const A = (codes, may = []) => ({ allergenInfo: 'provided', allergens: [...codes.map((code) => ({ code, level: 'contains' })), ...may.map((code) => ({ code, level: 'may_contain' }))] });
  const v = (name, price) => ({ name, price });
  const ids = {};
  const item = async (i) => { ids[i.name] = (await call('restaurant_admin_save_item', { p_item: { allowInstructions: true, ...withOptions(i) } })).id; return ids[i.name]; };
  const DOG = ['gluten', 'milk', 'eggs', 'soybeans'];
  const FRYER = ['molluscs', 'crustaceans'];
  await item({ categoryId: dogs, name: 'Mozzarella dog 치즈 핫도그', description: 'Nothing inside but mozzarella. This is the one that stretches.', price: 650, groupIds: [coat, dust, dip], ...A(DOG, FRYER), dietaryTags: ['vegetarian'], maxQuantity: 12 });
  await item({ categoryId: dogs, name: 'Half & half dog 반반 핫도그', description: 'Mozzarella on top, beef frank below.', price: 650, groupIds: [coat, dust, dip], ...A(DOG, FRYER), maxQuantity: 12 });
  await item({ categoryId: dogs, name: 'Potato dog 감자 핫도그', description: 'Rolled in potato cubes that fry into the crust.', price: 750, groupIds: [filling, dust, dip], ...A(DOG, FRYER), maxQuantity: 12 });
  await item({ categoryId: dogs, name: 'Ramyeon dog 라면 핫도그', description: 'Crushed ramyeon noodles for a coat. The loudest one.', price: 725, groupIds: [filling, dust, dip], ...A(DOG, FRYER), maxQuantity: 12 });
  await item({ categoryId: dogs, name: 'Squid ink dog 먹물 핫도그', description: 'Black batter, white cheese.', price: 750, groupIds: [filling, dust, dip], ...A([...DOG, 'molluscs'], ['crustaceans']), maxQuantity: 12 });
  await item({ categoryId: dogs, name: 'Three-dog box 핫도그 세트', description: 'Any three, boxed, with sugar on.', price: 1850, groupIds: [boxA, boxB, boxC, dip], ...A(DOG, FRYER), maxQuantity: 6 });

  await item({ categoryId: ddeok, name: 'Tteokbokki 떡볶이', description: 'The red one: gochujang, gochugaru, anchovy broth.', variants: [v('For one', 950), v('To share', 1650)], groupIds: [heat, pan], ...A(['gluten', 'fish', 'soybeans'], ['crustaceans', 'eggs']), dietaryTags: ['spicy'], maxQuantity: 8 });
  await item({ categoryId: ddeok, name: 'Rosé tteokbokki 로제 떡볶이', description: 'Gochujang and cream, with bacon. Gentler, richer.', variants: [v('For one', 1150), v('To share', 1950)], groupIds: [heat, pan], ...A(['gluten', 'fish', 'soybeans', 'milk'], ['crustaceans', 'eggs']), maxQuantity: 8 });
  await item({ categoryId: ddeok, name: 'Soy tteokbokki 간장 떡볶이', description: 'Soy, beef and mushrooms. No chili at all.', variants: [v('For one', 1050), v('To share', 1850)], groupIds: [pan], ...A(['gluten', 'soybeans', 'sesame'], ['fish']), maxQuantity: 8 });

  await item({ categoryId: rolls, name: 'Bulgogi gimbap 불고기 김밥', description: 'Soy-marinated beef, spinach, carrot, egg and yellow radish.', price: 1050, ...A(['gluten', 'eggs', 'soybeans', 'sesame']), maxQuantity: 10 });
  await item({ categoryId: rolls, name: 'Tuna mayo gimbap 참치 김밥', description: 'Tuna and mayo wrapped in a perilla leaf.', price: 975, ...A(['fish', 'eggs', 'soybeans', 'sesame', 'mustard'], ['gluten']), maxQuantity: 10 });
  await item({ categoryId: rolls, name: 'Vegetable gimbap 야채 김밥', description: 'Spinach, carrot, burdock, cucumber, egg, yellow radish.', price: 875, ...A(['eggs', 'soybeans', 'sesame'], ['gluten']), dietaryTags: ['vegetarian'], maxQuantity: 10 });
  await item({ categoryId: rolls, name: 'Pork mandu 고기만두', description: 'Pork, chive and glass noodle, with soy and vinegar.', variants: [v('6 pieces', 850), v('10 pieces', 1275)], groupIds: [cook], ...A(['gluten', 'soybeans', 'sesame'], ['eggs']), maxQuantity: 10 });
  await item({ categoryId: rolls, name: 'Kimchi mandu 김치만두', description: 'The same fold with chopped kimchi. Some heat.', variants: [v('6 pieces', 875), v('10 pieces', 1300)], groupIds: [cook], ...A(['gluten', 'soybeans', 'sesame', 'fish'], ['eggs', 'crustaceans']), dietaryTags: ['spicy'], maxQuantity: 10 });

  await item({ categoryId: chicken, name: 'Yangnyeom chicken 양념치킨', description: 'Sticky, sweet and red, with crushed peanuts.', variants: [v('Cup', 895), v('Bucket', 1895)], groupIds: [heat, pickles, chickenDip], ...A(['gluten', 'soybeans', 'peanuts', 'sesame'], ['milk', 'eggs']), dietaryTags: ['spicy'], maxQuantity: 8 });
  await item({ categoryId: chicken, name: 'Soy garlic chicken 간장치킨', description: 'Brushed, not drowned, so it stays crisp.', variants: [v('Cup', 895), v('Bucket', 1895)], groupIds: [pickles, chickenDip], ...A(['gluten', 'soybeans', 'sesame'], ['milk', 'eggs']), maxQuantity: 8 });
  await item({ categoryId: chicken, name: 'Plain fried chicken 후라이드치킨', description: 'Salt, pepper, crunch.', variants: [v('Cup', 825), v('Bucket', 1795)], groupIds: [pickles, chickenDip], ...A(['gluten'], ['milk', 'eggs', 'soybeans']), maxQuantity: 8 });

  await item({ categoryId: sticks, name: 'Fish cake skewer 어묵꼬치', description: 'Folded on the stick, in hot anchovy broth.', price: 350, ...A(['fish', 'gluten', 'soybeans'], ['crustaceans']), maxQuantity: 12 });
  await item({ categoryId: sticks, name: 'Sotteok sotteok 소떡소떡', description: 'Sausage, rice cake, sausage, rice cake. Sweet chili glaze.', price: 525, ...A(['soybeans', 'milk'], ['gluten']), maxQuantity: 12 });
  await item({ categoryId: sticks, name: 'Chicken skewer 닭꼬치', description: 'Charred thigh and scallion, brushed with soy.', price: 595, ...A(['soybeans', 'gluten', 'sesame']), maxQuantity: 12 });

  await item({ categoryId: sweet, name: 'Hotteok 호떡', description: 'A pan-fried pancake with brown sugar, cinnamon and seeds melted inside.', price: 450, ...A(['gluten', 'milk'], ['peanuts', 'nuts', 'sesame']), dietaryTags: ['vegetarian'], maxQuantity: 12 });
  await item({ categoryId: sweet, name: 'Bungeoppang 붕어빵', description: 'Three little fish. No fish in them.', price: 650, groupIds: [bung], ...A(['gluten', 'milk', 'eggs'], ['soybeans']), dietaryTags: ['vegetarian'], maxQuantity: 12 });

  await item({ categoryId: drinks, name: 'Yuja ade 유자에이드', description: 'Yuja citrus, honey, soda.', price: 495, ...A([]), dietaryTags: ['vegetarian', 'dairy_free'], maxQuantity: 10 });
  await item({ categoryId: drinks, name: 'Banana milk 바나나우유', price: 395, ...A(['milk']), dietaryTags: ['vegetarian'], maxQuantity: 10 });
  await item({ categoryId: drinks, name: 'Sikhye 식혜', description: 'Cold, sweet rice drink with rice at the bottom.', price: 425, ...A([], ['gluten']), dietaryTags: ['vegan'], maxQuantity: 10 });
  await item({ categoryId: drinks, name: 'Iced barley tea 보리차', price: 295, ...A(['gluten']), dietaryTags: ['vegan'], maxQuantity: 10 });
  await item({ categoryId: drinks, name: 'Bottled water 생수', price: 250, ...A([]), dietaryTags: ['vegan', 'gluten_free'], maxQuantity: 10 });

  // Tonight: the vegetable gimbap and the big pan of soy tteokbokki are gone (the engine marks them; the site only shows it).
  const adminMenu = await call('restaurant_admin_get_menu');
  const all = () => adminMenu.categories.flatMap((c) => c.items);
  const find = (name) => all().find((i) => i.id === ids[name]);
  const SOLD_OUT_ITEM = 'Vegetable gimbap 야채 김밥';
  // Sold out "until I turn it back on", so the demo's examples never expire (a dated "available again"
  // time would quietly end them). Real restaurants choose their own; production behaviour is unchanged.
  await call('restaurant_admin_set_sold_out', { p_kind: 'variant', p_id: find('Soy tteokbokki 간장 떡볶이').variants.find((x) => x.name === 'To share').id, p_until: 'indefinitely' });
  await call('restaurant_admin_set_sold_out', { p_kind: 'item', p_id: ids[SOLD_OUT_ITEM], p_until: 'indefinitely' });
  // The engine opens online ordering only after one test order went through the kitchen.
  const tcart = { fulfillment: { method: 'pickup' }, lines: [{ itemId: ids['Hotteok 호떡'], quantity: 1 }] };
  const tq = await call('restaurant_admin_quote_test_order', { p_cart: tcart });
  const tr = await call('restaurant_admin_place_test_order', {
    p_request: { idempotencyKey: crypto.randomBytes(32).toString('base64url'), cart: tcart, quoteFingerprint: tq.fingerprint, customer: { name: 'Test order', phone: '+14045550100', email: OWNER.email }, paymentMethod: 'cash' },
  });
  const tid = await H.idOf(owner, tr.code);
  for (const to of ['accepted', 'preparing', 'ready', 'completed']) await H.transition(owner, tid, to);
  await call('restaurant_admin_open_ordering');

  // ---- Snapshot -------------------------------------------------------------
  const menu = await call('restaurant_admin_get_menu');
  const settings = await call('restaurant_admin_get_settings');
  const configuration = await call('restaurant_admin_get_configuration');
  // Photos are the starter's own files (public/photos), listed by item name in src/demo/photos.json.
  const missingPhotos = [];
  for (const c of menu.categories) for (const i of c.items) {
    const file = PHOTOS.items[i.name];
    if (file) {
      if (!fs.existsSync(path.join(site, 'public', file))) missingPhotos.push(file);
      i.image = file;
    }
  }
  const pick = (x, keys) => Object.fromEntries(keys.map((k) => [k, x[k]]));
  const fixture = {
    format: 'restaurant-engine-demo-fixture@1',
    source: 'Snapshot of restaurant_admin_get_menu / _get_settings / _get_configuration from a local engine database configured by scripts/snapshot-fixture.mjs (fictional data).',
    menu: { ...menu, revision: 1 },
    settings: pick(settings, ['businessName', 'phone', 'email', 'addressLine1', 'addressLine2', 'locality', 'region', 'postcode', 'countryCode',
      'currency', 'locale', 'timeZone', 'taxMode', 'taxRatePpm', 'taxLabel', 'taxDeliveryFee', 'acceptanceMode', 'acceptanceExpiryMinutes',
      'emailRequired', 'pickupEnabled', 'pickupPrepMinutes', 'pickupMinimum', 'deliveryEnabled', 'deliveryPrepMinutes', 'laterTodayEnabled',
      'scheduledDaysAhead', 'slotMinutes', 'slotCapacity', 'maxLines', 'maxQuantityPerLine', 'maxItemsPerOrder', 'maxOpenOrdersPerPhone',
      'ordersPerHourCap', 'retentionDays', 'trackingAccessDays']),
    configuration: { hours: configuration.hours, closures: [], deliveryZones: configuration.deliveryZones, paymentMethods: configuration.paymentMethods },
  };

  // ---- Parity evidence: the public menu and real quotes for varied carts ----
  const visitor = H.client();
  const publicMenu = await H.call(visitor, 'restaurant_get_menu');
  const status = await H.call(visitor, 'restaurant_get_ordering_status');
  const orderable = publicMenu.categories.flatMap((c) => c.items).filter((i) => i.available && (i.variants.length ? i.variants.some((x) => x.available) : i.price !== null));
  let seed = 41;
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const choice = (a) => a[Math.floor(rand() * a.length)];
  const zones = status.methods.delivery.zones ?? [];
  const carts = [];
  for (let n = 0; n < 60; n++) {
    const lines = [];
    for (let k = 0, count = 1 + Math.floor(rand() * 4); k < count; k++) {
      const it = choice(orderable);
      const line = { itemId: it.id, quantity: 1 + Math.floor(rand() * 3) };
      if (it.variants.length) line.variantId = choice(it.variants.filter((x) => x.available)).id;
      const options = [];
      for (const g of it.modifierGroups) {
        const avail = g.options.filter((x) => x.available);
        const want = Math.max(g.min, Math.floor(rand() * 3));
        for (const op of avail.slice(0, Math.min(want, g.max ?? want, avail.length))) options.push(op.id);
      }
      if (options.length) line.options = options;
      lines.push(line);
    }
    const zone = choice(zones);
    carts.push({ fulfillment: n % 3 === 0 && zone ? { method: 'delivery', zoneId: zone.id, ...(zone.postcodeRequired ? { postcode: zone.name === 'East Atlanta' ? '30316' : '30307' } : {}) } : { method: 'pickup' }, lines });
  }
  const sized = orderable.find((i) => i.variants.length);
  carts.push({ fulfillment: { method: 'pickup' }, lines: [{ itemId: sized.id, quantity: 1 }] }); // a missing size: refused
  carts.push({ fulfillment: { method: 'pickup' }, lines: [{ itemId: ids[SOLD_OUT_ITEM], quantity: 1 }] }); // sold out: refused
  carts.push({ fulfillment: { method: 'pickup' }, lines: [] });
  const quotes = [];
  for (const cart of carts) {
    const { data } = await visitor.rpc('restaurant_quote', { p_cart: cart });
    quotes.push({ cart, answer: data });
  }

  fs.writeFileSync(path.join(site, 'src', 'demo', 'fixture.json'), `${JSON.stringify(fixture, null, 2)}\n`);
  fs.writeFileSync(path.join(site, 'src', 'demo', 'parity.json'), `${JSON.stringify({ publicMenu, quotes }, null, 2)}\n`);
  const items = menu.categories.reduce((n, c) => n + c.items.length, 0);
  console.log(`Wrote src/demo/fixture.json: ${menu.categories.length} categories, ${items} items, ${menu.modifierGroups.length} option groups, ${configuration.deliveryZones.length} delivery areas.`);
  console.log(`Wrote src/demo/parity.json: ${quotes.length} real quotes (${quotes.filter((q) => q.answer.ok).length} priced, ${quotes.filter((q) => !q.answer.ok).length} refused).`);
  if (missingPhotos.length) console.log(`Photos listed but not in public/: ${missingPhotos.join(', ')}`);
} finally {
  await stack.stop();
  await H.superuser(async () => {}).catch(() => {});
}
process.exit(0);
