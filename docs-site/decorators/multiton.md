# @Multiton

**Keyed singletons**: one instance per key, managed by static methods on the class
([ADR-16](https://github.com/A-Dev-Kit/lombok-typescript-planning/blob/main/adr/0016-23-vs-24-gof-patterns.md)).

|                         |                    |
| ----------------------- | ------------------ |
| **Kind**                | Runtime            |
| **Backends**            | `legacy`, `stage3` |
| **Requires `generate`** | No                 |

## Example

```ts
import { Multiton, type MultitonClass } from 'lombok-typescript/legacy';

@Multiton()
class RegionClient {
  constructor(readonly baseUrl: string) {}
}

const Regions = RegionClient as MultitonClass<typeof RegionClient>;

const eu = Regions.getInstance('eu', 'https://eu.api.example.com');
Regions.getInstance('eu', 'ignored') === eu; // true: the first call's arguments win
Regions.instances(); // ReadonlyMap { 'eu' => eu }
Regions.clearInstances('eu'); // the next getInstance('eu', ...) builds a fresh client
```

## Options

| Option | Type                            | Purpose                                                                                   |
| ------ | ------------------------------- | ----------------------------------------------------------------------------------------- |
| `key`  | `(...ctorArgs) => string` (opt) | Derive the key from constructor arguments so `new Class(...)` also goes through the cache |

```ts
@Multiton({ key: (tenantId) => String(tenantId) })
class TenantConfig {
  constructor(readonly tenantId: string) {}
}

new TenantConfig('acme') === new TenantConfig('acme'); // true
```

## Semantics

- **`getInstance(key, ...args)`** returns the instance cached under `key`. On a miss it constructs one with `args` and caches it. The `key` option is not consulted, because the key is given explicitly.
- **`instances()`** returns a snapshot `ReadonlyMap` of key to instance. Mutating the snapshot does not touch the cache.
- **`clearInstances(key?)`** removes one entry, or every entry when called with no key.
- Without the `key` option, `new Class(...)` builds an ordinary, uncached instance. With it, `new` returns the instance cached under `key(...args)`, sharing one cache with `getInstance`.
- Keys must be strings; anything else throws a `TypeError`. A non-function `key` option throws at decoration time.
- Every decorated class has its own cache. Instances are `instanceof` the decorated class.

## Composition

`@Multiton` takes over instance creation, so it cannot be combined with `@Singleton`, `@Prototype` or `@Pool` on the same class, in either stacking order, and also not through a superclass. Both backends throw at decoration time, and `lombok-ts generate` reports the same conflict before running:

```text
Class "RegionClient": @Multiton and @Singleton cannot be used together.
```

## @Multiton vs @Singleton vs @Flyweight

|               | `@Singleton`      | `@Multiton`                                  | `@Flyweight`                     |
| ------------- | ----------------- | -------------------------------------------- | -------------------------------- |
| Instances     | One per class     | One per key                                  | One per key                      |
| Key source    | None              | Explicit `getInstance(key)`, or `key` option | Required `key` option            |
| Access        | `new Class()`     | `Class.getInstance(key, ...args)`            | `new Class(...)`                 |
| Introspection | None              | `instances()` / `clearInstances(key?)`       | None                             |
| Typical use   | App-wide services | Per-tenant or per-region clients             | Immutable value objects (glyphs) |

## Typed access

TypeScript's `experimentalDecorators` doesn't see the wrapper's added statics, so cast when you want typed access:

```ts
import type { MultitonClass } from 'lombok-typescript/legacy';

const M = MyClass as MultitonClass<typeof MyClass>;
M.getInstance('a', ...ctorArgs); // args typed as ConstructorParameters<typeof MyClass>
```

## NestJS

Keyed instances live for the whole process. Keep the provider at `DEFAULT` scope, key per tenant or region rather than per request, and call `clearInstances(key)` when a tenant is retired.

## Non-goals (v1)

- **Eviction policies** (LRU, TTL). Clear entries explicitly with `clearInstances`.
- Java Lombok has no `@Multiton` annotation; this is a GoF-adjacent addition alongside `@Pool`.
