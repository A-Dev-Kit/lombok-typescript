import { cac } from 'cac';
import { runClean } from './commands/clean.js';
import { runGenerate } from './commands/generate.js';
import { runInit } from './commands/init.js';
import { runWatch } from './commands/watch.js';

import { CLI_VERSION } from '../version.js';

export const CLI_NAME = 'lombok-ts';
export { CLI_VERSION };

/**
 * Build a fresh cac CLI instance. Exposed as a function (rather than a
 * top-level `.parse()`) so tests can construct one without auto-parsing
 * `process.argv`.
 */
export function buildCli() {
  const cli = cac(CLI_NAME);

  cli
    .command('generate', 'Run codegen once against the configured source files')
    .alias('gen')
    .option('--output-dir <dir>', 'Override codegen output directory')
    .option('--ts-config <path>', 'Path to tsconfig.json (default: tsconfig.json)')
    .action(async (options: { outputDir?: string; tsConfig?: string }) => {
      await runGenerate({
        overrides: {
          ...(options.outputDir ? { outputDir: options.outputDir } : {}),
          ...(options.tsConfig ? { tsConfigPath: options.tsConfig } : {}),
        },
      });
    });

  cli.command('watch', 'Watch source files and regenerate on change').action(async () => {
    await runWatch();
  });

  cli
    .command('init', 'Create a starter lombok.config.ts in the current directory')
    .option('--force', 'Overwrite an existing config file')
    .action(async (options: { force?: boolean }) => {
      await runInit({ force: options.force });
    });

  cli.command('clean', 'Remove generated files and build artifacts').action(async () => {
    await runClean();
  });

  cli.help();
  cli.version(CLI_VERSION);

  return cli;
}

/**
 * Run the CLI with the provided argv (defaults to `process.argv`).
 *
 * Resolves to the process exit code: `0` when a command ran or help/version
 * was printed, `1` when nothing matched, so scripts never mistake a no-op for
 * a successful codegen run.
 */
export async function runCli(argv: string[] = process.argv): Promise<number> {
  const cli = buildCli();
  cli.parse(argv, { run: false });

  if (!cli.matchedCommand) {
    // cac has already printed help or the version and unset the command.
    if (cli.options.help || cli.options.version) return 0;
    const [command] = cli.args;
    console.error(
      command === undefined ? 'No command given.' : `Unknown command: ${String(command)}`,
    );
    cli.outputHelp();
    return 1;
  }

  await cli.runMatchedCommand();
  return 0;
}
