import 'reflect-metadata';
import { describe, expect, it } from 'vitest';
import { Strategy, StrategyRegistry, getStrategyRegistry } from '../../legacy/index.js';
import { Strategy as StrategyS3 } from '../../stage3/index.js';

function makeClassContext(name: string): ClassDecoratorContext & { metadata: object } {
  const metadata: Record<PropertyKey, unknown> = {};
  return {
    kind: 'class',
    name,
    metadata,
    addInitializer: () => {},
  } as unknown as ClassDecoratorContext & { metadata: object };
}

describe('@Strategy (legacy)', () => {
  it('registers and resolves strategies by family and name', () => {
    @Strategy('compression', 'gzip')
    class Gzip {
      tag = 'gzip';
    }

    @Strategy('compression', 'brotli')
    class Brotli {
      tag = 'brotli';
    }

    expect(Gzip).toBeDefined();
    expect(Brotli).toBeDefined();
    const gzip = StrategyRegistry.get<{ tag: string }>('compression', 'gzip');
    expect(gzip.tag).toBe('gzip');
    expect(StrategyRegistry.list('compression').sort()).toEqual(['brotli', 'gzip']);
    expect(getStrategyRegistry().get('compression')?.get('gzip')).toBe(Gzip);
  });

  it('throws when strategy is missing', () => {
    expect(() => StrategyRegistry.get('missing', 'nope')).toThrow(/No strategy registered/);
  });
});

describe('@Strategy (stage3)', () => {
  it('@Strategy registers implementations', () => {
    class Basic {
      kind = 'basic';
    }
    StrategyS3('auth', 'basic')(Basic, makeClassContext('Basic'));
    expect(new Basic().kind).toBe('basic');
  });
});
