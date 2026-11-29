import type { Backend } from '../../core/backend.js';
import { MetadataKeys } from '../../core/metadata-keys.js';
import type { PropertyName } from '../../core/types.js';

export interface ThrottledMethod<T extends (...args: unknown[]) => unknown> {
  (this: unknown, ...args: Parameters<T>): void;
  cancel(): void;
  flush(): void;
}

export function throttleMethod<T extends (...args: unknown[]) => unknown>(
  original: T,
  intervalMs: number,
): ThrottledMethod<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let lastThis: unknown;
  let lastArgs: Parameters<T> | undefined;
  let throttled = false;

  const wrapped = function (this: unknown, ...args: Parameters<T>) {
    // eslint-disable-next-line @typescript-eslint/no-this-alias -- throttle must preserve `this` for flush
    lastThis = this;
    lastArgs = args;
    if (!throttled) {
      throttled = true;
      original.apply(this, args);
      timer = setTimeout(() => {
        throttled = false;
        timer = undefined;
      }, intervalMs);
    }
  } as ThrottledMethod<T>;

  wrapped.cancel = () => {
    if (timer !== undefined) {
      clearTimeout(timer);
      timer = undefined;
    }
    throttled = false;
    lastArgs = undefined;
  };

  wrapped.flush = function (this: unknown) {
    if (lastArgs !== undefined) {
      original.apply(lastThis ?? this, lastArgs);
      lastArgs = undefined;
    }
    wrapped.cancel();
  };

  return wrapped;
}

export function throttleMethodLegacy(
  backend: Backend,
  targetPrototype: object,
  propertyKey: PropertyName,
  descriptor: PropertyDescriptor,
  intervalMs: number,
): PropertyDescriptor | void {
  backend.metadata.set(MetadataKeys.THROTTLE, targetPrototype, propertyKey, { intervalMs });
  const original = descriptor.value;
  if (typeof original !== 'function') return;
  return {
    ...descriptor,
    value: throttleMethod(original as (...args: unknown[]) => unknown, intervalMs),
  };
}

export function throttleMethodStage3<This, Args extends unknown[], Return>(
  backend: Backend,
  value: (this: This, ...args: Args) => Return,
  context: ClassMethodDecoratorContext<This, (this: This, ...args: Args) => Return>,
  intervalMs: number,
): (this: This, ...args: Args) => Return {
  backend.metadata.set(MetadataKeys.THROTTLE, context.metadata as object, context.name, {
    intervalMs,
  });
  return throttleMethod(value as (...args: unknown[]) => unknown, intervalMs) as unknown as (
    this: This,
    ...args: Args
  ) => Return;
}
