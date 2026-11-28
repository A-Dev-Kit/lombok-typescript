import type { Backend } from '../../core/backend.js';
import { MetadataKeys } from '../../core/metadata-keys.js';
import type { AnyClass } from '../../legacy/decorate.js';
import { assertLifecycleCompatible } from './lifecycle-exclusivity.js';

export interface MultitonOptions {
  /**
   * Derive the instance key from constructor arguments. When set, `new Class(...args)`
   * also returns the instance cached under `key(...args)`.
   */
  key?(...args: unknown[]): string;
}

/**
 * Type of a `@Multiton`-decorated class: the original constructor plus the runtime statics.
 * `experimentalDecorators` does not propagate the wrapper's static additions, so cast when you
 * want typed access: `(Region as MultitonClass<typeof Region>).getInstance('eu')`.
 */
export type MultitonClass<T extends new (...args: never[]) => object> = T & {
  getInstance(key: string, ...args: ConstructorParameters<T>): InstanceType<T>;
  instances(): ReadonlyMap<string, InstanceType<T>>;
  clearInstances(key?: string): void;
};

function assertOptions(options: MultitonOptions): void {
  if (options.key !== undefined && typeof options.key !== 'function') {
    throw new TypeError('@Multiton: `key` must be a function when provided');
  }
}

function assertKey(key: unknown): asserts key is string {
  if (typeof key !== 'string') {
    throw new TypeError(`@Multiton: instance key must be a string, got ${typeof key}`);
  }
}

function defineStatic(target: AnyClass, name: string, value: (...args: never[]) => unknown): void {
  Object.defineProperty(target, name, {
    value,
    writable: false,
    enumerable: false,
    configurable: false,
  });
}

function keyedSubclass(
  target: AnyClass,
  cache: Map<string, object>,
  keyOf: (...args: unknown[]) => string,
): AnyClass {
  return class extends target {
    constructor(...args: unknown[]) {
      const key = keyOf(...args);
      assertKey(key);
      const existing = cache.get(key);
      if (existing) {
        return existing;
      }
      super(...args);
      cache.set(key, this as object);
    }
  };
}

function wrapMultitonClass(target: AnyClass, options: MultitonOptions): AnyClass {
  const cache = new Map<string, object>();
  const MultitonWrapper: AnyClass = options.key
    ? keyedSubclass(target, cache, options.key)
    : class extends target {};

  // Construct through `target` with the wrapper as `new.target` so `instanceof` holds
  // without re-entering the keyed wrapper constructor.
  const create = (args: unknown[]): object =>
    Reflect.construct(target, args, MultitonWrapper) as object;

  defineStatic(
    MultitonWrapper,
    'getInstance',
    function getInstance(key: string, ...args: unknown[]) {
      assertKey(key);
      const existing = cache.get(key);
      if (existing) return existing;
      const created = create(args);
      cache.set(key, created);
      return created;
    },
  );

  defineStatic(MultitonWrapper, 'instances', function instances(): ReadonlyMap<string, object> {
    return new Map(cache);
  });

  defineStatic(MultitonWrapper, 'clearInstances', function clearInstances(key?: string): void {
    if (key === undefined) {
      cache.clear();
      return;
    }
    cache.delete(key);
  });

  return MultitonWrapper;
}

export function multitonClassLegacy(
  backend: Backend,
  target: AnyClass,
  options: MultitonOptions,
): AnyClass {
  assertOptions(options);
  assertLifecycleCompatible(backend, target, 'Multiton', target.name || 'anonymous');
  backend.metadata.set(MetadataKeys.MULTITON, target, undefined, options);
  return wrapMultitonClass(target, options);
}

export function multitonClassStage3(
  backend: Backend,
  value: AnyClass,
  context: ClassDecoratorContext,
  options: MultitonOptions,
): AnyClass {
  assertOptions(options);
  const scope = context.metadata as object;
  assertLifecycleCompatible(backend, scope, 'Multiton', String(context.name ?? 'anonymous'));
  backend.metadata.set(MetadataKeys.MULTITON, scope, undefined, options);
  return wrapMultitonClass(value, options);
}
