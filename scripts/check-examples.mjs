#!/usr/bin/env node
/**
 * Type-check every example against a chosen TypeScript major.
 *
 *   node scripts/check-examples.mjs 6   # root `typescript` (6.x)
 *   node scripts/check-examples.mjs 7   # `typescript-7` alias (7.x)
 *
 * Requires `pnpm build` first: examples import the built package, and the
 * ones with a `generate` script need the CLI to emit their companions.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const compilers = {
  6: 'node_modules/typescript',
  7: 'node_modules/typescript-7',
};

const major = process.argv[2];
const compilerDir = compilers[major];
if (!compilerDir) {
  console.error(`Usage: node scripts/check-examples.mjs <${Object.keys(compilers).join('|')}>`);
  process.exit(2);
}

const tsc = join(root, compilerDir, 'bin', 'tsc');
const version = execFileSync(process.execPath, [tsc, '--version'], { encoding: 'utf8' }).trim();
if (!version.startsWith(`Version ${major}.`)) {
  console.error(`Expected TypeScript ${major}.x at ${compilerDir}, found "${version}".`);
  process.exit(1);
}

const examplesDir = join(root, 'examples');
const examples = readdirSync(examplesDir, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => join(examplesDir, entry.name))
  .filter((dir) => existsSync(join(dir, 'tsconfig.json')));

let failures = 0;
for (const dir of examples) {
  const name = dir.slice(examplesDir.length + 1);
  const pkg = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'));
  try {
    if (pkg.scripts?.generate) {
      execFileSync('pnpm', ['--dir', dir, 'run', 'generate'], { stdio: 'inherit', shell: true });
    }
    execFileSync(process.execPath, [tsc, '-p', dir, '--noEmit'], { stdio: 'inherit' });
    console.info(`ok   ${name} (${version})`);
  } catch {
    failures += 1;
    console.error(`FAIL ${name} (${version})`);
  }
}

if (failures > 0) process.exit(1);
