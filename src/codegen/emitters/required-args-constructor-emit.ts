import type { ClassInfo, FieldInfo } from '../types.js';
import {
  assertDistinctFactoryNames,
  emitFactoryApplyAssignment,
  emitFactoryFn,
  emitFactoryNamespace,
  constructorFactoryEmitter,
  hasFactoryDecorator,
  REQUIRED_ARGS_SPEC,
  resolveStaticName,
} from './constructor-factory.js';

/** Default static-factory name when `@RequiredArgsConstructor` is used without options. */
export const DEFAULT_REQUIRED_ARGS_STATIC_NAME = REQUIRED_ARGS_SPEC.defaultStaticName;

/** True when the class carries `@RequiredArgsConstructor`. */
export function hasRequiredArgsConstructor(info: ClassInfo): boolean {
  return hasFactoryDecorator(info, REQUIRED_ARGS_SPEC);
}

/**
 * Resolve the static-factory name from the first decorator argument.
 * `@RequiredArgsConstructor({ staticName: 'of' })` returns `'of'`; any other
 * shape falls back to `requiredArgs`.
 */
export function getRequiredArgsStaticName(info: ClassInfo): string {
  return resolveStaticName(info, REQUIRED_ARGS_SPEC);
}

/**
 * Fields that become factory parameters: non-static, non-optional, no
 * initializer, and either `readonly` or `@NonNull`. Declaration order.
 */
export function requiredArgsFields(info: ClassInfo): FieldInfo[] {
  return REQUIRED_ARGS_SPEC.paramFields(info);
}

/** Free-standing factory taking the required fields as parameters. */
export function emitRequiredArgsConstructorFn(info: ClassInfo): string {
  if (!hasRequiredArgsConstructor(info)) return '';
  assertDistinctFactoryNames(info);
  return emitFactoryFn(info, REQUIRED_ARGS_SPEC);
}

/** Assignment installing the factory inside the `apply${Name}Generated(ctor)` block. */
export function emitRequiredArgsConstructorApplyAssignment(info: ClassInfo): string {
  if (!hasRequiredArgsConstructor(info)) return '';
  assertDistinctFactoryNames(info);
  return emitFactoryApplyAssignment(info, REQUIRED_ARGS_SPEC);
}

/** Declaration-shim namespace typing `Class.requiredArgs(...)` (or the custom `staticName`). */
export function emitRequiredArgsConstructorNamespace(info: ClassInfo): string[] {
  if (!hasRequiredArgsConstructor(info)) return [];
  assertDistinctFactoryNames(info);
  return emitFactoryNamespace(info, REQUIRED_ARGS_SPEC);
}

export const requiredArgsConstructorEmitter = constructorFactoryEmitter(
  'requiredArgsConstructor',
  REQUIRED_ARGS_SPEC,
);
