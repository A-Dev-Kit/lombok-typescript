import 'reflect-metadata';
import { describe, expect, it, vi } from 'vitest';
import { debounceMethod, debounceMethodLegacy, debounceMethodStage3 } from './debounce.js';
import { legacyBackend } from '../../legacy/backend.js';
import { stage3Backend } from '../../stage3/backend.js';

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

describe('@Debounce (runtime)', () => {
  it('debounceMethod delays trailing invocation', async () => {
    vi.useFakeTimers();
    const fn = vi.fn();
    const debounced = debounceMethod(fn, 100);
    debounced('a');
    debounced('b');
    expect(fn).not.toHaveBeenCalled();
    vi.advanceTimersByTime(100);
    expect(fn).toHaveBeenCalledOnce();
    expect(fn).toHaveBeenCalledWith('b');
    vi.useRealTimers();
  });

  it('debounceMethod flush is a no-op without pending args', () => {
    const fn = vi.fn();
    const debounced = debounceMethod(fn, 100, { trailing: false });
    debounced.flush();
    expect(fn).not.toHaveBeenCalled();
  });

  it('debounceMethod trailing callback skips when leading already ran', () => {
    vi.useFakeTimers();
    const fn = vi.fn();
    const debounced = debounceMethod(fn, 100, { leading: true, trailing: true });
    debounced('only');
    expect(fn).toHaveBeenCalledOnce();
    vi.advanceTimersByTime(100);
    expect(fn).toHaveBeenCalledOnce();
    vi.useRealTimers();
  });

  it('debounceMethod supports leading and cancel/flush', () => {
    vi.useFakeTimers();
    const fn = vi.fn();
    const debounced = debounceMethod(fn, 100, { leading: true, trailing: false });
    debounced('a');
    debounced('b');
    expect(fn).toHaveBeenCalledWith('a');
    debounced.cancel();
    debounced('c');
    debounced.flush();
    expect(fn).toHaveBeenCalledWith('c');
    vi.useRealTimers();
  });
});

describe('@Debounce (legacy adapter)', () => {
  it('debounceMethodLegacy attaches cancel and flush', () => {
    vi.useFakeTimers();
    const spy = vi.fn();
    class Svc {
      go(v: string) {
        spy(v);
      }
    }
    const desc = Object.getOwnPropertyDescriptor(Svc.prototype, 'go')!;
    const next = debounceMethodLegacy(legacyBackend, Svc.prototype, 'go', desc, 50, {
      leading: true,
    })!;
    const fn = next.value as { (v: string): void; cancel(): void; flush(): void };
    fn('a');
    fn.cancel();
    fn('b');
    fn.flush();
    expect(spy).toHaveBeenCalledWith('b');
    vi.useRealTimers();
  });

  it('debounceMethodLegacy returns early for non-function descriptors', () => {
    const desc = { value: 1, writable: true, enumerable: true, configurable: true };
    expect(debounceMethodLegacy(legacyBackend, {}, 'x', desc, 10)).toBeUndefined();
  });
});

describe('@Debounce (stage3 adapter)', () => {
  it('debounceMethodStage3 returns a debounced wrapper', () => {
    vi.useFakeTimers();
    const fn = vi.fn();
    const debounced = debounceMethodStage3(stage3Backend, fn, makeMethodContext('go'), 20);
    debounced(1);
    expect(fn).not.toHaveBeenCalled();
    vi.advanceTimersByTime(20);
    vi.useRealTimers();
    expect(fn).toHaveBeenCalledWith(1);
  });
});
