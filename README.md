# lombok-typescript

[![Docs](https://img.shields.io/badge/docs-a--dev--kit.github.io-5c6bc0?style=flat-square)](https://a-dev-kit.github.io/lombok-typescript/)
[![GitHub Packages](https://img.shields.io/github/v/tag/A-Dev-Kit/lombok-typescript?label=GitHub%20Packages&color=24292f&logo=github)](https://github.com/orgs/A-Dev-Kit/packages/npm/package/a-dev-kit-lombok-typescript)
[![npm latest](https://img.shields.io/npm/v/lombok-typescript/latest?label=latest&logo=npm&color=007ec6)](https://www.npmjs.com/package/lombok-typescript)
[![docs deploy](https://img.shields.io/github/actions/workflow/status/A-Dev-Kit/lombok-typescript/deploy-pages.yml?branch=main&label=docs&logo=github&color=5c6bc0)](https://github.com/A-Dev-Kit/lombok-typescript/actions/workflows/deploy-pages.yml)

[![CI](https://img.shields.io/github/checks-status/A-Dev-Kit/lombok-typescript/main?label=CI&logo=github)](https://github.com/A-Dev-Kit/lombok-typescript/commits/main)
[![codecov](https://codecov.io/gh/A-Dev-Kit/lombok-typescript/graph/badge.svg)](https://codecov.io/gh/A-Dev-Kit/lombok-typescript)
[![OpenSSF Scorecard](https://api.scorecard.dev/projects/github.com/A-Dev-Kit/lombok-typescript/badge)](https://scorecard.dev/viewer/?uri=github.com/A-Dev-Kit/lombok-typescript)
[![Node.js](https://img.shields.io/badge/Node.js-22+-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-6%20%7C%207-3178c6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-007ec6.svg)](./LICENSE)

[![bundle size](https://img.shields.io/bundlephobia/minzip/lombok-typescript?label=bundle%20size&color=007ec6)](https://bundlephobia.com/package/lombok-typescript)
[![deps.dev](https://img.shields.io/badge/deps.dev-package-007ec6?logo=googlechrome)](https://deps.dev/npm/lombok-typescript)
[![Socket](https://img.shields.io/badge/Socket-monitored-007ec6?logo=socket)](https://socket.dev/npm/package/lombok-typescript)
[![npm downloads](https://img.shields.io/npm/dm/lombok-typescript?label=downloads&color=007ec6&logo=npm)](https://www.npmjs.com/package/lombok-typescript)
[![Snyk](https://img.shields.io/badge/Snyk-monitored-007ec6?logo=snyk)](https://snyk.io/advisor/npm-package/lombok-typescript)

**Documentation:** [a-dev-kit.github.io/lombok-typescript](https://a-dev-kit.github.io/lombok-typescript/) — full guides and decorator reference.

A TypeScript library inspired by Java's [Project Lombok](https://projectlombok.org/) and Gang-of-Four design patterns, delivered as decorators with compile-time codegen. Supports legacy `experimentalDecorators` and Stage 3 ECMAScript decorators via separate entry points. NestJS-friendly.

## What you get

- **Lombok-style codegen** — `@Data`, `@Builder`, `@Getter`/`@Setter`, `@Value`, `@With`, `@Equals`, `@ToString`, `@NonNull`, `@Log`, `@Accessors`, `@UtilityClass`, `@FieldDefaults`, `@Delegate`, `Cleanup`, `@ExtensionMethod`, `@AllArgsConstructor`, `@NoArgsConstructor`, `@RequiredArgsConstructor`
- **Design-pattern decorators** — creational (`@Singleton`, `@Factory`, …), behavioral (`@Strategy`, `@Observer`, …), structural (`@Proxy`, `@Composite`, …)
- **TypeScript utilities** — `@Memoize`, `@Retry`, `@Synchronized`, `@Validate`, `@Debounce`, `@Throttle`, `@Trace`, `@Serializable`, `@DeepFreeze`
- **Dual decorator APIs** — `./legacy` for NestJS and existing decorator stacks; `./stage3` for TS 6.0+ without `experimentalDecorators`
- **CLI** — `lombok-ts init`, `generate`, `clean`, `watch`

## Install

> **Package name differs by registry:** on **npm** it is `lombok-typescript`; on **GitHub Packages** it is `@a-dev-kit/lombok-typescript`. The examples in this README use the npm name.

### npmjs.org (recommended)

```bash
npm install lombok-typescript              # resolves to the latest release
# pin a version: npm install lombok-typescript@1.1.0
```

### GitHub Packages (full release line)

```bash
# .npmrc in your project (or user-level)
echo "@a-dev-kit:registry=https://npm.pkg.github.com" >> .npmrc

pnpm add @a-dev-kit/lombok-typescript@1.1.0
# or: npm install @a-dev-kit/lombok-typescript@1.1.0
```

Pin any released version (`0.1.0` through `1.1.0`). See [CONTRIBUTING.md — Release process](./CONTRIBUTING.md#release-process).

### Local development

```bash
git clone https://github.com/A-Dev-Kit/lombok-typescript.git
cd lombok-typescript && pnpm install && pnpm build && pnpm link --global
```

## Decorator catalog

### Lombok-style

`@NonNull`, `@ToString`, `@Builder`, `@BuilderDefault`, `@Singular`, `@Data`, `@Value`, `@With`, `@Equals`, `@Getter`, `@Setter`, `@Log`, `@Accessors`, `@UtilityClass`, `@FieldDefaults`, `@Delegate`, `Cleanup`, `@ExtensionMethod`, `@AllArgsConstructor`, `@NoArgsConstructor`, `@RequiredArgsConstructor`

### Creational patterns

`@Singleton`, `@Prototype`, `@Factory`, `@AbstractFactory`, `@Pool`, `@Multiton`

### Behavioral patterns

`@Strategy`, `@State`, `@Command`, `@Memento`, `@Observable`, `@ChainOfResponsibility`, `@Iterable`, `@Visitor`, `@Visitable`, `@Hook`, `@TemplateMethod`

### Structural patterns

`@Flyweight`, `@Proxy`, `@Composite`, `@Wraps`

### TypeScript utilities

`@Memoize`, `@Retry`, `@Synchronized`, `@Validate`, `@Debounce`, `@Throttle`, `@Trace`, `@Serializable`, `@DeepFreeze`

### Marker decorators

`@Adapter`, `@Bridge`, `@Facade`, `@Mediator`, `@Interpreter`, `@NullObject` — document intent; no generated code.

## Pick a decorator standard

### Legacy (`lombok-typescript/legacy`)

For NestJS, TypeORM, and most existing decorator-based projects.

```jsonc
{ "compilerOptions": { "experimentalDecorators": true, "emitDecoratorMetadata": true } }
```

### Stage 3 (`lombok-typescript/stage3`)

For TS 6.0+ projects without `experimentalDecorators`.

```jsonc
{ "compilerOptions": { "experimentalDecorators": false } }
```

## Quick start

```bash
npx lombok-ts init
npx lombok-ts generate
```

```ts
import { Data, Builder, NonNull, Memoize, Singleton } from 'lombok-typescript/legacy';

@Data
@Builder
class User {
  @NonNull name!: string;
  age!: number;
}

@Singleton
class Cache {
  @Memoize()
  get(key: string) {
    return key;
  }
}
```

After codegen, call `applyAllGenerated` from the `.lombok/` companion file. See the [getting started guide](https://a-dev-kit.github.io/lombok-typescript/guide/getting-started).

## NestJS

NestJS support ships in the core package via the `lombok-typescript/nestjs` entry point — no separate install. It requires `@nestjs/common` and `@nestjs/core` (already present in a Nest app) as optional peers.

```ts
import { Module } from '@nestjs/common';
import { LombokModule, LogNest } from 'lombok-typescript/nestjs';

@Module({ imports: [LombokModule.forRoot({ logAdapter: 'nest' })] })
export class AppModule {}
```

See the [NestJS integration guide](https://a-dev-kit.github.io/lombok-typescript/guide/nestjs-integration).

## CLI

| Command              | Description                                   |
| -------------------- | --------------------------------------------- |
| `lombok-ts generate` | Emit `.lombok.ts` + `.lombok.d.ts` companions |
| `lombok-ts init`     | Create `lombok.config.ts`                     |
| `lombok-ts clean`    | Remove `.lombok/`, `dist/`, `coverage/`       |
| `lombok-ts watch`    | Watch sources and regenerate on change        |

## Examples

- [examples/plain-ts](./examples/plain-ts/) — legacy backend + codegen
- [examples/nestjs](./examples/nestjs/) — `@Injectable()` with `@Singleton`, `@Factory`, `@Memoize`

## Contributing

See [CONTRIBUTING.md](./CONTRIBUTING.md). Tests require **95%+** coverage on changed code. Docs: `pnpm --dir docs-site dev`.

## License

[MIT](./LICENSE)
