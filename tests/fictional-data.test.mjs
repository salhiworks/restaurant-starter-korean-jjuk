// Fictional data only (contract C-16): Jjuk is a demonstration business. Phone
// numbers stay in the 555-0100…0199 range kept for fiction, email addresses and links use
// reserved example domains, and the demo restaurant is the engine's own snapshot.
//   npm test
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function textFiles(dir) {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...textFiles(full));
    else if (/\.(ts|tsx|json|html|css)$/.test(e.name)) out.push(full);
  }
  return out;
}
const sources = [...textFiles(path.join(ROOT, 'src')), path.join(ROOT, 'index.html')]
  .map((file) => ({ file: path.relative(ROOT, file), text: fs.readFileSync(file, 'utf8') }));

const RESERVED_DOMAIN = /(?:^|\.)(?:example\.(?:com|net|org)|[a-z0-9-]+\.(?:example|test|invalid|localhost))$/i;
// Addresses that are names of standards, not places anyone is sent.
const STANDARDS = new Set(['schema.org', 'www.w3.org']);

test('phone numbers are fictional (555-0100 to 555-0199)', () => {
  const bad = [];
  for (const { file, text } of sources) {
    for (const m of text.matchAll(/(?:\+?1[\s.-]?)?\(?\b(\d{3})\)?[\s.-]?(\d{3})[\s.-](\d{4})\b/g)) {
      const [, , exchange, line] = m;
      if (exchange !== '555' || Number(line) < 100 || Number(line) > 199) bad.push(`${file}: ${m[0].trim()}`);
    }
  }
  assert.deepEqual(bad, []);
});

test('email addresses use reserved example domains', () => {
  const bad = [];
  for (const { file, text } of sources) {
    for (const m of text.matchAll(/[A-Za-z0-9._%+-]+@([A-Za-z0-9.-]+\.[A-Za-z]{2,})/g)) {
      if (!RESERVED_DOMAIN.test(m[1])) bad.push(`${file}: ${m[0]}`);
    }
  }
  assert.deepEqual(bad, []);
});

test('links go nowhere real (reserved domains, or the names of standards)', () => {
  const bad = [];
  for (const { file, text } of sources) {
    for (const m of text.matchAll(/https?:\/\/([^/\s'"`<>)]+)/g)) {
      const host = m[1].toLowerCase();
      if (!RESERVED_DOMAIN.test(host) && !STANDARDS.has(host)) bad.push(`${file}: ${m[0]}`);
    }
  }
  assert.deepEqual(bad, []);
});

test('the demo restaurant is the engine’s snapshot, in its own format', () => {
  const fixture = JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'demo', 'fixture.json'), 'utf8'));
  assert.ok(fixture.format, 'the fixture says its format');
  assert.ok(fixture.menu && fixture.settings && fixture.configuration, 'menu, settings and configuration come from the snapshot');
});

test('the demo keeps its sold-out examples: sold out until turned back on, never until a date', () => {
  const fixture = JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'demo', 'fixture.json'), 'utf8'));
  const soldOut = [];
  for (const c of fixture.menu.categories) for (const i of c.items) {
    if (i.available === false) soldOut.push(i);
    for (const v of i.variants ?? []) if (v.available === false) soldOut.push(v);
  }
  assert.ok(soldOut.length >= 2, 'a sold-out dish and a sold-out size to show');
  assert.deepEqual(soldOut.filter((x) => x.availableAgainAt !== null).map((x) => x.name), [], 'no "available again" date that would end them');
});
