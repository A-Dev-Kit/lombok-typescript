# RequiredArgsConstructor

**Codegen a static factory on the class that takes only the required fields.**
The TypeScript analogue of Java Lombok's `@RequiredArgsConstructor` — ships as a static
factory alongside the user's own constructor rather than replacing it.

|                         |                    |
| ----------------------- | ------------------ |
| **Kind**                | Codegen            |
| **Backends**            | `legacy`, `stage3` |
| **Requires `generate`** | Yes                |

## Which fields are "required"

Java Lombok takes every `final` field that is not initialized, plus every `@NonNull` field
that is not initialized. TypeScript has no `final`, so `readonly` plays that role. A field
becomes a factory parameter when **all** of these hold:

- it is an instance field (static fields and `declare static` type shims are skipped),
- it is not optional (`name?: string` is skipped),
- it has no initializer (`count = 0` is skipped),
- it is `readonly` **or** decorated with `@NonNull`.

Parameters follow declaration order.

```ts
import { NonNull, RequiredArgsConstructor } from 'lombok-typescript/legacy';

@RequiredArgsConstructor()
class Ticket {
  readonly id!: string; // required: readonly, no initializer
  @NonNull title!: string; // required: @NonNull, no initializer
  notes = ''; // skipped: has an initializer
  assignee?: string; // skipped: optional
  // Type shim; the real body is installed by applyAllGenerated() from the companion.
  declare static requiredArgs: (id: string, title: string) => Ticket;
}

const t = Ticket.requiredArgs('T-1', 'Fix login');
t instanceof Ticket; // true
```

## Options

| Option       | Type                                   | Default          | Purpose                                                                                                                                                     |
| ------------ | -------------------------------------- | ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `staticName` | `string`                               | `'requiredArgs'` | Name of the generated static factory. Matches Java Lombok's `@RequiredArgsConstructor(staticName = "of")`.                                                  |
| `access`     | `'public' \| 'protected' \| 'private'` | `'public'`       | Documented visibility of the factory. TypeScript has no runtime access modifiers, so this is recorded in metadata for tooling only; no runtime enforcement. |

Use `@RequiredArgsConstructor({ staticName: 'of' })` for `Ticket.of(id, title)`.

## Semantics

- **`Object.create`-based construction.** The factory builds the instance from
  `Class.prototype`, so the user's constructor is **not** invoked and field initializers
  do **not** run. Fields that are not parameters stay `undefined`; call `new Class()` or
  use `@Builder` when you need initializer defaults.
- **`readonly` fields are assigned once**, inside the factory, through a writable view of
  the new instance; callers still see them as `readonly`.
- **`@NonNull` still guards assignment.** Passing `null` or `undefined` for a `@NonNull`
  parameter throws the usual `TypeError`.
- **No prototype pollution.** The decorator writes metadata only; the codegen companion
  installs the factory onto the class constructor via `applyAllGenerated(handlers)`.
- **Introspection.** Metadata is stored under `MetadataKeys.REQUIRED_ARGS_CONSTRUCTOR`
  (`{ staticName, access }`) at class scope.

## Composition

- Stacking with `@Data` or `@Value` is rejected at codegen time — those decorators
  already emit a constructor via `emitDataConstructor`.
- `@RequiredArgsConstructor`, `@AllArgsConstructor` and `@NoArgsConstructor` can all sit
  on one class, as long as each resolves to a **different** `staticName`. Codegen names
  both decorators when two of them collide.
- `@RequiredArgsConstructor` + `@Builder` compose cleanly.

## Non-goals (v1)

- **True constructor replacement.** Not possible from a TypeScript decorator without
  class wrapping, which breaks `instanceof` identity.
- **NestJS constructor injection.** Nest already injects through the real constructor;
  use this factory for value objects and tests, not for `@Injectable()` providers.

## Java Lombok migrants

| Java pattern                                             | Port                                                                                             |
| -------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| `@RequiredArgsConstructor` class-level                   | `@RequiredArgsConstructor()`; call `Class.requiredArgs(...)` instead of `new Class(...)`.        |
| `private final String id;`                               | `readonly id!: string;`                                                                          |
| `@NonNull private String title;`                         | `@NonNull title!: string;`                                                                       |
| `@RequiredArgsConstructor(staticName = "of")`            | `@RequiredArgsConstructor({ staticName: 'of' })`; call `Class.of(...)`.                          |
| `@RequiredArgsConstructor(access = AccessLevel.PRIVATE)` | `@RequiredArgsConstructor({ access: 'private' })`; recorded in metadata, no runtime enforcement. |
