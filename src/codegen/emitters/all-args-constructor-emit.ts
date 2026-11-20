import type { ClassInfo } from '../types.js';
import {
  ALL_ARGS_SPEC,
  assertDistinctFactoryNames,
  emitFactoryApplyAssignment,
  emitFactoryFn,
  emitFactoryNamespace,
  constructorFactoryEmitter,
  hasFactoryDecorator,
  resolveStaticName,
} from './constructor-factory.js';

/** Default static-factory name when `@AllArgsConstructor` is used without options. */
export const DEFAULT_ALL_ARGS_STATIC_NAME = ALL_ARGS_SPEC.defaultStaticName;

/** True when the class carries `@AllArgsConstructor`. */
export function hasAllArgsConstructor(info: ClassInfo): boolean {
  return hasFactoryDecorator(info, ALL_ARGS_SPEC);
}

/**
 * Resolve the static-factory name from the first decorator argument.
 * `@AllArgsConstructor()` returns the default; `@AllArgsConstructor({ staticName: 'of' })`
 * returns `'of'`. Any other shape falls back to the default to keep codegen total.
 */
export function getAllArgsStaticName(info: ClassInfo): string {
  return resolveStaticName(info, ALL_ARGS_SPEC);
}

/**
 * Emit the free-standing factory function for the class. Every instance field
 * is a parameter, assigned in declaration order (Java `@AllArgsConstructor` parity).
 */
export function emitAllArgsConstructorFn(info: ClassInfo): string {
  if (!hasAllArgsConstructor(info)) return '';
  assertDistinctFactoryNames(info);
  return emitFactoryFn(info, ALL_ARGS_SPEC);
}

/** Assignment installing the factory inside the `apply${Name}Generated(ctor)` block. */
export function emitAllArgsConstructorApplyAssignment(info: ClassInfo): string {
  if (!hasAllArgsConstructor(info)) return '';
  assertDistinctFactoryNames(info);
  return emitFactoryApplyAssignment(info, ALL_ARGS_SPEC);
}

/** Declaration-shim namespace typing `Class.allArgs(...)` (or the custom `staticName`). */
export function emitAllArgsConstructorNamespace(info: ClassInfo): string[] {
  if (!hasAllArgsConstructor(info)) return [];
  return emitFactoryNamespace(info, ALL_ARGS_SPEC);
}

export const allArgsConstructorEmitter = constructorFactoryEmitter(
  'allArgsConstructor',
  ALL_ARGS_SPEC,
);
