// The three builds, for real (contract C-2, C-3, C-18, C-19; rubric M-2, M-8, M-13):
// - demo and preview are built WITH production values set, and embed none of them;
// - production refuses to build without its two public values, or with a secret;
// - production contains none of this starter's demo code or wording;
// - the static HTML carries the title, description, Open Graph tags and Restaurant data
//   from the content defaults; demo and preview are noindex, production is not;
// - the hosting files (.htaccess, vercel.json) serve deep links and keep assets/ 404.
//   npm test          (about half a minute: five Vite builds)
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, before, describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const VITE = path.join(ROOT, 'node_modules', 'vite', 'bin', 'vite.js');
// Shaped like real values, pointing nowhere. A demo or preview build must not embed them.
const PROBE_URL = 'https://jjukprobeabcdefghijk.supabase.co';
const PROBE_KEY = 'sb_publishable_jjukisolationprobe0000';
const { JJUK_CONTENT } = await import('../src/content/schema.ts');
const defaults = Object.fromEntries(JJUK_CONTENT.sections.flatMap((s) => s.fields).map((f) => [f.id, f.default]));

// Text only this starter's demo and preview code shows. None of it may reach production.
// (The engine's own MODE_NOTICES object stays in every bundle as unused data: an engine matter.)
const DEMO_ONLY = [
  'Reset the demo?', 'The demo is reset', 'Fill in sample details', 'No restaurant receives it and nothing is charged',
  'It lives in this browser only', 'View demo dashboard', 'Open the demo dashboard', 'The dashboard opens once',
  'AI illustrations', 'restaurant-engine-demo',
];

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'jjuk-builds-'));
after(() => fs.rmSync(tmp, { recursive: true, force: true }));

function build(mode, env) {
  const clean = { ...process.env };
  delete clean.VITE_SUPABASE_URL;
  delete clean.VITE_SUPABASE_PUBLISHABLE_KEY;
  const outDir = path.join(tmp, mode + '-' + Math.random().toString(36).slice(2, 8));
  const r = spawnSync(process.execPath, [VITE, 'build', '--mode', mode, '--outDir', outDir, '--emptyOutDir'], {
    cwd: ROOT, env: { ...clean, ...env }, encoding: 'utf8',
  });
  return { ok: r.status === 0, log: `${r.stdout}\n${r.stderr}`, dir: outDir };
}
const read = (dir, file) => fs.readFileSync(path.join(dir, file), 'utf8');
const assetsText = (dir) => fs.readdirSync(path.join(dir, 'assets')).filter((f) => /\.(js|css)$/.test(f)).map((f) => read(dir, `assets/${f}`)).join('\n');
const head = (html) => html.slice(0, html.indexOf('</head>'));
const jsonLd = (html) => JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);

for (const mode of ['demo', 'preview']) {
  describe(`${mode} build`, () => {
    let b;
    before(() => { b = build(mode, { VITE_SUPABASE_URL: PROBE_URL, VITE_SUPABASE_PUBLISHABLE_KEY: PROBE_KEY }); });

    test('builds, and its safety check passes', () => {
      assert.ok(b.ok, b.log);
      assert.match(b.log, new RegExp(`${mode} build checked: no Supabase client, no Supabase values, no secret-shaped strings`));
    });

    test('embeds none of the production values that were set (C-2)', () => {
      const all = [assetsText(b.dir), read(b.dir, 'index.html'), read(b.dir, 'vercel.json'), read(b.dir, '.htaccess')].join('\n');
      assert.ok(!all.includes(PROBE_URL) && !all.includes('jjukprobeabcdefghijk'), 'no Supabase URL');
      assert.ok(!all.includes(PROBE_KEY), 'no Supabase key');
    });

    test('is noindex: page, robots.txt and both hosting files (C-19, M-13)', () => {
      assert.match(head(read(b.dir, 'index.html')), /<meta name="robots" content="noindex, nofollow">/);
      assert.match(read(b.dir, 'robots.txt'), /^Disallow: \/$/m);
      assert.match(read(b.dir, '.htaccess'), /X-Robots-Tag "noindex, nofollow"/);
      assert.ok(JSON.parse(read(b.dir, 'vercel.json')).headers.flatMap((h) => h.headers).some((h) => h.key === 'X-Robots-Tag' && /noindex/.test(h.value)));
    });
  });
}

