import 'reflect-metadata';
import { describe, expect, it } from 'vitest';
import { Wraps } from '../../legacy/index.js';
import { Wraps as WrapsS3 } from '../../stage3/index.js';

function makeClassContext(name: string): ClassDecoratorContext & { metadata: object } {
  const metadata: Record<PropertyKey, unknown> = {};
  return {
    kind: 'class',
    name,
    metadata,
    addInitializer: () => {},
  } as unknown as ClassDecoratorContext & { metadata: object };
}

describe('@Wraps (legacy)', () => {
  it('delegates to inner instance', () => {
    class Coffee {
      cost() {
        return 2;
      }
    }

    @Wraps(Coffee)
    class WithMilk {
      cost() {
        return (this as unknown as { inner: Coffee }).inner.cost() + 0.5;
      }
    }

    const WithMilkCtor = WithMilk as unknown as new (inner: Coffee) => WithMilk & { inner: Coffee };
    const drink = new WithMilkCtor(new Coffee());
    expect(drink.cost()).toBe(2.5);
  });

  it('throws when inner instance is missing or wrong type', () => {
    class Coffee {}
    @Wraps(Coffee)
    class WithMilk {}

    const WithMilkCtor = WithMilk as unknown as new (inner?: Coffee) => WithMilk;
    expect(() => new WithMilkCtor()).toThrow(/expects an instance/);
    expect(() => new WithMilkCtor({} as Coffee)).toThrow(/expects an instance/);
  });

  it('throws when inner class is not a constructor', () => {
    expect(() => {
      // @ts-expect-error invalid inner class
      @Wraps({})
      class _Bad {}
      void _Bad;
    }).toThrow(/constructor function/);
  });
});

describe('@Wraps (stage3)', () => {
  it('@Wraps on stage3', () => {
    class Core {
      value = 10;
    }
    class Decorated {
      read() {
        return (this as unknown as { inner: Core }).inner.value;
      }
    }
    const Wrapped = WrapsS3(Core)(Decorated, makeClassContext('Decorated')) as unknown as new (
      inner: Core,
    ) => Decorated & { inner: Core };
    expect(new Wrapped(new Core()).read()).toBe(10);
  });
});
