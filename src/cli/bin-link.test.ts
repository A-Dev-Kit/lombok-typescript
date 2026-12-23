import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { CLI_VERSION } from './run.js';

const entry = resolve(import.meta.dirname, 'index.ts');
const binDir = mkdtempSync(join(tmpdir(), 'lombok-ts-bin-'));
const link = join(binDir, 'lombok-ts');

function trySymlink(): boolean {
  try {
    symlinkSync(entry, link);
    return true;
  } catch {
    // Windows needs admin rights or Developer Mode to create symlinks.
    return false;
  }
}

const canLink = trySymlink();

function runThroughLink(...args: string[]) {
  try {
    const stdout = execFileSync(process.execPath, ['--import', 'tsx', link, ...args], {
      cwd: resolve(import.meta.dirname, '../..'),
      encoding: 'utf8',
      stdio: 'pipe',
    });
    return { status: 0, stdout };
  } catch (err) {
    const { status, stdout } = err as { status: number; stdout: string };
    return { status, stdout };
  }
}

afterAll(() => {
  rmSync(binDir, { recursive: true, force: true });
});

// npm installs node_modules/.bin/lombok-ts as a symlink on Linux and macOS.
describe.skipIf(!canLink)('bin entry run through a symlink', { timeout: 30_000 }, () => {
  it('prints the version', () => {
    const { status, stdout } = runThroughLink('--version');
    expect(status).toBe(0);
    expect(stdout).toContain(CLI_VERSION);
  });

  it('exits non-zero when no command ran', () => {
    expect(runThroughLink().status).toBe(1);
  });
});
