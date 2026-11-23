# @Accessors

Controls generated setter style. With `chain: true`, setters return `this`.

|                         |                      |
| ----------------------- | -------------------- |
| **Kind**                | Codegen metadata     |
| **Backends**            | `legacy`, `stage3`   |
| **Requires `generate`** | Yes (with `@Setter`) |

## Example

```ts
import { Accessors, Getter, Setter } from 'lombok-typescript/legacy';

@Accessors({ chain: true })
class BuilderStyle {
  @Getter
  @Setter
  name!: string;
}
```

## Removed: `fluent`

2.0 removed the 1.x `{ fluent: true }` alias. Use `{ chain: true }`. Java Lombok's `fluent` drops the `get`/`set` prefix instead, so the alias was misleading. See [Migrating to v2](/guide/migrating-to-v2).
