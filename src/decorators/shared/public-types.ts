/**
 * Option and helper types referenced by the decorator signatures of both the
 * `legacy` and `stage3` entry points. Re-exported from each entry so emitted
 * declarations never point at private chunks (downstream TS2742).
 */
export type { AnyClass } from '../../legacy/decorate.js';
export type { AccessorsOptions } from './accessors.js';
export type { HandlerOptions } from './chain-of-responsibility.js';
export type { DebounceOptions } from './debounce.js';
export type { FieldDefaultsOptions } from './field-defaults.js';
export type { FlyweightOptions } from './flyweight.js';
export type { HookOptions } from './hook.js';
export type { LogOptions } from './log.js';
export type { MemoizeOptions } from './memoize.js';
export type { ProxyHooks } from './proxy.js';
export type { RetryOptions } from './retry.js';
export type { SerializableTransform as SerializableTransformer } from './serializable.js';
export type { StateOptions } from './state.js';
export type { TemplateMethodOptions } from './template-method.js';
export type { TraceOptions } from './trace.js';
export type { TransitionOptions } from './transition.js';
export type { ValidateOptions } from './validate-logic.js';
export type { VisitorOptions } from './visitor.js';
