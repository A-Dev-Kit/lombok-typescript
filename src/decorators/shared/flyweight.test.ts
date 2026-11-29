import 'reflect-metadata';
import { describe, expect, it } from 'vitest';
import { Flyweight } from '../../legacy/index.js';
import { Flyweight as FlyweightS3 } from '../../stage3/index.js';

function makeClassContext(name: string): ClassDecoratorContext & { metadata: object } {
  const metadata: Record<PropertyKey, unknown> = {};
  return {
    kind: 'class',
    name,
    metadata,
    addInitializer: () => {},
  } as unknown as ClassDecoratorContext & { metadata: object };
}

describe('@Flyweight (legacy)', () => {
  it('returns the same instance for the same key', () => {
    @Flyweight({ key: (...args: unknown[]) => String(args[0]) })
    class TreeType {
      constructor(public color: string) {}
    }

    const a = new TreeType('green');
    const b = new TreeType('green');
    const c = new TreeType('brown');
    expect(a).toBe(b);
    expect(a).not.toBe(c);
    expect(a.color).toBe('green');
  });

  it('throws when key function is missing', () => {
    expect(() => {
      // @ts-expect-error invalid options
      @Flyweight({})
      class _Bad {}
      void _Bad;
    }).toThrow(/key/);
  });
});

describe('@Flyweight (stage3)', () => {
  it('@Flyweight pools instances on stage3', () => {
    class TreeType {
      constructor(public color: string) {}
    }
    const Wrapped = FlyweightS3({ key: (...args: unknown[]) => String(args[0]) })(
      TreeType,
      makeClassContext('TreeType'),
    ) as typeof TreeType;
    expect(new Wrapped('a')).toBe(new Wrapped('a'));
  });
});
