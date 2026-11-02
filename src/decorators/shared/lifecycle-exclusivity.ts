import type { Backend } from '../../core/backend.js';
import { MetadataKeys } from '../../core/metadata-keys.js';

/** Class decorators that take over instance creation. */
const LIFECYCLE_METADATA_KEYS = {
  Singleton: MetadataKeys.SINGLETON,
  Prototype: MetadataKeys.PROTOTYPE,
  Pool: MetadataKeys.POOL,
  Multiton: MetadataKeys.MULTITON,
} as const;

export type LifecycleDecorator = keyof typeof LIFECYCLE_METADATA_KEYS;

/** Which lifecycle decorators each one refuses to share a class (or class chain) with. */
export const LIFECYCLE_CONFLICTS: Readonly<
  Record<LifecycleDecorator, readonly LifecycleDecorator[]>
> = {
  Multiton: ['Singleton', 'Prototype', 'Pool'],
  Singleton: ['Multiton'],
  Prototype: ['Multiton'],
  Pool: ['Multiton'],
};

/**
 * Stacked decorators see each other's wrapper subclass (legacy) or the inherited
 * `context.metadata` object (Stage 3), so the lookup walks the prototype chain.
 */
function hasMetadataInChain(backend: Backend, key: string, scope: object): boolean {
  for (
    let current: object | null = scope;
    current !== null;
    current = Object.getPrototypeOf(current)
  ) {
    if (backend.metadata.has(key, current)) return true;
  }
  return false;
}

/**
 * Throw when `decorator` is applied to a class that already carries a conflicting
 * lifecycle decorator. `scope` is the legacy constructor or the Stage 3 `context.metadata`.
 */
export function assertLifecycleCompatible(
  backend: Backend,
  scope: object,
  decorator: LifecycleDecorator,
  className: string,
): void {
  for (const other of LIFECYCLE_CONFLICTS[decorator]) {
    if (hasMetadataInChain(backend, LIFECYCLE_METADATA_KEYS[other], scope)) {
      throw new Error(`Class "${className}": @${decorator} and @${other} cannot be used together.`);
    }
  }
}
