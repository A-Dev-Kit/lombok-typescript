import 'reflect-metadata';
import { describe, expect, it, vi } from 'vitest';
import { Proxy } from '../../legacy/index.js';
import { Proxy as ProxyS3 } from '../../stage3/index.js';

function makeClassContext(name: string): ClassDecoratorContext & { metadata: object } {
  const metadata: Record<PropertyKey, unknown> = {};
  return {
    kind: 'class',
    name,
    metadata,
    addInitializer: () => {},
  } as unknown as ClassDecoratorContext & { metadata: object };
}

describe('@Proxy (legacy)', () => {
  it('calls before and after hooks and preserves return value', () => {
    const order: string[] = [];
    @Proxy({
      before: (method) => order.push(`before:${method}`),
      after: (method, result) => order.push(`after:${method}:${result}`),
    })
    class Service {
      compute(x: number) {
        return x * 2;
      }
    }

    const svc = new Service();
    expect(svc.compute(3)).toBe(6);
    expect(order).toEqual(['before:compute', 'after:compute:6']);
  });

  it('does not wrap non-method properties', () => {
    @Proxy({ before: () => {} })
    class Box {
      value = 1;
    }
    const box = new Box();
    expect(box.value).toBe(1);
    box.value = 2;
    expect(box.value).toBe(2);
  });
});

describe('@Proxy (stage3)', () => {
  it('@Proxy hooks on stage3', () => {
    class Svc {
      run() {
        return 1;
      }
    }
    const spy = vi.fn();
    const Wrapped = ProxyS3({ before: spy })(Svc, makeClassContext('Svc')) as typeof Svc;
    expect(new Wrapped().run()).toBe(1);
    expect(spy).toHaveBeenCalledWith('run', []);
  });
});
