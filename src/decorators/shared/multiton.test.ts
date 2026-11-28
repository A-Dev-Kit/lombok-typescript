import 'reflect-metadata';
import { describe, expect, it } from 'vitest';
import { MetadataKeys } from '../../core/metadata-keys.js';
import { legacyBackend } from '../../legacy/backend.js';
import { Multiton, type MultitonClass, Pool, Prototype, Singleton } from '../../legacy/index.js';
import {
  Multiton as MultitonS3,
  Pool as PoolS3,
  Prototype as PrototypeS3,
  Singleton as SingletonS3,
} from '../../stage3/index.js';

function makeClassContext(name: string): ClassDecoratorContext & { metadata: object } {
  const metadata: Record<PropertyKey, unknown> = {};
  return {
    kind: 'class',
    name,
    metadata,
    addInitializer: () => {},
  } as unknown as ClassDecoratorContext & { metadata: object };
}

describe('@Multiton (legacy)', () => {
  it('getInstance returns one cached instance per key', () => {
    @Multiton()
    class Region {
      constructor(public readonly code = 'none') {}
    }
    const R = Region as MultitonClass<typeof Region>;
    const eu = R.getInstance('eu', 'EU');
    expect(R.getInstance('eu', 'ignored')).toBe(eu);
    expect(eu.code).toBe('EU');
    expect(R.getInstance('us', 'US')).not.toBe(eu);
    expect(eu).toBeInstanceOf(Region);
  });

  it('instances() returns a snapshot of the cache', () => {
    @Multiton()
    class Tenant {}
    const T = Tenant as MultitonClass<typeof Tenant>;
    const a = T.getInstance('a');
    const b = T.getInstance('b');
    const snapshot = T.instances();
    expect([...snapshot.keys()]).toEqual(['a', 'b']);
    expect(snapshot.get('a')).toBe(a);
    expect(snapshot.get('b')).toBe(b);
    (snapshot as Map<string, Tenant>).delete('a');
    expect(T.instances().has('a')).toBe(true);
  });

  it('clearInstances(key) drops one entry; clearInstances() drops all', () => {
    @Multiton()
    class Shard {}
    const S = Shard as MultitonClass<typeof Shard>;
    const first = S.getInstance('1');
    S.getInstance('2');
    S.clearInstances('1');
    expect(S.instances().has('1')).toBe(false);
    expect(S.getInstance('1')).not.toBe(first);
    S.clearInstances();
    expect(S.instances().size).toBe(0);
  });

  it('keeps a separate cache per decorated class', () => {
    @Multiton()
    class A {}
    @Multiton()
    class B {}
    const MA = A as MultitonClass<typeof A>;
    const MB = B as MultitonClass<typeof B>;
    MA.getInstance('x');
    expect(MB.instances().size).toBe(0);
  });

  it('leaves `new` uncached when no key function is given', () => {
    @Multiton()
    class Plain {}
    expect(new Plain()).not.toBe(new Plain());
    expect((Plain as MultitonClass<typeof Plain>).instances().size).toBe(0);
  });

  it('routes `new` through the cache when a key function is given', () => {
    @Multiton({ key: (id) => String(id) })
    class Account {
      constructor(public readonly id: number) {}
    }
    const M = Account as MultitonClass<typeof Account>;
    const a = new Account(7);
    expect(new Account(7)).toBe(a);
    expect(M.getInstance('7', 99)).toBe(a);
    expect(M.getInstance('8', 8)).not.toBe(a);
  });

  it('getInstance does not re-run the key function', () => {
    let calls = 0;
    @Multiton({
      key: (id) => {
        calls += 1;
        return String(id);
      },
    })
    class Node {
      constructor(public readonly id: number) {}
    }
    const M = Node as MultitonClass<typeof Node>;
    const n = M.getInstance('custom', 1);
    expect(calls).toBe(0);
    expect(n.id).toBe(1);
  });

  it('records options in metadata', () => {
    const options = { key: (...args: unknown[]) => String(args[0]) };
    class Raw {}
    Multiton(options)(Raw);
    expect(legacyBackend.metadata.get(MetadataKeys.MULTITON, Raw)).toBe(options);
  });

  it('rejects a non-function key option at decoration time', () => {
    expect(() => Multiton({ key: 'id' } as never)(class {})).toThrow(/`key` must be a function/);
  });

  it('rejects non-string keys', () => {
    @Multiton()
    class Strict {}
    const M = Strict as MultitonClass<typeof Strict>;
    expect(() => M.getInstance(1 as never)).toThrow(/must be a string, got number/);

    @Multiton({ key: () => 42 as never })
    class BadKey {}
    expect(() => new BadKey()).toThrow(/must be a string, got number/);
  });

  it('statics are non-writable and non-enumerable', () => {
    @Multiton()
    class Locked {}
    const descriptor = Object.getOwnPropertyDescriptor(Locked, 'getInstance');
    expect(descriptor?.writable).toBe(false);
    expect(descriptor?.enumerable).toBe(false);
  });
});

describe('@Multiton exclusivity (legacy)', () => {
  it.each([
    ['Singleton', Singleton],
    ['Prototype', Prototype],
    ['Pool', Pool({ size: 1 })],
  ] as const)('rejects @Multiton stacked above @%s', (name, other) => {
    class Target {}
    const inner = (other as ClassDecorator)(Target) as typeof Target;
    expect(() => Multiton()(inner)).toThrow(
      new RegExp(`Class "Target": @Multiton and @${name} cannot be used together`),
    );
  });

  it.each([
    ['Singleton', Singleton],
    ['Prototype', Prototype],
    ['Pool', Pool({ size: 1 })],
  ] as const)('rejects @%s stacked above @Multiton', (name, other) => {
    class Target {}
    const inner = Multiton()(Target) as typeof Target;
    expect(() => (other as ClassDecorator)(inner)).toThrow(
      new RegExp(`Class "Target": @${name} and @Multiton cannot be used together`),
    );
  });

  it('still allows @Singleton, @Prototype and @Pool on their own', () => {
    expect(() => Singleton(class {})).not.toThrow();
    expect(() => Prototype(class {})).not.toThrow();
    expect(() => Pool({ size: 1 })(class {})).not.toThrow();
  });
});

describe('@Multiton (stage3)', () => {
  it('exposes getInstance / instances / clearInstances', () => {
    class Worker {}
    const Wrapped = MultitonS3()(Worker, makeClassContext('Worker')) as typeof Worker;
    const M = Wrapped as MultitonClass<typeof Worker>;
    const w = M.getInstance('w1');
    expect(w).toBeInstanceOf(Wrapped);
    expect(M.getInstance('w1')).toBe(w);
    M.clearInstances('w1');
    expect(M.instances().size).toBe(0);
  });

  it('rejects stacking with lifecycle decorators sharing context.metadata', () => {
    const cases = [
      ['Singleton', SingletonS3],
      ['Prototype', PrototypeS3],
      ['Pool', PoolS3({ size: 1 })],
    ] as const;
    for (const [name, other] of cases) {
      const below = makeClassContext('Svc');
      const Inner = (other as (v: unknown, c: unknown) => unknown)(class {}, below);
      expect(() => MultitonS3()(Inner as new () => object, below)).toThrow(
        new RegExp(`Class "Svc": @Multiton and @${name} cannot be used together`),
      );

      const above = makeClassContext('Svc');
      const Keyed = MultitonS3()(class {}, above);
      expect(() => (other as (v: unknown, c: unknown) => unknown)(Keyed, above)).toThrow(
        new RegExp(`@${name} and @Multiton cannot be used together`),
      );
    }
  });
});
