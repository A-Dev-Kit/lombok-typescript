import 'reflect-metadata';
import { describe, expect, it, vi } from 'vitest';
import { Log } from '../../legacy/index.js';
import { Log as LogS3 } from '../../stage3/index.js';

function makeClassContext(name: string): ClassDecoratorContext & { metadata: object } {
  const metadata: Record<PropertyKey, unknown> = {};
  return {
    kind: 'class',
    name,
    metadata,
    addInitializer: () => {},
  } as unknown as ClassDecoratorContext & { metadata: object };
}

function makeMethodContext(name: string): ClassMethodDecoratorContext & { metadata: object } {
  const metadata: Record<PropertyKey, unknown> = {};
  return {
    kind: 'method',
    name,
    metadata,
    static: false,
    private: false,
    access: { get: () => undefined, has: () => false },
    addInitializer: () => {},
  } as unknown as ClassMethodDecoratorContext & { metadata: object };
}

describe('@Log (legacy)', () => {
  it('@Log wraps instance methods', () => {
    const spy = vi.spyOn(console, 'info').mockImplementation(() => {});
    @Log({ name: 'Svc' })
    class Svc {
      run(x: number) {
        return x + 1;
      }
    }
    expect(new Svc().run(1)).toBe(2);
    expect(spy).toHaveBeenCalled();
    spy.mockRestore();
  });
});

describe('@Log (stage3)', () => {
  it('@Log class decorator on stage3', () => {
    const spy = vi.spyOn(console, 'info').mockImplementation(() => {});
    class Svc {
      ping() {
        return 1;
      }
    }
    LogS3({ name: 'Svc' })(Svc, makeClassContext('Svc'));
    expect(new Svc().ping()).toBe(1);
    spy.mockRestore();
  });

  it('Log method decorator on stage3', () => {
    const spy = vi.spyOn(console, 'info').mockImplementation(() => {});
    const fn = (x: number) => x;
    LogS3()(fn, makeMethodContext('fn'));
    spy.mockRestore();
  });
});
