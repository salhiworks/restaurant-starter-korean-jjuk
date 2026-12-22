#!/usr/bin/env node
// Before you commit or share this website: no credentials and nothing from your own machine.
// Looks at every file git would keep (committed, staged, or new and not ignored), or, outside
// a git repository, every file except node_modules/ and dist/. It refuses:
//   * secret keys and tokens: Supabase secret keys, JWTs (a service_role key is one), Stripe,
//     Resend, AWS, GitHub and npm tokens, private-key blocks, database URLs with a password;
//   * .env files (only .env.example belongs in a repository);
//   * absolute home-directory paths, which carry a username.
// The Supabase project URL and the *publishable* key are public by design and are not flagged.
// Matches are never printed in full.
//   npm run check:secrets        exit 1 on any finding
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SELF = path.relative(ROOT, fileURLToPath(import.meta.url));

const RULES = [
  ['Supabase secret key', /\bsb_secret_[A-Za-z0-9_-]{8,}/],
  ['JWT (a service_role key or a session token)', /\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/],
  ['Stripe secret or restricted key', /\b[rs]k_(?:live|test)_[A-Za-z0-9]{10,}/],
  ['Stripe webhook secret', /\bwhsec_[A-Za-z0-9]{10,}/],
  ['Resend API key', /\bre_[A-Za-z0-9]{8,}_[A-Za-z0-9]{8,}/],
  ['AWS access key id', /\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/],
  ['GitHub token', /\b(?:gh[pousr]|github_pat)_[A-Za-z0-9_]{20,}/],
  ['npm token', /\bnpm_[A-Za-z0-9]{30,}/],
  ['private key block', /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
  ['database URL with a password', /postgres(?:ql)?:\/\/[^\s:@/]+:[^\s@/]{6,}@(?!127\.0\.0\.1|localhost)[^\s/]+/],
  ['absolute home-directory path', /(?:\/Users\/|\/home\/|[A-Z]:\\Users\\)[A-Za-z0-9._-]+[\\/]/],
];

function files() {
  try {
    const out = execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
    return [...new Set(out.split('\0').filter(Boolean))];
  } catch {
    const found = [];
    const walk = (dir) => {
      for (const e of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
        if (['node_modules', 'dist', '.git'].includes(e.name)) continue;
        const rel = path.join(dir, e.name);
        if (e.isDirectory()) walk(rel); else found.push(rel);
      }
    };
    walk('');
    return found;
  }
}

const findings = [];
const list = files().sort();
let scanned = 0;
for (const file of list) {
  const base = path.basename(file);
  if (/^\.env($|\.)/.test(base) && base !== '.env.example') { findings.push(`${file}: an .env file must not be kept in the repository`); continue; }
  if (file === SELF) continue;
  let buf;
  try { buf = fs.readFileSync(path.join(ROOT, file)); } catch { continue; } // deleted in the working tree
  if (buf.includes(0)) continue; // pictures, fonts and the engine tarball: binary
  scanned++;
  const lines = buf.toString('utf8').split('\n');
  lines.forEach((line, i) => {
    for (const [name, re] of RULES) {
      const m = line.match(re);
      if (m) findings.push(`${file}:${i + 1}: ${name} (${m[0].slice(0, 12)}…)`);
    }
  });
}

if (findings.length) {
  for (const f of findings) console.error(`✗ ${f}`);
  console.error(`check:secrets: ${findings.length} finding(s) in ${scanned} text files. Remove them (and rotate any real key) before committing.`);
  process.exit(1);
}
console.log(`check:secrets: ${scanned} text files, no credentials, .env files or home-directory paths`);
