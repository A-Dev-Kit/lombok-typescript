import 'reflect-metadata';
import { describe, expect, it, vi } from 'vitest';
import { retryMethod, retryMethodLegacy, retryMethodStage3 } from './retry.js';
import { legacyBackend } from '../../legacy/backend.js';

function makeMethodContext(name: string): ClassMethodDecoratorContext {
  return {
    kind: 'method',
    name,
    static: false,
    private: false,
    metadata: {},
    addInitializer: () => {},
  } as unknown as ClassMethodDecoratorContext;
}

describe('@Retry (runtime)', () => {
  it('retryMethod retries async failures', async () => {
    const fn = vi.fn().mockRejectedValueOnce(new Error('fail')).mockResolvedValue('ok');
    const wrapped = retryMethod(fn, { attempts: 2, delay: 1 });
    await expect(wrapped()).resolves.toBe('ok');
    expect(fn).toHaveBeenCalledTimes(2);
  });

  it('retryMethod honors retryIf', async () => {
    const fn = vi.fn().mockRejectedValue(new Error('no-retry'));
    const wrapped = retryMethod(fn, {
      attempts: 3,
      delay: 1,
      retryIf: (error) => (error as Error).message === 'retry',
    });
    await expect(wrapped()).rejects.toThrow('no-retry');
    expect(fn).toHaveBeenCalledOnce();
  });

  it('retryMethod uses exponential backoff', async () => {
    vi.useFakeTimers();
    const fn = vi.fn().mockRejectedValueOnce(new Error('x')).mockResolvedValue('ok');
    const wrapped = retryMethod(fn, { attempts: 2, delay: 10, backoff: 'exponential' });
    const promise = wrapped();
    await vi.advanceTimersByTimeAsync(10);
    await expect(promise).resolves.toBe('ok');
    vi.useRealTimers();
  });

  it('retryMethod times out slow attempts', async () => {
    const fn = vi.fn(() => new Promise(() => {}));
    const wrapped = retryMethod(fn, { attempts: 1, timeout: 50 });
    await expect(wrapped()).rejects.toThrow('timed out');
  });
});

describe('@Retry (legacy adapter)', () => {
  it('retryMethodLegacy wraps descriptor', async () => {
    const spy = vi.fn().mockRejectedValueOnce(new Error('x')).mockResolvedValue(1);
    class Svc {
      run() {
        return spy();
      }
    }
    const desc = Object.getOwnPropertyDescriptor(Svc.prototype, 'run')!;
    const next = retryMethodLegacy(legacyBackend, Svc.prototype, 'run', desc, {
      attempts: 2,
      delay: 1,
    })!;
    Svc.prototype.run = next.value;
    await expect(new Svc().run()).resolves.toBe(1);
  });

  it('retryMethodLegacy returns early for non-function descriptors', () => {
    const desc = { value: 1, writable: true, enumerable: true, configurable: true };
    expect(retryMethodLegacy(legacyBackend, {}, 'x', desc, {})).toBeUndefined();
  });
});

describe('@Retry (stage3 adapter)', () => {
  it('retryMethodStage3 wraps methods', async () => {
    const fn = vi.fn().mockResolvedValue(9);
    const wrapped = retryMethodStage3(legacyBackend, fn, makeMethodContext('run'), { attempts: 1 });
    await expect(wrapped()).resolves.toBe(9);
  });
});
