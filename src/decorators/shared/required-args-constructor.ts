import type { Backend } from '../../core/backend.js';
import { MetadataKeys } from '../../core/metadata-keys.js';
import type { AnyClass } from '../../legacy/decorate.js';

/**
 * Visibility hint for the generated factory. TypeScript has no runtime access
 * modifiers, so this value is recorded in metadata for tooling only; the
 * generated factory is always callable at runtime.
 */
export type RequiredArgsConstructorAccess = 'public' | 'protected' | 'private';

export interface RequiredArgsConstructorOptions {
  /**
   * Name of the generated static factory on the class. Defaults to `'requiredArgs'`.
   * Set to e.g. `'of'` to produce `Class.of(...)` (matches Java Lombok's
   * `@RequiredArgsConstructor(staticName = "of")`).
   */
  staticName?: string;
  /**
   * Documented visibility of the factory. Recorded in metadata for tooling;
   * no runtime enforcement (TypeScript has no runtime access control).
   */
  access?: RequiredArgsConstructorAccess;
}

/** Default static-factory name when `staticName` is not provided. */
export const DEFAULT_REQUIRED_ARGS_STATIC_NAME = 'requiredArgs';

/** Shape stored under `MetadataKeys.REQUIRED_ARGS_CONSTRUCTOR` at class scope. */
export interface RequiredArgsConstructorMetadata {
  staticName: string;
  access: RequiredArgsConstructorAccess;
}

function normalize(
  input: RequiredArgsConstructorOptions | undefined,
): RequiredArgsConstructorMetadata {
  const staticName = input?.staticName ?? DEFAULT_REQUIRED_ARGS_STATIC_NAME;
  if (typeof staticName !== 'string' || staticName.trim().length === 0) {
    throw new TypeError(
      '@RequiredArgsConstructor: `staticName` must be a non-empty string when provided',
    );
  }
  return {
    staticName,
    access: input?.access ?? 'public',
  };
}

/**
 * Legacy backend entry: record the options so codegen can emit the static
 * factory. No runtime behavior; the codegen emitter does the work.
 */
export function requiredArgsConstructorClassLegacy(
  backend: Backend,
  target: AnyClass,
  options: RequiredArgsConstructorOptions = {},
): void {
  backend.metadata.set(
    MetadataKeys.REQUIRED_ARGS_CONSTRUCTOR,
    target,
    undefined,
    normalize(options),
  );
}

/** Stage 3 backend entry. Mirrors the legacy flow against the context metadata bag. */
export function requiredArgsConstructorClassStage3(
  backend: Backend,
  _value: AnyClass,
  context: ClassDecoratorContext,
  options: RequiredArgsConstructorOptions = {},
): void {
  backend.metadata.set(
    MetadataKeys.REQUIRED_ARGS_CONSTRUCTOR,
    context.metadata as object,
    undefined,
    normalize(options),
  );
}
