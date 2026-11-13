# @Serializable

**Codegen `toJSON` / `fromJSON`** with field markers for exclusion, aliasing, and transforms.

|                         |                    |
| ----------------------- | ------------------ |
| **Kind**                | Hybrid (codegen)   |
| **Backends**            | `legacy`, `stage3` |
| **Requires `generate`** | Yes                |

## Example

```ts
import { Serializable } from 'lombok-typescript/legacy';

@Serializable
class User {
  name: string;
  @Serializable.Exclude
  secret: string;
  @Serializable.Alias('user_email')
  email: string;
  @Serializable.Transform({
    serialize: (d: Date) => d.toISOString(),
    deserialize: (s: string) => new Date(s),
  })
  createdAt: Date;
}
```

Run `lombok-ts generate`, then call `applyUserGenerated` from the companion file.

## Field markers

| Marker                    | Effect                           |
| ------------------------- | -------------------------------- |
| `@Serializable.Exclude`   | Omit field from JSON             |
| `@Serializable.Alias`     | Use a different JSON key         |
| `@Serializable.Transform` | Custom serialize/deserialize fns |

### Deprecated spellings

The top-level `@SerializableAlias(...)` and `@SerializableTransform(...)` exports are deprecated since 1.12.0 and will be removed in 2.0. Use `@Serializable.Alias(...)` and `@Serializable.Transform(...)` instead. Each emits a one-time `DeprecationWarning` (`LOMBOK_TS_DEP002` / `LOMBOK_TS_DEP003`), silent when `NODE_ENV=production`.

## Limitations (v0.9.0)

Serialization covers declared fields only — shallow copy per field. Nested object graphs with circular references are not automatically detected; avoid mutual references in serialized fields or add custom transforms.
