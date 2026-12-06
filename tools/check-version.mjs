#!/usr/bin/env node
// Prüft, dass alle Versionsangaben zusammenpassen. Siehe docs/VERSIONING.md.
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ROOT } from './lib/node-pack.mjs';
import { ENGINE_VERSION } from '../engine/version.js';

export async function checkVersions() {
  const problems = [];
  const pkg = JSON.parse(await readFile(join(ROOT, 'package.json'), 'utf8'));
  if (pkg.version !== ENGINE_VERSION) problems.push(`package.json (${pkg.version}) ≠ engine/version.js (${ENGINE_VERSION})`);
  const sw = await readFile(join(ROOT, 'sw.js'), 'utf8');
  const m = sw.match(/CACHE_VERSION\s*=\s*'elderlikes-([^']+)'/);
  if (!m) problems.push('sw.js: CACHE_VERSION nicht gefunden');
  else if (m[1] !== pkg.version) problems.push(`sw.js (${m[1]}) ≠ package.json (${pkg.version})`);
  const changelog = await readFile(join(ROOT, 'CHANGELOG.md'), 'utf8');
  if (!changelog.includes(`## [${pkg.version}]`)) problems.push(`CHANGELOG.md: Abschnitt für ${pkg.version} fehlt`);
  return { version: pkg.version, problems };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const { version, problems } = await checkVersions();
  if (problems.length) {
    for (const p of problems) console.error('✗ ' + p);
    process.exit(1);
  }
  console.log(`✓ Versionen konsistent: ${version}`);
}
