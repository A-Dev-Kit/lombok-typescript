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

## Deprecated: `fluent`

`{ fluent: true }` is a 1.x alias for `{ chain: true }`. It is deprecated since 1.12.0 and will be removed in 2.0. Java Lombok's `fluent` means something else (it drops the `get`/`set` prefix), so the alias is misleading. Using it emits a one-time `DeprecationWarning` with code `LOMBOK_TS_DEP001`, which is silent when `NODE_ENV=production`.
