import 'reflect-metadata';
import { describe, expect, it } from 'vitest';
import { ChainOfResponsibility, Handler } from '../../legacy/index.js';
import { ChainOfResponsibility as ChainS3, Handler as HandlerS3 } from '../../stage3/index.js';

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

describe('@ChainOfResponsibility (legacy)', () => {
  it('dispatches handlers in order until handled', () => {
    const log: string[] = [];

    @ChainOfResponsibility
    class Pipeline {
      @Handler({ order: 2 })
      second() {
        log.push('second');
        return true;
      }

      @Handler({ order: 1 })
      first() {
        log.push('first');
        return false;
      }
    }

    type PipelineWithHandle = Pipeline & { handle(context: unknown): boolean };
    const pipeline = new Pipeline() as PipelineWithHandle;
    expect(pipeline.handle(null)).toBe(true);
    expect(log).toEqual(['first', 'second']);
  });

  it('returns false when no handler handles the request', () => {
    @ChainOfResponsibility
    class Empty {
      @Handler({ order: 1 })
      pass() {
        return false;
      }
    }

    type EmptyWithHandle = Empty & { handle(context: unknown): boolean };
    expect(new Empty() as EmptyWithHandle).toBeDefined();
    expect((new Empty() as EmptyWithHandle).handle({})).toBe(false);
  });
});

describe('@ChainOfResponsibility (stage3)', () => {
  it('@ChainOfResponsibility @Handler on stage3', () => {
    class Chain {
      run() {
        return true;
      }
    }
    const ctx = makeClassContext('Chain');
    HandlerS3({ order: 1 })(Chain.prototype.run, {
      ...makeMethodContext('run'),
      metadata: ctx.metadata,
    } as ClassMethodDecoratorContext);
    type ChainWithHandle = InstanceType<typeof Chain> & { handle(context: unknown): boolean };
    const Wrapped = ChainS3(Chain, ctx) as new () => ChainWithHandle;
    expect(new Wrapped().handle({})).toBe(true);
  });
});
