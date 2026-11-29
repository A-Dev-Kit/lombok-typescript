# Migrating to v2

Most projects need three steps: check the peer versions, replace the removed 1.x spellings, and run `lombok-ts generate` again. Each section below says who it affects.

## Requirements

| Dependency                       | 1.x                     | 2.0              |
| -------------------------------- | ----------------------- | ---------------- |
| `typescript`                     | `>=5.0.0`               | `>=6.0.0`; 7 too |
| `@nestjs/common`, `@nestjs/core` | `^10 \|\| ^11 \|\| ^12` | `^11 \|\| ^12`   |
| `zod`                            | `>=3.0.0`               | `>=4.0.0`        |
| Node.js                          | `>=22`                  | `>=22`           |

The NestJS and zod peers are optional, so they only matter if you use `lombok-typescript/nestjs` or `@Validate` with zod. Every example in the repository is type-checked with both TypeScript 6 and 7.

## Removed APIs

These were deprecated in 1.12.0, and each logged a one-time `DeprecationWarning`. If you never saw `LOMBOK_TS_DEP001` to `LOMBOK_TS_DEP003`, you can skip this section.

### `@Accessors({ fluent })`

```ts
// 1.x
@Accessors({ fluent: true })
// 2.0
@Accessors({ chain: true })
```

### `@SerializableAlias` and `@SerializableTransform`

```ts
// 1.x
import { Serializable, SerializableAlias, SerializableTransform } from 'lombok-typescript/legacy';

@Serializable
class User {
  @SerializableAlias('user_email') email = '';
  @SerializableTransform(dateTransform) createdAt = new Date();
}

// 2.0
import { Serializable } from 'lombok-typescript/legacy';

@Serializable
class User {
  @Serializable.Alias('user_email') email = '';
  @Serializable.Transform(dateTransform) createdAt = new Date();
}
```

## Plugin API

This affects you only if you imported `registerLombokPlugin` from `lombok-typescript/core`. 1.x plugins were names with an optional `onRegister` callback and could not change codegen. In 2.0 a plugin contributes emitters, composition rules and metadata keys, and is usually listed in `lombok.config.ts`:

```ts
// 1.x
import { registerLombokPlugin } from 'lombok-typescript/core';
registerLombokPlugin({ name: 'my-plugin', onRegister: () => setUp() });

// 2.0 (lombok.config.ts)
import { defineConfig } from 'lombok-typescript';
import { definePlugin } from 'lombok-typescript/codegen';

export default defineConfig({
  plugins: [definePlugin({ name: 'my-plugin', emitters: [myEmitter] })],
});
```

`registerLombokPlugin`, `getLombokPlugin`, `listLombokPlugins` and `clearLombokPlugins` now come from `lombok-typescript/codegen`. Move any `onRegister` work into your own module's start-up code. [Writing a plugin](/guide/writing-a-plugin) covers emitters in detail.

## Stage 3 backend

**`@Observable` and `@Memento` are used without parentheses**, as on the legacy backend and in the docs. In 1.x the Stage 3 entry only worked as `@Observable()`, and the bare form replaced the class with a function. Remove the parentheses:

```ts
// 1.x, Stage 3 only
@Observable()
class Counter {}

// 2.0, both backends
@Observable
class Counter {}
```

**`Symbol.metadata` is polyfilled.** Node does not define `Symbol.metadata`, so in 1.x the compiled Stage 3 decorators received an undefined `context.metadata`, and lifecycle decorators such as `@Singleton` crashed. Importing `lombok-typescript/stage3` now installs the standard shim, `Symbol.for('Symbol.metadata')`. An existing polyfill is left in place.

**Decorated members keep their own types.** `@Memoize`, `@Retry` and the other method decorators accept concretely typed methods, getters and setters without casts.

## Generated code

Run `lombok-ts generate` after upgrading, and commit the result if `.lombok/` is checked in.

- **Order.** Each decorator's output is now grouped together, so generated members and `apply…Generated` statements appear in a different order. The generated API is unchanged.
- **Constructor factories.** When an optional field came before a required one, `@AllArgsConstructor` generated `nickname?: string, visits: number`, which does not compile. Those parameters are now `nickname: string | undefined`.
- **`@Wraps`.** The declaration shim no longer emits an invalid `protected` member inside an interface.

If you subclassed `CodeGenerator`, note that the unused protected `renderCompanion` stub is gone. `CodeGenerator` also accepts a `plugins` option, a `PluginRegistry`.

## Checklist

1. Upgrade `typescript` to 6 or 7, NestJS to 11 or 12, and zod to 4 where you use them.
2. Replace `{ fluent: true }`, `@SerializableAlias` and `@SerializableTransform`.
3. On Stage 3, write `@Observable` and `@Memento` without parentheses.
4. Move plugin registration to `plugins` in `lombok.config.ts`.
5. Run `lombok-ts generate` and type-check.
