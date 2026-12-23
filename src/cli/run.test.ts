import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CLI_NAME, CLI_VERSION, buildCli, runCli } from './run.js';

const pkgVersion = JSON.parse(
  readFileSync(resolve(import.meta.dirname, '../../package.json'), 'utf8'),
).version as string;

describe('CLI metadata', () => {
  it('exports a stable name', () => {
    expect(CLI_NAME).toBe('lombok-ts');
  });

  it('exports a version string matching package.json', () => {
    expect(typeof CLI_VERSION).toBe('string');
    expect(CLI_VERSION).toBe(pkgVersion);
  });
});

describe('buildCli', () => {
  it('registers the four expected commands', () => {
    const cli = buildCli();
    const commandNames = cli.commands.map((c) => c.name);
    expect(commandNames).toEqual(expect.arrayContaining(['generate', 'watch', 'init', 'clean']));
  });

  it('parses a known command and dispatches without throwing', () => {
    const cli = buildCli();
    expect(() => cli.parse(['node', 'lombok-ts', '--help'], { run: false })).not.toThrow();
  });

  it('parses generate with --output-dir option', () => {
    const cli = buildCli();
    cli.parse(['node', 'lombok-ts', 'generate', '--output-dir', 'custom'], { run: false });
    expect(cli.options.outputDir).toBe('custom');
  });
});

describe('runCli exit codes', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  function silence() {
    const log = vi.spyOn(console, 'log').mockImplementation(() => undefined);
    const info = vi.spyOn(console, 'info').mockImplementation(() => undefined);
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    return { log, info, error };
  }

  it('returns 0 after printing the version', async () => {
    const { info } = silence();
    await expect(runCli(['node', 'lombok-ts', '--version'])).resolves.toBe(0);
    expect(info.mock.calls.flat().join('\n')).toContain(CLI_VERSION);
  });

  it('returns 0 after printing help', async () => {
    const { log, info } = silence();
    await expect(runCli(['node', 'lombok-ts', '--help'])).resolves.toBe(0);
    expect([...log.mock.calls, ...info.mock.calls].flat().join('\n')).toContain('generate');
  });

  it('returns 1 and prints usage when no command is given', async () => {
    const { error } = silence();
    await expect(runCli(['node', 'lombok-ts'])).resolves.toBe(1);
    expect(error).toHaveBeenCalledWith('No command given.');
  });

  it('returns 1 for an unknown command', async () => {
    const { error } = silence();
    await expect(runCli(['node', 'lombok-ts', 'genrate'])).resolves.toBe(1);
    expect(error).toHaveBeenCalledWith('Unknown command: genrate');
  });
});
