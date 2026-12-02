// Checks that every package the built library imports is declared in its package.json, as a peer
// dependency or a dependency. ng-packagr does not warn about an undeclared import (decisions
// 2026-11, "arnInput ölçüm spike'ı" (10)). Run after `npm run build:ui`:
//
//   node scripts/check-dist-peers.mjs [dist folder, default dist/ui]
//
// Scans the FESM bundles (fesm2022/*.mjs) and the type bundles (types/*.d.ts). Exits with 1 and a
// list when an import is undeclared. A declared peer that nothing imports is reported, not an error.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import console from 'node:console';
import process from 'node:process';

const dist = process.argv[2] ?? 'dist/ui';
const manifest = JSON.parse(readFileSync(join(dist, 'package.json'), 'utf8'));
const self = manifest.name;
const declared = new Set([
  ...Object.keys(manifest.peerDependencies ?? {}),
  ...Object.keys(manifest.dependencies ?? {}),
]);

// `from '…'` (import and export), side-effect `import '…'` and dynamic `import('…')`
const SPECIFIER = /(?:\bfrom\s*|\bimport\s*\(?\s*)(["'])([^"']+)\1/g;

/** `@scope/name/sub` → `@scope/name`; `name/sub` → `name`. */
function packageName(specifier) {
  const parts = specifier.split('/');

  return specifier.startsWith('@') ? parts.slice(0, 2).join('/') : parts[0];
}

const files = [
  ...readdirSync(join(dist, 'fesm2022'))
    .filter((file) => file.endsWith('.mjs'))
    .map((file) => join(dist, 'fesm2022', file)),
  ...readdirSync(join(dist, 'types'))
    .filter((file) => file.endsWith('.d.ts'))
    .map((file) => join(dist, 'types', file)),
];

/** package name → files that import it */
const imported = new Map();

for (const file of files) {
  for (const match of readFileSync(file, 'utf8').matchAll(SPECIFIER)) {
    const specifier = match[2];

    if (specifier.startsWith('.') || specifier.startsWith('node:')) {
      continue;
    }

    const name = packageName(specifier);

    if (name === self) {
      continue;
    }

    imported.set(name, new Set([...(imported.get(name) ?? []), file]));
  }
}

const undeclared = [...imported.keys()].filter((name) => !declared.has(name)).sort();

for (const name of [...declared].filter((name) => !imported.has(name)).sort()) {
  console.log(`info: ${name} is declared but not imported by the built library`);
}

if (undeclared.length > 0) {
  console.error('Undeclared imports in the built library (add them to peerDependencies):');

  for (const name of undeclared) {
    console.error(`  ${name}: ${[...imported.get(name)].join(', ')}`);
  }

  process.exit(1);
}

console.log(
  `ok: ${imported.size} imported packages, all declared (${[...imported.keys()].sort().join(', ')})`,
);
