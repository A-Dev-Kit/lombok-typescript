import type { ClassInfo } from '../types.js';
import {
  assertDistinctFactoryNames,
  emitFactoryApplyAssignment,
  emitFactoryFn,
  emitFactoryNamespace,
  constructorFactoryEmitter,
  factoryDecoratorArg,
  hasFactoryDecorator,
  NO_ARGS_SPEC,
  resolveStaticName,
  uninitializedRequiredFields,
} from './constructor-factory.js';

/** Default static-factory name when `@NoArgsConstructor` is used without options. */
export const DEFAULT_NO_ARGS_STATIC_NAME = NO_ARGS_SPEC.defaultStaticName;

/** True when the class carries `@NoArgsConstructor`. */
export function hasNoArgsConstructor(info: ClassInfo): boolean {
  return hasFactoryDecorator(info, NO_ARGS_SPEC);
}

/**
 * Resolve the static-factory name from the first decorator argument.
 * `@NoArgsConstructor()` returns the default; `@NoArgsConstructor({ staticName: 'create' })`
 * returns `'create'`. Any other shape falls back to the default.
 */
export function getNoArgsStaticName(info: ClassInfo): string {
  return resolveStaticName(info, NO_ARGS_SPEC);
}

/** True when the decorator argument sets `force: true`. */
export function getNoArgsForce(info: ClassInfo): boolean {
  const raw = factoryDecoratorArg(info, NO_ARGS_SPEC);
  if (raw === undefined) return false;
  return /force\s*:\s*true\b/u.test(raw);
}

/**
 * Codegen-time guards: a `staticName` shared with another constructor factory,
 * and required fields that lack an initializer unless `{ force: true }`.
 */
export function assertNoArgsConstructor(info: ClassInfo): void {
  if (!hasNoArgsConstructor(info)) return;
  assertDistinctFactoryNames(info);

  if (getNoArgsForce(info)) return;

  const missing = uninitializedRequiredFields(info);
  if (missing.length === 0) return;
  const names = missing.map((f) => `"${f.name}"`).join(', ');
  const noun = missing.length === 1 ? 'field' : 'fields';
  const verb = missing.length === 1 ? 'has' : 'have';
  throw new Error(
    `Class "${info.name}": @NoArgsConstructor requires { force: true } because ${noun} ${names} ${verb} no initializer.`,
  );
}

/** Free-standing no-args factory; no fields are assigned. */
export function emitNoArgsConstructorFn(info: ClassInfo): string {
  if (!hasNoArgsConstructor(info)) return '';
  assertNoArgsConstructor(info);
  return emitFactoryFn(info, NO_ARGS_SPEC);
}

/** Assignment installing the factory inside the `apply${Name}Generated(ctor)` block. */
export function emitNoArgsConstructorApplyAssignment(info: ClassInfo): string {
  if (!hasNoArgsConstructor(info)) return '';
  assertNoArgsConstructor(info);
  return emitFactoryApplyAssignment(info, NO_ARGS_SPEC);
}

/** Declaration-shim namespace typing `Class.noArgs()` (or the custom `staticName`). */
export function emitNoArgsConstructorNamespace(info: ClassInfo): string[] {
  if (!hasNoArgsConstructor(info)) return [];
  assertNoArgsConstructor(info);
  return emitFactoryNamespace(info, NO_ARGS_SPEC);
}

export const noArgsConstructorEmitter = constructorFactoryEmitter(
  'noArgsConstructor',
  NO_ARGS_SPEC,
  assertNoArgsConstructor,
);
