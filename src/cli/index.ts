// Entry point named in package.json `bin`. It always runs: npm links it into
// node_modules/.bin as a symlink, so an "is this the main module?" check that
// compares paths fails under `npx lombok-ts` and turns every command into a no-op.
import { runCli } from './run.js';

runCli().then(
  (code) => {
    process.exitCode = code;
  },
  (err: unknown) => {
    console.error(err);
    process.exitCode = 1;
  },
);
