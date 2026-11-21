import type { ClassInfo, FieldInfo } from '../types.js';
import { hasClassDecorator } from './decorator-queries.js';
import { formatFieldTypeForEmit } from './field-selection.js';
import type { CodegenEmitter } from './types.js';

/**
 * Describes one constructor-style static factory decorator
 * (`@AllArgsConstructor`, `@NoArgsConstructor`, `@RequiredArgsConstructor`).
 * Each spec owns its decorator name, default factory name, and the fields that
 * become factory parameters; the emission itself is shared.
 */
export interface ConstructorFactorySpec {
  readonly decoratorName: string;
  readonly defaultStaticName: string;
  /** Suffix of the free-standing function, e.g. `allArgs` for `User_allArgs`. */
  readonly fnSuffix: string;
  /** Fields that become parameters and are assigned on the new instance. */
  readonly paramFields: (info: ClassInfo) => FieldInfo[];
}

/** Instance fields only; Java constructor annotations ignore statics, including type shims. */
export function instanceFields(info: ClassInfo): FieldInfo[] {
  return info.fields.filter((f) => !f.isStatic);
}

export function hasFactoryDecorator(info: ClassInfo, spec: ConstructorFactorySpec): boolean {
  return hasClassDecorator(info, spec.decoratorName);
}

/** Raw source text of the decorator's first argument, if it is an options literal. */
export function factoryDecoratorArg(
  info: ClassInfo,
  spec: ConstructorFactorySpec,
): string | undefined {
  const raw = info.decorators.find((d) => d.name === spec.decoratorName)?.arguments[0];
  return typeof raw === 'string' ? raw : undefined;
}

/**
 * Resolve the factory name from `{ staticName: '...' }`. Any other argument
 * shape falls back to the default so codegen stays total.
 */
export function resolveStaticName(info: ClassInfo, spec: ConstructorFactorySpec): string {
  const raw = factoryDecoratorArg(info, spec);
  if (raw === undefined) return spec.defaultStaticName;
  const match = /staticName\s*:\s*['"]([^'"]+)['"]/u.exec(raw);
  return match?.[1] ?? spec.defaultStaticName;
}

function factoryFnName(info: ClassInfo, spec: ConstructorFactorySpec): string {
  return `${info.name}_${spec.fnSuffix}`;
}

/**
 * Optional fields stay `name?: T` only after the last required parameter;
 * earlier ones become `name: T | undefined`, since TS1016 forbids a required
 * parameter after an optional one.
 */
function paramList(fields: readonly FieldInfo[]): string {
  const lastRequired = fields.map((f) => f.isOptional).lastIndexOf(false);
  return fields
    .map((f, index) => {
      const type = formatFieldTypeForEmit(f.type, f.isOptional);
      if (!f.isOptional) return `${f.name}: ${type}`;
      return index > lastRequired ? `${f.name}?: ${type}` : `${f.name}: ${type} | undefined`;
    })
    .join(', ');
}

/** True when the source already declares a static member with the factory name (type shim). */
function hasStaticFactoryShim(info: ClassInfo, staticName: string): boolean {
  return (
    info.fields.some((f) => f.isStatic && f.name === staticName) ||
    info.methods.some((m) => m.isStatic && m.name === staticName)
  );
}

/**
 * Free-standing factory. `Object.create(ctor.prototype)` skips the user's
 * constructor and field initializers while keeping `instanceof` identity;
 * parameters are assigned in declaration order.
 */
export function emitFactoryFn(info: ClassInfo, spec: ConstructorFactorySpec): string {
  const fields = spec.paramFields(info);
  // `readonly` fields reject `instance.x = x` (TS2540), so assign through a writable view.
  const target = fields.some((f) => f.isReadonly) ? 'writable' : 'instance';
  const writableView =
    target === 'writable'
      ? `\n  const writable = instance as { -readonly [K in keyof ${info.name}]: ${info.name}[K] };`
      : '';
  const assigns = fields.map((f) => `  ${target}.${f.name} = ${f.name};`).join('\n');
  const body = fields.length === 0 ? '' : `${writableView}\n${assigns}`;

  return `
function ${factoryFnName(info, spec)}(${paramList(fields)}): ${info.name} {
  const instance = Object.create(${info.name}.prototype) as ${info.name};${body}
  return instance;
}`.trim();
}

