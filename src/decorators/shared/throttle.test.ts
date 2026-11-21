import 'reflect-metadata';
import { describe, expect, it, vi } from 'vitest';
import { throttleMethod, throttleMethodLegacy, throttleMethodStage3 } from './throttle.js';
import { Throttle } from '../../legacy/index.js';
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

describe('@Throttle (runtime)', () => {
  it('throttleMethod limits calls', () => {
    vi.useFakeTimers();
    const fn = vi.fn();
    const throttled = throttleMethod(fn, 100);
    throttled(1);
    throttled(2);
    expect(fn).toHaveBeenCalledOnce();
    expect(fn).toHaveBeenCalledWith(1);
    vi.useRealTimers();
  });

  it('throttleMethod supports cancel and flush', () => {
    vi.useFakeTimers();
    const fn = vi.fn();
    const throttled = throttleMethod(fn, 100);
    throttled(1);
    throttled(2);
    throttled.flush();
    expect(fn).toHaveBeenCalledTimes(2);
    throttled.cancel();
    vi.useRealTimers();
  });

  it('throttleMethod allows calls after the interval elapses', () => {
    vi.useFakeTimers();
    const fn = vi.fn();
    const throttled = throttleMethod(fn, 100);
    throttled(1);
    vi.advanceTimersByTime(100);
    throttled(2);
    expect(fn).toHaveBeenCalledTimes(2);
    vi.useRealTimers();
  });

  it('Throttle decorator integrates with legacy', () => {
    vi.useFakeTimers();
    const spy = vi.fn();
    class Scroll {
      @Throttle(100)
      onScroll(n: number) {
        spy(n);
      }
    }
    const s = new Scroll();
    s.onScroll(1);
    s.onScroll(2);
    expect(spy).toHaveBeenCalledOnce();
    vi.useRealTimers();
  });

  it('throttleMethod cancel is safe without a pending timer', () => {
    const fn = vi.fn();
    const throttled = throttleMethod(fn, 100);
    throttled.cancel();
    expect(fn).not.toHaveBeenCalled();
  });
});

describe('@Throttle (legacy adapter)', () => {
  it('throttleMethodLegacy rate limits', () => {
    vi.useFakeTimers();
    const spy = vi.fn();
    class Svc {
      tick(n: number) {
        spy(n);
      }
    }
    const desc = Object.getOwnPropertyDescriptor(Svc.prototype, 'tick')!;
    const next = throttleMethodLegacy(legacyBackend, Svc.prototype, 'tick', desc, 100)!;
    const fn = next.value as (n: number) => void;
    fn(1);
    fn(2);
    expect(spy).toHaveBeenCalledOnce();
    vi.useRealTimers();
  });

  it('throttleMethodLegacy returns early for non-function descriptors', () => {
    const desc = { value: 1, writable: true, enumerable: true, configurable: true };
    expect(throttleMethodLegacy(legacyBackend, {}, 'x', desc, 10)).toBeUndefined();
  });
});

describe('@Throttle (stage3 adapter)', () => {
  it('throttleMethodStage3 lets the first call through', () => {
    vi.useFakeTimers();
    const fn = vi.fn();
    const throttled = throttleMethodStage3(stage3Backend, fn, makeMethodContext('tick'), 50);
    throttled(1);
    vi.useRealTimers();
    expect(fn).toHaveBeenCalled();
  });
});
