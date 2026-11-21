import 'reflect-metadata';
import { describe, expect, it, vi } from 'vitest';
import type { ObservableInstance } from './observable.js';
import { Observable, Observer } from '../../legacy/index.js';
import { Observable as ObservableS3, Observer as ObserverS3 } from '../../stage3/index.js';

function makeClassContext(name: string): ClassDecoratorContext & { metadata: object } {
  const metadata: Record<PropertyKey, unknown> = {};
  return {
    kind: 'class',
    name,
    metadata,
    addInitializer: () => {},
  } as unknown as ClassDecoratorContext & { metadata: object };
}

function makeGetterContext(name: string): ClassGetterDecoratorContext & { metadata: object } {
  const metadata: Record<PropertyKey, unknown> = {};
  return {
    kind: 'getter',
    name,
    metadata,
    static: false,
    private: false,
    access: { get: () => undefined, has: () => false },
    addInitializer: () => {},
  } as unknown as ClassGetterDecoratorContext & { metadata: object };
}

describe('@Observable / @Observer (legacy)', () => {
  it('notifies subscribers on property changes', () => {
    @Observable
    class Counter {
      count = 0;
    }

    const c = new Counter() as Counter & ObservableInstance;
    const listener = vi.fn();
    const unsub = c.subscribe('count', listener);
    c.count = 1;
    expect(listener).toHaveBeenCalledWith(1, 0);
    unsub();
    c.count = 2;
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('supports wildcard subscriptions', () => {
    @Observable
    class Box {
      value = 1;
    }

    const box = new Box() as Box & ObservableInstance;
    const listener = vi.fn();
    box.subscribe('*', listener);
    box.value = 2;
    expect(listener).toHaveBeenCalledWith('value', 2, 1);
  });

  it('recomputes @Observable.Derived getters', () => {
    @Observable
    class Cart {
      items: number[] = [];

      @Observable.Derived
      get total() {
        return this.items.reduce((sum, n) => sum + n, 0);
      }
    }

    const cart = new Cart() as Cart & ObservableInstance;
    const listener = vi.fn();
    cart.subscribe('total', listener);
    cart.items = [1, 2];
    expect(listener).toHaveBeenCalled();
  });

  it('ignores symbol property assignments', () => {
    @Observable
    class Box {
      value = 1;
    }

    const sym = Symbol('meta');
    const box = new Box() as Box & ObservableInstance & Record<symbol, unknown>;
    const listener = vi.fn();
    box.subscribe('value', listener);
    box[sym] = 'hidden';
    expect(listener).not.toHaveBeenCalled();
  });

  it('rejects @Observable.Derived without a getter', () => {
    const derived = Observable.Derived as (
      target: object,
      propertyKey: string | symbol,
      descriptor?: PropertyDescriptor,
    ) => void;
    expect(() => {
      derived({}, 'total', { value: 1 } as PropertyDescriptor);
    }).toThrow(/requires a getter/);
  });

  it('alias behaves like @Observable', () => {
    @Observer
    class Watch {
      n = 0;
    }

    const watch = new Watch() as Watch & ObservableInstance;
    const listener = vi.fn();
    watch.subscribe('n', listener);
    watch.n = 1;
    expect(listener).toHaveBeenCalledWith(1, 0);
  });
});

describe('@Observable / @Observer (stage3)', () => {
  it('@Observable notifies on stage3', () => {
    class Box {
      value = 0;
    }
    const WrappedBox = ObservableS3()(Box, makeClassContext('Box')) as new () => Box &
      ObservableInstance;
    const box = new WrappedBox();
    const spy = vi.fn();
    box.subscribe('value', spy);
    box.value = 1;
    expect(spy).toHaveBeenCalledWith(1, 0);
  });

  it('@Observable.Derived on stage3', () => {
    let computeCount = 0;
    class Cart {
      items: number[] = [];
    }
    const ctx = makeClassContext('Cart');
    const wrappedTotal = ObservableS3.Derived(
      function total(this: Cart) {
        computeCount += 1;
        return this.items.reduce((sum, n) => sum + n, 0);
      },
      { ...makeGetterContext('total'), metadata: ctx.metadata } as ClassGetterDecoratorContext,
    ) as (this: Cart) => number;
    Object.defineProperty(Cart.prototype, 'total', {
      get: wrappedTotal,
      configurable: true,
      enumerable: false,
    });
    type CartWithTotal = Cart & ObservableInstance & { total: number; items: number[] };
    const WrappedCart = ObservableS3()(Cart, ctx) as new () => CartWithTotal;
    const cart = new WrappedCart();
    const spy = vi.fn();
    cart.subscribe('total', spy);
    expect(cart.total).toBe(0);
    expect(cart.total).toBe(0);
    expect(computeCount).toBe(1);
    cart.items = [1, 2];
    expect(cart.total).toBe(3);
    expect(spy).toHaveBeenCalled();
  });

  it('@Observer alias on stage3', () => {
    class Watch {
      value = 0;
    }
    const WrappedWatch = ObserverS3(Watch, makeClassContext('Watch')) as new () => Watch &
      ObservableInstance;
    const watch = new WrappedWatch();
    const spy = vi.fn();
    watch.subscribe('value', spy);
    watch.value = 2;
    expect(spy).toHaveBeenCalledWith(2, 0);
  });
});