/** Assignment installing the factory on the constructor inside `apply${Name}Generated`. */
export function emitFactoryApplyAssignment(info: ClassInfo, spec: ConstructorFactorySpec): string {
  const staticName = resolveStaticName(info, spec);
  const params = paramList(spec.paramFields(info));
  return `(ctor as typeof ${info.name} & { ${staticName}(${params}): ${info.name} }).${staticName} = ${factoryFnName(info, spec)};`;
}

/**
 * Declaration-shim namespace typing the factory in `.lombok.augment.d.ts`.
 * Skipped when a `declare static <name>` shim exists, since a namespace
 * function with the same name would be a TS2300 duplicate identifier.
 */
export function emitFactoryNamespace(info: ClassInfo, spec: ConstructorFactorySpec): string[] {
  const staticName = resolveStaticName(info, spec);
  if (hasStaticFactoryShim(info, staticName)) return [];
  const params = paramList(spec.paramFields(info));
  return [`namespace ${info.name} {\n  export function ${staticName}(${params}): ${info.name};\n}`];
}

/**
 * Emitter for one constructor-factory decorator. `validate` runs before any
 * output so every hook reports the same codegen-time errors.
 */
export function constructorFactoryEmitter(
  name: string,
  spec: ConstructorFactorySpec,
  validate: (info: ClassInfo) => void = assertDistinctFactoryNames,
): CodegenEmitter {
  const applies = (info: ClassInfo): boolean => {
    if (!hasFactoryDecorator(info, spec)) return false;
    validate(info);
    return true;
  };
  return {
    name,
    declarations: (info) => (applies(info) ? [emitFactoryFn(info, spec)] : []),
    applyStatements: (info) => (applies(info) ? [emitFactoryApplyAssignment(info, spec)] : []),
    moduleDeclarations: (info) => (applies(info) ? emitFactoryNamespace(info, spec) : []),
  };
}

/** Required instance fields with no initializer. */
export function uninitializedRequiredFields(info: ClassInfo): FieldInfo[] {
  return instanceFields(info).filter((f) => !f.isOptional && !f.hasDefault);
}

function isRequiredArg(field: FieldInfo): boolean {
  return field.isReadonly || field.decorators.some((d) => d.name === 'NonNull');
}

export const ALL_ARGS_SPEC: ConstructorFactorySpec = {
  decoratorName: 'AllArgsConstructor',
  defaultStaticName: 'allArgs',
  fnSuffix: 'allArgs',
  paramFields: instanceFields,
};

export const NO_ARGS_SPEC: ConstructorFactorySpec = {
  decoratorName: 'NoArgsConstructor',
  defaultStaticName: 'noArgs',
  fnSuffix: 'noArgs',
  paramFields: () => [],
};

/**
 * Java `@RequiredArgsConstructor` takes final and `@NonNull` fields that are
 * not initialized; the TypeScript analogue of `final` is `readonly`.
 */
export const REQUIRED_ARGS_SPEC: ConstructorFactorySpec = {
  decoratorName: 'RequiredArgsConstructor',
  defaultStaticName: 'requiredArgs',
  fnSuffix: 'requiredArgs',
  paramFields: (info) => uninitializedRequiredFields(info).filter(isRequiredArg),
};

/** Declaration order defines which decorator is named first in collision errors. */
const CONSTRUCTOR_FACTORY_SPECS: readonly ConstructorFactorySpec[] = [
  ALL_ARGS_SPEC,
  NO_ARGS_SPEC,
  REQUIRED_ARGS_SPEC,
];

/**
 * Two constructor factories on one class must not resolve to the same static
 * name, or one assignment would silently overwrite the other.
 */
export function assertDistinctFactoryNames(info: ClassInfo): void {
  const present = CONSTRUCTOR_FACTORY_SPECS.filter((spec) => hasFactoryDecorator(info, spec));
  for (let later = 1; later < present.length; later++) {
    for (let earlier = 0; earlier < later; earlier++) {
      const a = present[earlier]!;
      const b = present[later]!;
      const staticName = resolveStaticName(info, b);
      if (resolveStaticName(info, a) === staticName) {
        throw new Error(
          `Class "${info.name}": @${b.decoratorName} and @${a.decoratorName} cannot share staticName "${staticName}".`,
        );
      }
    }
  }
}