describe('production build', () => {
  let b;
  before(() => { b = build('production', { VITE_SUPABASE_URL: PROBE_URL, VITE_SUPABASE_PUBLISHABLE_KEY: PROBE_KEY }); });

  test('refuses to build without its two public values (C-3)', () => {
    const r = build('production', {});
    assert.ok(!r.ok, 'a production build without VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY must fail');
  });

  test('refuses a secret key in a VITE_ variable, without printing it (C-3)', () => {
    // Put together at run time, so no secret-shaped string sits in the source (check:secrets stays
    // clean, and so would a host's push protection). The value is a made-up test string.
    const secret = ['sb', 'secret', 'jjukprobe0000000000000000000'].join('_');
    const r = build('production', { VITE_SUPABASE_URL: PROBE_URL, VITE_SUPABASE_PUBLISHABLE_KEY: secret });
    assert.ok(!r.ok, 'a secret key must be refused');
    assert.ok(!r.log.includes(secret), 'the refusal does not echo the value');
  });

  test('builds, and its safety check passes (M-2)', () => {
    assert.ok(b.ok, b.log);
    assert.match(b.log, /production build checked: no demo engine, no secret-shaped strings/);
  });

  test('the storefront loads no sign-in code; the dashboard chunk holds it (engine 1.0.0-beta.1, E-8)', () => {
    const html = read(b.dir, 'index.html');
    const entry = /<script type="module"[^>]* src="\/assets\/([^"]+\.js)"/.exec(html)?.[1];
    assert.ok(entry, 'the entry script');
    const eager = new Set(); const queue = [entry];
    while (queue.length) {
      const f = queue.shift();
      if (eager.has(f)) continue;
      eager.add(f);
      for (const m of read(b.dir, `assets/${f}`).matchAll(/(?:\bimport|\bexport)\s*(?:[^"'();]*?\bfrom\s*)?["']\.\/([^"']+\.js)["']/g)) queue.push(m[1]);
    }
    const AUTH = ['auth/v1', 'grant_type=', 'realtime/v1', 'detectSessionInUrl'];
    const eagerText = [...eager].map((f) => read(b.dir, `assets/${f}`)).join('\n');
    for (const m of AUTH) assert.ok(!eagerText.includes(m), `storefront pages do not load "${m}"`);
    const lazy = fs.readdirSync(path.join(b.dir, 'assets')).filter((f) => f.endsWith('.js') && !eager.has(f));
    assert.ok(lazy.some((f) => AUTH.every((m) => read(b.dir, `assets/${f}`).includes(m))), 'Supabase Auth loads with the dashboard');
  });

  test('contains none of this starter’s demo code or wording (docs/DEMO-PRESENTATION.md)', () => {
    const js = assetsText(b.dir);
    const found = DEMO_ONLY.filter((s) => js.includes(s));
    assert.deepEqual(found, []);
    assert.ok(js.includes('Place order') && js.includes('Restaurant dashboard'), 'the production words are there');
  });

  test('keeps a quiet AI-picture line for sites that still use a bundled picture (docs/ASSET-POLICY.md)', () => {
    assert.ok(assetsText(b.dir).includes('Illustrative food pictures made with AI.'));
  });

  test('the HTML the server sends is right with the defaults: title, description, Open Graph, Restaurant (C-9, M-8, M-13)', () => {
    const html = head(read(b.dir, 'index.html'));
    assert.doesNotMatch(html, /name="robots"/, 'production is indexable');
    const title = html.match(/<title>([^<]+)<\/title>/)?.[1] ?? '';
    assert.ok(title.startsWith(defaults['brand.name']), `the title starts with the restaurant's name (${title})`);
    assert.match(html, /<meta name="description" content="[^"]{50,}">/);
    for (const p of ['og:type', 'og:site_name', 'og:title', 'og:description', 'og:image', 'og:image:alt']) {
      assert.match(html, new RegExp(`<meta property="${p}" content="[^"]+">`), p);
    }
    const ld = jsonLd(html);
    assert.equal(ld['@type'], 'Restaurant');
    assert.equal(ld.name, defaults['brand.name']);
    assert.ok(ld.address?.streetAddress && ld.telephone, 'address and telephone');
  });

  test('robots.txt keeps the dashboard and tracking pages out of search engines', () => {
    const robots = read(b.dir, 'robots.txt');
    assert.match(robots, /^Disallow: \/admin$/m);
    assert.match(robots, /^Disallow: \/track$/m);
    assert.doesNotMatch(robots, /^Disallow: \/$/m);
  });

  test('hosting files: deep links serve the site, assets/ stays 404, no referrer (C-18)', () => {
    const ht = read(b.dir, '.htaccess');
    assert.match(ht, /RewriteRule \^assets\/ - \[L\]/, 'a missing asset is not answered with the page');
    assert.match(ht, /RewriteCond %\{REQUEST_FILENAME\} !-f[\s\S]*RewriteRule \^ index\.html \[L\]/, 'unknown paths serve index.html');
    assert.match(ht, /Referrer-Policy "no-referrer"/);
    assert.doesNotMatch(ht, /X-Robots-Tag/, 'production is indexable');
    const vercel = JSON.parse(read(b.dir, 'vercel.json'));
    assert.deepEqual(vercel.rewrites, [{ source: '/((?!assets/).*)', destination: '/index.html' }]);
    assert.ok(!vercel.headers.flatMap((h) => h.headers).some((h) => h.key === 'X-Robots-Tag'), 'production is indexable');
  });
});
