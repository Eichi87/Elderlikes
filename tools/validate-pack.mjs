#!/usr/bin/env node
// Prüft einen oder mehrere Paketordner gegen die Schemas und meldet Ergebnis und Anzahlen.
// Nutzung: node tools/validate-pack.mjs packs/kingsport packs/sample-fantasy packs/sterne-sirenen packs/funken-fabelwesen
import { resolve } from 'node:path';
import { loadPackDir } from './lib/node-pack.mjs';

let failed = 0;
for (const dir of process.argv.slice(2)) {
  const { pack, errors, counts } = await loadPackDir(resolve(dir));
  if (errors.length) {
    failed++;
    console.log(`✗ ${dir}: ${errors.length} Fehler`);
    for (const e of errors) console.log('    - ' + e);
  } else {
    console.log(`✓ ${dir} (${pack.meta.id} ${pack.meta.version}): ` + Object.entries(counts).map(([k, v]) => `${k}=${v}`).join(', '));
  }
}
process.exit(failed ? 1 : 0);
