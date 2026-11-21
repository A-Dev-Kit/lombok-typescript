import 'reflect-metadata';
import { describe, expect, it, vi } from 'vitest';
import { makeLombokObservable } from './mobx.js';
import type { ObservableInstance } from '../decorators/shared/observable.js';
import { Observable } from '../legacy/index.js';

describe('makeLombokObservable (adapter)', () => {
  it('mobx makeLombokObservable runs reactions', () => {
    @Observable
    class Store {
      count = 0;
    }

    const store = new Store() as Store & ObservableInstance & Record<string | symbol, unknown>;
    const spy = vi.fn();
    const dispose = makeLombokObservable(store, 'count', spy);
    store.count = 1;
    expect(spy).toHaveBeenCalled();
    dispose();
  });
});
