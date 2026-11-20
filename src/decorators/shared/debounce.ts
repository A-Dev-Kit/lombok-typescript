import type { Backend } from '../../core/backend.js';
import { MetadataKeys } from '../../core/metadata-keys.js';
import type { PropertyName } from '../../core/types.js';

export interface DebounceOptions {
  leading?: boolean;
  trailing?: boolean;
}

export interface DebouncedMethod<T extends (...args: unknown[]) => unknown> {
  (this: unknown, ...args: Parameters<T>): void;
  cancel(): void;
  flush(): void;
}

export function debounceMethod<T extends (...args: unknown[]) => unknown>(
  original: T,
  waitMs: number,
  options: DebounceOptions = {},
): DebouncedMethod<T> {
  const leading = options.leading ?? false;
  const trailing = options.trailing ?? true;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let lastThis: unknown;
  let lastArgs: Parameters<T> | undefined;

  const wrapped = function (this: unknown, ...args: Parameters<T>) {
    // eslint-disable-next-line @typescript-eslint/no-this-alias -- debounce must preserve `this` for trailing call
    lastThis = this;
    lastArgs = args;
    const callLeading = leading && timer === undefined;
    if (timer !== undefined) {
      clearTimeout(timer);
      timer = undefined;
    }
    if (callLeading) {
      original.apply(this, args);
    }
    if (trailing) {
      timer = setTimeout(() => {
        timer = undefined;
        if (!callLeading && lastArgs !== undefined) {
          original.apply(lastThis, lastArgs);
        }
      }, waitMs);
    }
  } as DebouncedMethod<T>;

  wrapped.cancel = () => {
    if (timer !== undefined) {
      clearTimeout(timer);
      timer = undefined;
    }
    lastArgs = undefined;
  };

  wrapped.flush = function (this: unknown) {
    if (timer !== undefined) {
      clearTimeout(timer);
      timer = undefined;
    }
    if (lastArgs !== undefined) {
      original.apply(lastThis ?? this, lastArgs);
      lastArgs = undefined;
    }
  };

  return wrapped;
}

export function debounceMethodLegacy(
  backend: Backend,
  targetPrototype: object,
  propertyKey: PropertyName,
  descriptor: PropertyDescriptor,
  waitMs: number,
  options: DebounceOptions = {},
): PropertyDescriptor | void {
  backend.metadata.set(MetadataKeys.DEBOUNCE, targetPrototype, propertyKey, { waitMs, ...options });
  const original = descriptor.value;
  if (typeof original !== 'function') return;
  return {
    ...descriptor,
    value: debounceMethod(original as (...args: unknown[]) => unknown, waitMs, options),
  };
}

export function debounceMethodStage3<This, Args extends unknown[], Return>(
  backend: Backend,
  value: (this: This, ...args: Args) => Return,
  context: ClassMethodDecoratorContext<This, (this: This, ...args: Args) => Return>,
  waitMs: number,
  options: DebounceOptions = {},
): (this: This, ...args: Args) => Return {
  backend.metadata.set(MetadataKeys.DEBOUNCE, context.metadata as object, context.name, {
    waitMs,
    ...options,
  });
  return debounceMethod(value as (...args: unknown[]) => unknown, waitMs, options) as unknown as (
    this: This,
    ...args: Args
  ) => Return;
}
