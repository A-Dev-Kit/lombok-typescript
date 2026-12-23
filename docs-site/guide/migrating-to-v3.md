# Migrating to v3

3.0 raises the minimum Node.js version to 26. Nothing else changes: the decorators, the generated code, the CLI and the peer versions are the same as in 2.0.1, so most projects only need to upgrade Node.

## Requirements

| Dependency                       | 2.0.x            | 3.0              |
| -------------------------------- | ---------------- | ---------------- |
| Node.js                          | `>=22`           | `>=26`           |
| `typescript`                     | `>=6.0.0`; 7 too | `>=6.0.0`; 7 too |
| `@nestjs/common`, `@nestjs/core` | `^11 \|\| ^12`   | `^11 \|\| ^12`   |
| `zod`                            | `>=4.0.0`        | `>=4.0.0`        |

CI builds, tests and publishes on Node 26 only. Node 22 and 24 may still work, but they are no longer tested.

## Steps

1. Move your runtime, CI and container images to Node 26, and update `.nvmrc`, `engines` or `.tool-versions` if you pin the version.
2. Install `lombok-typescript@3`.
3. Run `lombok-ts generate` and build as usual. Generated companions match those from 2.0.1, so the diff should be empty.

With `engine-strict=true` in `.npmrc`, npm refuses to install 3.x on an older Node. pnpm does the same with `engineStrict: true`. Without it, both only print a warning.

## Staying on Node 22 or 24

If your platform (a serverless runtime, a managed build image) does not offer Node 26 yet, stay on 2.0.x. It has the same features and the fixes from 2.0.1:

```bash
npm install lombok-typescript@^2.0.1
```

Coming from 1.x? Read [Migrating to v2](/guide/migrating-to-v2) first.
