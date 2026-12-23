#!/usr/bin/env node
// Install the packed tarball into a throwaway project and drive the CLI the way
// users do: through npm's node_modules/.bin link (a symlink on Linux and macOS).
// Running dist/cli/index.js directly would not catch bin-link bugs.
// Usage: node scripts/smoke-pack.mjs   (run `pnpm build` first)

import { execSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
const typescriptVersion = JSON.parse(
  readFileSync(join(root, 'node_modules/typescript/package.json'), 'utf8'),
).version;
const work = mkdtempSync(join(tmpdir(), 'lombok-smoke-'));

function run(command, cwd) {
  return execSync(command, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] });
}

function runStatus(command, cwd) {
  try {
    execSync(command, { cwd, stdio: 'ignore' });
    return 0;
  } catch (err) {
    return err.status ?? 1;
  }
}

function write(rel, content) {
  const file = join(work, 'app', rel);
  mkdirSync(join(file, '..'), { recursive: true });
  writeFileSync(file, content);
}

function check(condition, message) {
  if (!condition) throw new Error(`smoke-pack: ${message}`);
  console.log(`ok   ${message}`);
}

try {
  run(`pnpm pack --pack-destination "${work}"`, root);
  const tarball = join(work, `${pkg.name.replace('@', '').replace('/', '-')}-${pkg.version}.tgz`);
  check(existsSync(tarball), `packed ${pkg.name}@${pkg.version}`);

  write('package.json', JSON.stringify({ name: 'smoke-app', private: true, type: 'module' }));
  write(
    'tsconfig.json',
    JSON.stringify({
      compilerOptions: {
        target: 'ES2022',
        module: 'NodeNext',
        moduleResolution: 'NodeNext',
        strict: true,
        experimentalDecorators: true,
        noUnusedLocals: true,
        verbatimModuleSyntax: true,
        noEmit: true,
      },
      include: ['src/**/*.ts', '.lombok/**/*.ts'],
    }),
  );
  write(
    'src/domain/decision.ts',
    `export type Decision = 'approve' | 'reject';
export interface ExecutorResult { ok: boolean }
`,
  );
  write(
    'src/audit-record.ts',
    `import { Builder } from '${pkg.name}/legacy';
import type { Decision, ExecutorResult } from './domain/decision.js';

export type AnalystCorrection = { field: string; value: string };

@Builder
export class AuditRecord {
  decision!: Decision;
  results!: ExecutorResult[];
  corrections!: AnalystCorrection[];
}
`,
  );

  const app = join(work, 'app');
  run(
    `npm install --no-audit --no-fund --loglevel=error "${tarball}" typescript@${typescriptVersion} reflect-metadata`,
    app,
  );

  const version = run('npx --no-install lombok-ts --version', app);
  check(version.includes(pkg.version), `npx lombok-ts --version prints ${pkg.version}`);
  check(
    runStatus('npx --no-install lombok-ts', app) === 1,
    'npx lombok-ts with no command exits 1',
  );

  run('npx --no-install lombok-ts generate', app);
  check(
    existsSync(join(app, '.lombok/src/audit-record.lombok.ts')),
    'npx lombok-ts generate writes the companion',
  );
  run('npx --no-install tsc -p tsconfig.json', app);
  check(true, 'the generated companion type-checks with its type imports');
} finally {
  rmSync(work, { recursive: true, force: true });
}
