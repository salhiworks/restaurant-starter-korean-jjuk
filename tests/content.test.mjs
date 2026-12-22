// The owner-editable content (engine contract C-8 to C-11): the schema loads, names this
// starter, stays owner-shaped, keeps its field ids, and every field is shown on the site.
//   npm test
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// Importing runs defineSiteContent, which throws when a default is invalid.
const { JJUK_CONTENT: schema } = await import('../src/content/schema.ts');
const lock = JSON.parse(fs.readFileSync(path.join(ROOT, 'restaurant-engine.lock.json'), 'utf8'));
const fields = schema.sections.flatMap((s) => s.fields);
const ids = fields.map((f) => f.id);

// Field ids are a contract with the values a restaurant has already published (C-10).
// Add a new field: add its id here and bump `version` in the schema.
// Remove a field: move its id to RETIRED, so it is never used again for something else.
const PUBLISHED = {
  version: 1,
  ids: [
    'brand.name:text', 'brand.sticker:text', 'brand.place:text', 'brand.accent:color',
    'top.word:text', 'top.headline:text', 'top.item:text', 'top.button:text', 'top.pull:image', 'top.pullTall:image',
    'stall.blocks:list',
    'notice.show:toggle', 'notice.text:text',
    'how.title:text', 'how.intro:longText', 'how.steps:list', 'how.batter:image',
    'visit.title:text', 'visit.body:longText', 'visit.parking:text', 'visit.image:image',
    'footer.links:list', 'footer.note:text',
  ],
};
const RETIRED = [];

function sourceFiles(dir) {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...sourceFiles(full));
    else if (/\.(ts|tsx)$/.test(e.name)) out.push(full);
  }
  return out;
}

test('the schema loads and names this starter (C-8)', () => {
  assert.equal(schema.starterId, lock.starterId, 'the schema and restaurant-engine.lock.json name the same starter');
  assert.ok(Number.isInteger(schema.version) && schema.version >= 1, 'the schema has a version');
  assert.ok(fields.length > 0, 'something is editable');
});

test('field ids are permanent; a change of fields bumps the version (C-10)', () => {
  assert.equal(new Set(ids).size, ids.length, 'no field id is used twice');
  const now = fields.map((f) => `${f.id}:${f.kind}`);
  for (const entry of PUBLISHED.ids) {
    const id = entry.split(':')[0];
    assert.ok(now.includes(entry) || !ids.includes(id), `"${id}" changed kind: give the new field a new id instead`);
    assert.ok(ids.includes(id), `"${id}" is gone: if that is deliberate, move it to RETIRED (its id may never be used again)`);
  }
  for (const id of RETIRED) assert.ok(!ids.includes(id), `"${id}" was retired and may not be used again`);
  const added = now.filter((e) => !PUBLISHED.ids.includes(e));
  assert.deepEqual(added, [], 'new fields: add them to PUBLISHED.ids and bump the schema version');
  assert.equal(schema.version, PUBLISHED.version, 'the schema version and the published list agree');
});

test('the schema stays small and owner-shaped (C-11)', () => {
  for (const s of schema.sections) {
    assert.ok(s.label && s.label.length <= 40, `section ${s.id} has a short label`);
    for (const f of s.fields) {
      assert.ok(f.label, `${f.id} has a label`);
      if (f.kind === 'text' || f.kind === 'longText') assert.ok(f.maxLength, `${f.id} has a maximum length`);
      if (f.kind === 'image') {
        assert.ok(f.minWidth >= 900, `${f.id} asks for a picture wide enough for the design`);
        assert.ok(f.altRequired, `${f.id} requires a description for people who cannot see it`);
        assert.ok(f.aspectRatio, `${f.id} keeps the design's shape`);
      }
      if (f.kind === 'color') assert.ok(f.contrastWith, `${f.id} is checked against the text it carries`);
      if (f.kind === 'list') assert.ok(f.max && f.max <= 50, `${f.id} is bounded`);
    }
  }
});

test('every field is shown on the site, read through the content hook (C-9)', () => {
  const code = sourceFiles(path.join(ROOT, 'src'))
    .filter((f) => !f.includes(`${path.sep}content${path.sep}schema.ts`) && !f.includes(`${path.sep}demo${path.sep}`))
    .map((f) => fs.readFileSync(f, 'utf8'))
    .join('\n');
  for (const id of ids) {
    const read = new RegExp(`(\\.(text|longText|image|list|on|color|link)\\(|\\[)'${id.replace('.', '\\.')}'`);
    assert.match(code, read, `${id} is declared but never rendered`);
  }
  assert.doesNotMatch(code, /dangerouslySetInnerHTML|\.innerHTML\s*=/, 'content is shown as text, never as HTML');
});
