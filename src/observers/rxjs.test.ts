import 'reflect-metadata';
import { describe, expect, it } from 'vitest';
import { toObservable } from './rxjs.js';
import type { ObservableInstance } from '../decorators/shared/observable.js';
import { Observable } from '../legacy/index.js';

describe('toObservable (adapter)', () => {
  it('rxjs toObservable emits property changes', async () => {
    @Observable
    class Counter {
      count = 0;
    }

    const c = new Counter() as Counter & ObservableInstance;
    const values: number[] = [];
    const sub = toObservable<number>(c, 'count').subscribe((v) => values.push(v));
    c.count = 1;
    c.count = 2;
    sub.unsubscribe();
    expect(values).toEqual([1, 2]);
  });
});
