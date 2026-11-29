import { computeBackoffDelay, sleep, type BackoffStrategy } from './timing-utils.js';
import type { Backend } from '../../core/backend.js';
import { MetadataKeys } from '../../core/metadata-keys.js';
import type { PropertyName } from '../../core/types.js';

export interface RetryOptions {
  /** Total attempts including the first call. Default `3`. */
  attempts?: number;
  /** Base delay in ms between retries. Default `1000`. */
  delay?: number;
  backoff?: BackoffStrategy;
  retryIf?: (error: unknown) => boolean;
  /** Per-attempt timeout in ms. */
  timeout?: number;
}

async function runWithTimeout<T>(fn: () => Promise<T>, timeoutMs: number): Promise<T> {
  return Promise.race([
    fn(),
    new Promise<T>((_, reject) => {
      setTimeout(() => reject(new Error('Retry attempt timed out')), timeoutMs);
    }),
  ]);
}

export function retryMethod<T extends (...args: unknown[]) => Promise<unknown>>(
  original: T,
  options: RetryOptions = {},
): T {
  const attempts = options.attempts ?? 3;
  const delay = options.delay ?? 1000;
  const backoff = options.backoff ?? 'fixed';
  const retryIf = options.retryIf ?? (() => true);

  return async function (this: unknown, ...args: unknown[]) {
    let lastError: unknown;
    for (let attempt = 1; attempt <= attempts; attempt++) {
      try {
        const run = () => original.apply(this, args) as Promise<unknown>;
        if (options.timeout !== undefined) {
          return await runWithTimeout(run, options.timeout);
        }
        return await run();
      } catch (error) {
        lastError = error;
        if (attempt >= attempts || !retryIf(error)) {
          throw error;
        }
        await sleep(computeBackoffDelay(delay, attempt, backoff));
      }
    }
    throw lastError;
  } as T;
}

export function retryMethodLegacy(
  backend: Backend,
  targetPrototype: object,
  propertyKey: PropertyName,
  descriptor: PropertyDescriptor,
  options: RetryOptions = {},
): PropertyDescriptor | void {
  backend.metadata.set(MetadataKeys.RETRY, targetPrototype, propertyKey, options);
  const original = descriptor.value;
  if (typeof original !== 'function') return;
  return {
    ...descriptor,
    value: retryMethod(original as (...args: unknown[]) => Promise<unknown>, options),
  };
}

export function retryMethodStage3<This, Args extends unknown[], Return>(
  backend: Backend,
  value: (this: This, ...args: Args) => Return,
  context: ClassMethodDecoratorContext<This, (this: This, ...args: Args) => Return>,
  options: RetryOptions = {},
): (this: This, ...args: Args) => Return {
  backend.metadata.set(MetadataKeys.RETRY, context.metadata as object, context.name, options);
  return retryMethod(
    value as unknown as (...args: unknown[]) => Promise<unknown>,
    options,
  ) as unknown as (this: This, ...args: Args) => Return;
}
