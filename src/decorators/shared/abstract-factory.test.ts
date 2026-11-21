import 'reflect-metadata';
import { describe, expect, it } from 'vitest';
import { AbstractFactory } from '../../legacy/index.js';
import { AbstractFactory as AbstractFactoryS3 } from '../../stage3/index.js';

function makeClassContext(name: string): ClassDecoratorContext & { metadata: object } {
  const metadata: Record<PropertyKey, unknown> = {};
  return {
    kind: 'class',
    name,
    metadata,
    addInitializer: () => {},
  } as unknown as ClassDecoratorContext & { metadata: object };
}

describe('@AbstractFactory (legacy validation)', () => {
  it('@AbstractFactory rejects empty product list', () => {
    expect(() => {
      @AbstractFactory([])
      class _Bad {}
      void _Bad;
    }).toThrow(/product list/);
  });

  it('@AbstractFactory accepts options object form', () => {
    // @ts-expect-error runtime accepts AbstractFactoryOptions object
    @AbstractFactory({ products: ['Button', 'Dialog'] })
    class Factory {}
    expect(Factory).toBeDefined();
  });
});

describe('@AbstractFactory (stage3)', () => {
  it('@AbstractFactory on stage3', () => {
    class Factory {}
    AbstractFactoryS3(['Button', 'Dialog'])(Factory, makeClassContext('Factory'));
    expect(Factory).toBeDefined();
  });
});
