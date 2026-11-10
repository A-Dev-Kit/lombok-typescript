/**
 * Stage 3 decorator backend, for the modern ECMAScript decorator standard
 * (TS 5.0+, with `experimentalDecorators` set to false or unset).
 *
 * No `reflect-metadata` here. Each decorator's `context.metadata` holds
 * per-class storage, accessible at runtime as `MyClass[Symbol.metadata]`.
 *
 * Stage 3 has no parameter decorators. Reach for the legacy backend if you
 * need them.
 *
 * @example
 * import { defineClassDecorator } from 'lombok-typescript/stage3';
 *
 * const Tracked = defineClassDecorator((backend, _value, context) => {
 *   backend.metadata.set('tracked', context.metadata as object, undefined, true);
 * });
 */

export { Stage3Backend, stage3Backend } from './backend.js';
export {
  defineClassDecorator,
  defineFieldDecorator,
  defineMethodDecorator,
  defineGetterDecorator,
  defineSetterDecorator,
} from './decorate.js';
export type {
  Stage3ClassLogic,
  Stage3FieldLogic,
  Stage3MethodLogic,
  Stage3GetterLogic,
  Stage3SetterLogic,
} from './decorate.js';
export {
  NonNull,
  Singleton,
  Prototype,
  Memoize,
  Factory,
  Data,
  Value,
  Builder,
  ToString,
  Equals,
  With,
  Getter,
  Setter,
  Log,
  Accessors,
  UtilityClass,
  FieldDefaults,
  Delegate,
  Cleanup,
  ExtensionMethod,
  AllArgsConstructor,
  NoArgsConstructor,
  RequiredArgsConstructor,
  EqualsExclude,
  BuilderDefault,
  Singular,
  createFromFactory,
  getFactoryRegistry,
  registerFactory,
  Strategy,
  StrategyRegistry,
  getStrategyFromRegistry,
  getStrategyRegistry,
  listStrategies,
  registerStrategy,
  State,
  Transition,
  Command,
  CommandHistory,
  Observable,
  Observer,
  Memento,
  ChainOfResponsibility,
  Handler,
  Iterable,
  IterateOver,
  Flyweight,
  Pool,
  Multiton,
  Composite,
  Proxy,
  Wraps,
  TemplateMethod,
  Hook,
  AbstractFactory,
  Visitor,
  Visitable,
  getVisitableRegistry,
  Retry,
  Synchronized,
  Debounce,
  Throttle,
  Trace,
  DeepFreeze,
  Validate,
  Serializable,
  SerializableAlias,
  SerializableTransform,
  Adapter,
  Bridge,
  Facade,
  Mediator,
  Interpreter,
  NullObject,
} from '../decorators/stage3/index.js';
export type {
  AdapterOptions,
  FacadeOptions,
  NullObjectOptions,
} from '../decorators/shared/markers-gof.js';
export { getGoFMarkerMetadata } from '../decorators/shared/markers-gof.js';
export type { PoolOptions, Pooled } from '../decorators/shared/pool.js';
export { PoolExhaustedError } from '../decorators/shared/pool.js';
export type { MultitonClass, MultitonOptions } from '../decorators/shared/multiton.js';
export type { SynchronizedOptions } from '../decorators/shared/synchronized.js';
export { SynchronizedTimeoutError } from '../decorators/shared/synchronized.js';
export type { CleanupOptions } from '../decorators/shared/cleanup.js';
export type {
  ExtensionHelper,
  ExtensionConflictPolicy,
  ExtensionMethodOptions,
} from '../decorators/shared/extension-method.js';
export type {
  AllArgsConstructorOptions,
  AllArgsConstructorAccess,
} from '../decorators/shared/all-args-constructor.js';
export type {
  NoArgsConstructorOptions,
  NoArgsConstructorAccess,
} from '../decorators/shared/no-args-constructor.js';
export type {
  RequiredArgsConstructorOptions,
  RequiredArgsConstructorAccess,
} from '../decorators/shared/required-args-constructor.js';
export type * from '../decorators/shared/public-types.js';

/** Read the Stage 3 `Symbol.metadata` object from a class, if present. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function getClassMetadata(cls: new (...args: any[]) => any): object | undefined {
  return (cls as { [Symbol.metadata]?: object })[Symbol.metadata];
}
