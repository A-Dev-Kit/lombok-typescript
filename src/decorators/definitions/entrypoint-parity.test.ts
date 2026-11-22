import 'reflect-metadata';
import { describe, expect, expectTypeOf, it } from 'vitest';
import * as legacy from '../../legacy/index.js';
import * as stage3 from '../../stage3/index.js';

const LEGACY_ONLY = ['LegacyBackend', 'legacyBackend', 'defineParameterDecorator', 'NonNullParam'];
const STAGE3_ONLY = [
  'Stage3Backend',
  'stage3Backend',
  'defineGetterDecorator',
  'defineSetterDecorator',
  'getClassMetadata',
];

/** Same name in both entries, different signature by design. */
const BACKEND_SPECIFIC = ['defineClassDecorator', 'defineFieldDecorator', 'defineMethodDecorator'];

/** Re-exported from shared modules; both entries must hand out the same object. */
const SHARED_VALUES = [
  'createFromFactory',
  'getFactoryRegistry',
  'registerFactory',
  'StrategyRegistry',
  'getStrategyFromRegistry',
  'getStrategyRegistry',
  'listStrategies',
  'registerStrategy',
  'CommandHistory',
  'getVisitableRegistry',
  'getGoFMarkerMetadata',
  'PoolExhaustedError',
  'SynchronizedTimeoutError',
] as const;

/** Applied without a call: `@Singleton`. */
const DIRECT_DECORATORS = [
  'NonNull',
  'Singleton',
  'Prototype',
  'Data',
  'Value',
  'Builder',
  'ToString',
  'Equals',
  'Getter',
  'Setter',
  'UtilityClass',
  'EqualsExclude',
  'BuilderDefault',
  'Command',
  'Observable',
  'Observer',
  'Memento',
  'ChainOfResponsibility',
  'Iterable',
  'IterateOver',
  'Composite',
  'Visitable',
  'DeepFreeze',
  'Serializable',
  'Bridge',
  'Mediator',
  'Interpreter',
] as const;

/** Called with options first: `@Retry({ attempts: 3 })`. */
const DECORATOR_FACTORIES = [
  'Memoize',
  'Factory',
  'With',
  'Log',
  'Accessors',
  'FieldDefaults',
  'Delegate',
  'Cleanup',
  'ExtensionMethod',
  'AllArgsConstructor',
  'NoArgsConstructor',
  'RequiredArgsConstructor',
  'Singular',
  'Strategy',
  'State',
  'Transition',
  'Handler',
  'Flyweight',
  'Pool',
  'Multiton',
  'Proxy',
  'Wraps',
  'TemplateMethod',
  'Hook',
  'AbstractFactory',
  'Visitor',
  'Retry',
  'Synchronized',
  'Debounce',
  'Throttle',
  'Trace',
  'Validate',
  'SerializableAlias',
  'SerializableTransform',
  'Adapter',
  'Facade',
  'NullObject',
] as const;

type Legacy = typeof legacy;
type Stage3 = typeof stage3;
type ParamsOf<M, K extends keyof M> = M[K] extends (...args: infer P) => unknown ? P : never;
type Exactly<A, B> =
  (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
type SameParams<K extends keyof Legacy & keyof Stage3> = Exactly<
  ParamsOf<Legacy, K>,
  ParamsOf<Stage3, K>
>;
type MismatchedFactories = {
  [K in (typeof DECORATOR_FACTORIES)[number]]: SameParams<K> extends true ? never : K;
}[(typeof DECORATOR_FACTORIES)[number]];

const without = (names: string[], excluded: readonly string[]) =>
  names.filter((name) => !excluded.includes(name)).sort();

describe('legacy and Stage 3 entry points', () => {
  it('export the same names apart from backend-only helpers', () => {
    expect(without(Object.keys(legacy), LEGACY_ONLY)).toEqual(
      without(Object.keys(stage3), STAGE3_ONLY),
    );
  });

  it('classify every shared export', () => {
    const classified = [
      ...BACKEND_SPECIFIC,
      ...SHARED_VALUES,
      ...DIRECT_DECORATORS,
      ...DECORATOR_FACTORIES,
    ].sort();
    expect(classified).toEqual(without(Object.keys(legacy), LEGACY_ONLY));
    expect(new Set(classified).size).toBe(classified.length);
  });

  it('share registries and errors by identity', () => {
    for (const name of SHARED_VALUES) {
      expect(stage3[name], name).toBe(legacy[name]);
    }
  });

  it('attach the same sub-decorators to direct decorators', () => {
    for (const name of DIRECT_DECORATORS) {
      expect(typeof stage3[name], name).toBe('function');
      expect(Object.keys(stage3[name]).sort(), name).toEqual(Object.keys(legacy[name]).sort());
    }
  });

  it('accept the same options in every decorator factory', () => {
    expectTypeOf<MismatchedFactories>().toBeNever();
  });
});
