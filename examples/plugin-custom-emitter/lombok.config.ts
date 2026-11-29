import { defineConfig } from '@a-dev-kit/lombok-typescript';
import { diffablePlugin } from './diffable/plugin.js';

export default defineConfig({
  backend: 'legacy',
  codegen: {
    outputDir: '.lombok',
    include: ['src/**/*.ts'],
    tsConfigPath: 'tsconfig.json',
    packageName: '@a-dev-kit/lombok-typescript',
  },
  plugins: [diffablePlugin],
});
