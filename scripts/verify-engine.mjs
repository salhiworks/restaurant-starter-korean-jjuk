#!/usr/bin/env node
// Checks that this website and its installed Restaurant Engine agree (no network):
// the exact pinned version, the schema version, the Vite plugin in vite.config,
// compatible Vite/React versions, and that every engine entry this site uses imports.
//   npm run verify-engine          (exit 1 with plain reasons when something is off)
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const site = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(path.join(site, 'package.json'));
const read = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const lock = read(path.join(site, 'restaurant-engine.lock.json'));
const sitePkg = read(path.join(site, 'package.json'));
const problems = [];
const ok = [];

let enginePkgPath;
try { enginePkgPath = require.resolve('@profitstudio/restaurant-engine/package.json'); } catch { problems.push('The engine is not installed: run npm install.'); }
if (enginePkgPath) {
  const engine = read(enginePkgPath);
  const manifest = read(path.join(path.dirname(enginePkgPath), 'engine.manifest.json'));
  const declared = sitePkg.dependencies?.[lock.package] ?? '';
  if (!/^(\d+\.\d+\.\d+(-[\w.]+)?|file:.+\.tgz)$/.test(declared)) problems.push(`package.json must pin ${lock.package} exactly (found "${declared}"), never a range.`);
  if (engine.version !== lock.version) problems.push(`Installed engine ${engine.version}, but restaurant-engine.lock.json pins ${lock.version}.`);
  else ok.push(`engine ${engine.version}`);
  if (manifest.requiredSchemaVersion !== lock.schemaVersion) problems.push(`The engine needs database schema ${manifest.requiredSchemaVersion}; the lock says ${lock.schemaVersion}. Run the setup CLI (npx --no-install restaurant-engine plan) before deploying.`);
  else ok.push(`schema ${manifest.requiredSchemaVersion}`);
  const range = engine.peerDependencies?.vite ?? '';
  const vite = (() => { try { return read(require.resolve('vite/package.json')).version; } catch { return null; } })();
  const major = vite ? Number(vite.split('.')[0]) : NaN;
  const m = /^>=(\d+) <(\d+)$/.exec(range);
  if (!vite) problems.push('Vite is not installed.');
  else if (m && !(major >= Number(m[1]) && major < Number(m[2]))) problems.push(`Vite ${vite} is outside the engine's supported range (${range}).`);
  else ok.push(`vite ${vite}`);
  const react = (() => { try { return read(require.resolve('react/package.json')).version; } catch { return null; } })();
  if (!react || !['18', '19'].includes(react.split('.')[0])) problems.push(`React ${react ?? '(missing)'} is not supported (18 or 19).`);
  else ok.push(`react ${react}`);
  for (const entry of ['', '/storefront', '/react', '/admin', '/vite']) {
    try { await import(pathToFileURL(require.resolve(`${lock.package}${entry}`)).href); ok.push(`import ${entry || '.'}`); }
    catch (e) { problems.push(`${lock.package}${entry} does not import: ${e.message.split('\n')[0]}`); }
  }
}
const config = ['vite.config.ts', 'vite.config.js', 'vite.config.mjs'].map((f) => path.join(site, f)).find((f) => fs.existsSync(f));
const text = config ? fs.readFileSync(config, 'utf8') : '';
if (!/restaurantEngine\(\s*\{[^}]*starterId:\s*['"]([a-z0-9-]+)['"]/s.test(text)) problems.push('vite.config does not use restaurantEngine({ starterId, fixture }).');
else if (!text.includes(`'${lock.starterId}'`) && !text.includes(`"${lock.starterId}"`)) problems.push(`vite.config's starterId is not "${lock.starterId}" (restaurant-engine.lock.json).`);
else ok.push('vite plugin configured');

console.log(problems.length ? `Restaurant engine check FAILED:\n- ${problems.join('\n- ')}` : `Restaurant engine check passed: ${ok.join(', ')}.`);
process.exit(problems.length ? 1 : 0);
