import 'reflect-metadata';
import { describe, expect, it, vi } from 'vitest';
import {
  formatTraceArgs,
  traceClassMethods,
  traceMethod,
  traceClassLegacy,
  traceClassStage3,
  traceMethodLegacy,
  traceMethodStage3,
} from './trace.js';
import { Retry, Trace } from '../../legacy/index.js';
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

describe('@Trace (runtime)', () => {
  it('traceMethod logs entry and exit', () => {
    const logs: string[] = [];
    const logger = { log: (msg: string) => logs.push(msg) };
    const fn = (x: number) => x + 1;
    const traced = traceMethod(
      fn as (...args: unknown[]) => unknown,
      { logger, name: 'Svc' },
      'Svc.add',
    );
    expect(traced(1)).toBe(2);
    expect(logs.some((l) => l.startsWith('> Svc.add'))).toBe(true);
    expect(logs.some((l) => l.startsWith('< Svc.add'))).toBe(true);
  });

  it('traceMethod logs sync errors', () => {
    const logs: string[] = [];
    const logger = { log: (msg: string) => logs.push(msg) };
    const fn = () => {
      throw new Error('boom');
    };
    const traced = traceMethod(
      fn,
      { logger, args: false, result: false, timing: false },
      'Svc.run',
    );
    expect(() => traced()).toThrow('boom');
    expect(logs.some((l) => l.startsWith('! Svc.run'))).toBe(true);
  });

  it('traceMethod logs async rejections', async () => {
    const logs: string[] = [];
    const logger = { log: (msg: string) => logs.push(msg) };
    const fn = async () => {
      throw new Error('async-fail');
    };
    const traced = traceMethod(fn, { logger, args: false, result: false }, 'Svc.load');
    await expect(traced()).rejects.toThrow('async-fail');
    expect(logs.some((l) => l.startsWith('! Svc.load'))).toBe(true);
  });

  it('formatTraceArgs redacts by argument name', () => {
    expect(formatTraceArgs(['a', 'b'], ['email', 'token'], ['token'])).toEqual(['a', '[REDACTED]']);
  });

  it('traceMethod uses the default console logger', () => {
    const spy = vi.spyOn(console, 'info').mockImplementation(() => {});
    traceMethod(() => 1, {}, 'Test.fn')();
    expect(spy).toHaveBeenCalled();
    spy.mockRestore();
  });

  it('traceMethod logs exit with timing only', () => {
    const logs: string[] = [];
    const logger = { log: (msg: string) => logs.push(msg) };
    traceMethod(() => 1, { logger, args: false, result: false, timing: true }, 'T.fn')();
    expect(logs.some((l) => l.startsWith('< T.fn ['))).toBe(true);
  });

  it('traceMethod logs exit with result only', () => {
    const logs: string[] = [];
    const logger = {
      log: (msg: string, ...rest: unknown[]) => logs.push(`${msg} ${rest.join(' ')}`),
    };
    traceMethod(() => 42, { logger, args: false, result: true, timing: false }, 'T.fn')();
    expect(logs.some((l) => l.includes('->'))).toBe(true);
  });

  it('traceMethod logs exit without result or timing details', () => {
    const logs: string[] = [];
    const logger = { log: (msg: string) => logs.push(msg) };
    traceMethod(() => 1, { logger, args: false, result: false, timing: false }, 'T.fn')();
    expect(logs).toContain('< T.fn');
  });

  it('traceClassMethods skips non-function prototype properties', () => {
    class Svc {
      ping() {
        return 1;
      }
    }
    Object.defineProperty(Svc.prototype, 'label', { value: 'svc', enumerable: true });
    traceClassMethods(Svc, { args: false, result: false, timing: false });
    expect((Svc.prototype as unknown as { label: string }).label).toBe('svc');
    expect(new Svc().ping()).toBe(1);
  });

  it('formatTraceArgs returns args unchanged without redact list', () => {
    expect(formatTraceArgs([1, 2], ['a', 'b'], undefined)).toEqual([1, 2]);
  });

  it('stacks Trace and Retry decorators', async () => {
    const logs: string[] = [];
    let calls = 0;
    class Svc {
      @Trace({ logger: { log: (m) => logs.push(m) }, args: false, result: false, timing: false })
      @Retry({ attempts: 2, delay: 1 })
      async load(id: string) {
        calls += 1;
        if (calls === 1) throw new Error('retry');
        return id;
      }
    }
    const svc = new Svc();
    await expect(svc.load('1')).resolves.toBe('1');
    expect(calls).toBe(2);
    expect(logs.length).toBeGreaterThan(0);
  });
});

describe('@Trace (legacy adapter)', () => {
  it('traceClassLegacy and traceMethodLegacy', () => {
    const logs: string[] = [];
    class Svc {
      ping() {
        return 1;
      }
    }
    traceClassLegacy(legacyBackend, Svc, { logger: { log: (m) => logs.push(m) }, args: false });
    expect(new Svc().ping()).toBe(1);
    const desc = Object.getOwnPropertyDescriptor(Svc.prototype, 'ping')!;
    traceMethodLegacy(
      legacyBackend,
      Svc.prototype,
      'pong',
      { ...desc, value: () => 2 },
      {
        logger: { log: (m) => logs.push(m) },
      },
    );
    expect(logs.length).toBeGreaterThan(0);
  });

  it('traceMethodLegacy returns early for non-function descriptors', () => {
    const desc = { value: 1, writable: true, enumerable: true, configurable: true };
    expect(traceMethodLegacy(legacyBackend, {}, 'x', desc)).toBeUndefined();
  });

  it('traceClassLegacy wraps class methods', () => {
    const logs: string[] = [];
    class Svc {
      ping() {
        return 1;
      }
    }
    traceClassLegacy(legacyBackend, Svc, { logger: { log: (m) => logs.push(m) }, args: false });
    expect(new Svc().ping()).toBe(1);
  });
});

describe('@Trace (stage3 adapter)', () => {
  it('traceMethodStage3 logs async results', async () => {
    const logs: string[] = [];
    const fn = async () => 'ok';
    const wrapped = traceMethodStage3(stage3Backend, fn, makeMethodContext('load'), {
      logger: { log: (m) => logs.push(m) },
    });
    await expect(wrapped()).resolves.toBe('ok');
    expect(logs.length).toBeGreaterThan(1);
  });

  it('traceClassStage3 wraps class methods', () => {
    const logs: string[] = [];
    class Svc {
      ping() {
        return 1;
      }
    }
    traceClassStage3(
      stage3Backend,
      Svc,
      {
        kind: 'class',
        name: 'Svc',
        metadata: {},
        addInitializer: () => {},
      } as ClassDecoratorContext,
      { logger: { log: (m) => logs.push(m) }, args: false },
    );
    expect(new Svc().ping()).toBe(1);
    expect(logs.length).toBeGreaterThan(0);
  });
});
