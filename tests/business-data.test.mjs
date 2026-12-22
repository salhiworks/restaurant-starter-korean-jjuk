// Business data comes from the engine (contract C-5, rubric M-3): menu, prices, currency,
// hours and order status are read from the engine, never written into the website's code.
// This catches the usual slips: a typed price, a currency, an opening time, a clock check.
//   npm test
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'src');

const RULES = [
  ['a price or amount', /\$\s?\d|\b\d+\.\d\d\s?(?:USD|EUR|GBP|dollars?)\b/i],
  ['a currency code', /['"`](?:USD|EUR|GBP|CAD|AUD|JPY|CHF|MAD|AED|INR)['"`]/],
  ['a clock time', /\b\d{1,2}:\d{2}\b|\b\d{1,2}\s?(?:AM|PM|a\.m\.|p\.m\.)(?![a-z])/i],
  ['a check of the clock (opening status is the engine’s)', /\.get(?:UTC)?(?:Hours|Day)\(/],
];

// Text that looks like business data but is not. Each entry says why.
const ALLOWED = [];

function files(dir) {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) { if (e.name !== 'demo') out.push(...files(full)); } // src/demo: the engine's own fixture snapshot
    else if (/\.(ts|tsx)$/.test(e.name)) out.push(full);
  }
  return out;
}

/** Comments explain, they do not run: drop them (a "//" after ":" is part of a URL, not a comment). */
const withoutComments = (text) => text
  .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '))
  .replace(/(^|[^:'"`])\/\/.*$/gm, '$1');

test('no price, currency, opening time or clock check in the website code', () => {
  const found = [];
  for (const file of files(SRC)) {
    const rel = path.relative(ROOT, file).split(path.sep).join('/');
    withoutComments(fs.readFileSync(file, 'utf8')).split('\n').forEach((line, i) => {
      for (const [name, re] of RULES) {
        if (!re.test(line)) continue;
        if (ALLOWED.some((a) => a.file === rel && line.includes(a.text))) continue;
        found.push(`${rel}:${i + 1}: ${name}: ${line.trim().slice(0, 120)}`);
      }
    });
  }
  assert.deepEqual(found, [], 'read these from the engine instead (menu, ordering status, quote or order)');
});

test('the rules can fail (a planted price, currency, time and clock check are each found)', () => {
  for (const [name, re] of RULES) {
    const planted = { 'a price or amount': 'const p = "$12.50";', 'a currency code': "money(n, 'USD')", 'a clock time': "'Open 5 PM to 10 PM'", 'a check of the clock (opening status is the engine’s)': 'if (now.getHours() > 22) closed = true' }[name];
    assert.match(planted, re, `${name} is detected`);
  }
});
