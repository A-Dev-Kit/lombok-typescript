# Writing a plugin

A plugin extends `lombok-ts generate` with your own decorators. It can contribute:

- **emitters**, which write code into the generated companion files;
- **composition rules**, which reject decorator combinations at codegen time;
- **metadata keys**, which are checked for clashes with the built-ins and other plugins.

The runnable version of this page is [examples/plugin-custom-emitter](https://github.com/A-Dev-Kit/lombok-typescript/tree/main/examples/plugin-custom-emitter).

## 1. A runtime decorator

Codegen finds decorators by name, so any decorator works. Defining it with the library's helpers keeps it on the same metadata backend as the built-ins:

```ts
// diffable/decorator.ts
import { defineClassDecorator } from 'lombok-typescript/legacy';

export const DIFFABLE_KEY = 'diffable:class';

export const Diffable = defineClassDecorator((backend, target) => {
  backend.metadata.set(DIFFABLE_KEY, target, undefined, true);
});
```

## 2. An emitter

An emitter is an object with a unique `name` and optional hooks. Each hook receives the analyzed class (`ClassInfo`) and returns a list of unindented code blocks, or an empty list when the class doesn't use the emitter.

| Hook                 | Output goes to                                                   |
| -------------------- | ---------------------------------------------------------------- |
| `declarations`       | Top-level functions and classes in `.lombok.ts`                  |
| `applyStatements`    | `apply<Class>Generated(ctor)`, with `ctor` and `prototype` bound |
| `interfaceMembers`   | `interface <Class>` in `.lombok.augment.d.ts`                    |
| `moduleDeclarations` | Other blocks in the shim's `declare module`, such as namespaces  |
| `sourceTypeImports`  | Type imports from the source module                              |
| `imports`            | Full import statements for runtime helpers                       |

```ts
// diffable/plugin.ts
import { definePlugin, type ClassInfo, type CodegenEmitter } from 'lombok-typescript/codegen';
import { DIFFABLE_KEY } from './decorator.js';

const isDiffable = (info: ClassInfo) => info.decorators.some((d) => d.name === 'Diffable');

function renderDiff(info: ClassInfo): string {
  const checks = info.fields
    .filter((field) => !field.isStatic)
    .map(
      (field) =>
        `  if (!Object.is(this.${field.name}, other.${field.name})) changed.push('${field.name}');`,
    );
  return [
    `function ${info.name}_diff(this: ${info.name}, other: ${info.name}): string[] {`,
    '  const changed: string[] = [];',
    ...checks,
    '  return changed;',
    '}',
  ].join('\n');
}

export const diffEmitter: CodegenEmitter = {
  name: 'diffable',
  declarations: (info) => (isDiffable(info) ? [renderDiff(info)] : []),
  applyStatements: (info) => (isDiffable(info) ? [`prototype.diff = ${info.name}_diff;`] : []),
  interfaceMembers: (info) => (isDiffable(info) ? [`diff(other: ${info.name}): string[];`] : []),
};

export const diffablePlugin = definePlugin({
  name: 'lombok-plugin-diffable',
  emitters: [diffEmitter],
  compositionRules: [['Diffable', 'UtilityClass']],
  metadataKeys: { DIFFABLE: DIFFABLE_KEY },
});
```

Plugin emitters run after the built-ins, in the order plugins are listed, so their output always follows the built-in output for the same class.

## 3. Register it

List the plugin in `lombok.config.ts`. The config file is bundled before it runs, so it can import TypeScript plugin files directly:

```ts
import { defineConfig } from 'lombok-typescript';
import { diffablePlugin } from './diffable/plugin.js';

export default defineConfig({
  plugins: [diffablePlugin],
});
```

Then call the generated apply function once at startup, as with the built-in decorators:

```ts
import { applyAllGenerated } from '../.lombok/src/invoice.lombok.js';
import { Invoice } from './invoice.js';

applyAllGenerated({ Invoice });
new Invoice('INV-1', 120, 'draft').diff(new Invoice('INV-1', 150, 'sent')); // ['total', 'status']
```

### Programmatic use

`CodeGenerator` takes a `PluginRegistry`. Without one it uses the default registry that `registerLombokPlugin()` fills:

```ts
import { CodeGenerator, createPluginRegistry } from 'lombok-typescript/codegen';

await new CodeGenerator({ plugins: createPluginRegistry([diffablePlugin]) }).generate();
```

## Validation

Registration fails, and leaves the registry unchanged, when:

- another plugin already uses the same `name`;
- an emitter `name` matches a built-in emitter (such as `builder` or `equals`), another plugin's emitter, or another emitter in the same plugin;
- a metadata key starts with the reserved `lombok-ts:` prefix or is already claimed;
- the plugin object is malformed. For plugins listed in a config file, the error names that file.

A class that breaks a composition rule fails codegen with the same message as the built-in rules, for example `Class "Helpers": @Diffable and @UtilityClass cannot be used together.`
