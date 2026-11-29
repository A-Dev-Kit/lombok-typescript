import 'reflect-metadata';
import { describe, expect, it } from 'vitest';
import { Iterable, IterateOver } from '../../legacy/index.js';
import { Iterable as IterableS3, IterateOver as IterateOverS3 } from '../../stage3/index.js';

function makeClassContext(name: string): ClassDecoratorContext & { metadata: object } {
  const metadata: Record<PropertyKey, unknown> = {};
  return {
    kind: 'class',
    name,
    metadata,
    addInitializer: () => {},
  } as unknown as ClassDecoratorContext & { metadata: object };
}

function makeFieldContext(name: string): ClassFieldDecoratorContext & { metadata: object } {
  const metadata: Record<PropertyKey, unknown> = {};
  return {
    kind: 'field',
    name,
    metadata,
    static: false,
    private: false,
    access: { get: () => undefined, set: () => {}, has: () => false },
    addInitializer: () => {},
  } as unknown as ClassFieldDecoratorContext & { metadata: object };
}

describe('@Iterable (legacy)', () => {
  it('implements Symbol.iterator over @IterateOver field', () => {
    @Iterable
    class Playlist {
      @IterateOver
      songs: string[] = ['a', 'b'];
    }

    expect([...(new Playlist() as unknown as Iterable<unknown>)]).toEqual(['a', 'b']);
  });

  it('throws when @IterateOver is missing', () => {
    expect(() => {
      @Iterable
      class _Bad {
        items: string[] = [];
      }
      void _Bad;
    }).toThrow(/exactly one @IterateOver/);
  });

  it('throws when multiple @IterateOver fields are present', () => {
    expect(() => {
      @Iterable
      class _Bad {
        @IterateOver
        a: string[] = [];
        @IterateOver
        b: string[] = [];
      }
      void _Bad;
    }).toThrow(/only one @IterateOver/);
  });
});

describe('@Iterable (stage3)', () => {
  it('@Iterable @IterateOver on stage3', () => {
    class List {
      items = [1, 2, 3];
    }
    const ctx = makeClassContext('List');
    IterateOverS3(undefined, { ...makeFieldContext('items'), metadata: ctx.metadata });
    IterableS3(List, ctx);
    expect([...(new List() as unknown as Iterable<unknown>)]).toEqual([1, 2, 3]);
  });
});
