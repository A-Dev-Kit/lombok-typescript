export type { AdapterOptions, FacadeOptions, NullObjectOptions } from '../shared/markers-gof.js';
export { getGoFMarkerMetadata } from '../shared/markers-gof.js';
export type { PoolOptions, Pooled } from '../shared/pool.js';
export { PoolExhaustedError } from '../shared/pool.js';
export type { MultitonClass, MultitonOptions } from '../shared/multiton.js';
export type { SynchronizedOptions } from '../shared/synchronized.js';
export { SynchronizedTimeoutError } from '../shared/synchronized.js';
export type { CleanupOptions } from '../shared/cleanup.js';
export type {
  ExtensionHelper,
  ExtensionConflictPolicy,
  ExtensionMethodOptions,
} from '../shared/extension-method.js';
export type {
  AllArgsConstructorOptions,
  AllArgsConstructorAccess,
} from '../shared/all-args-constructor.js';
export type {
  NoArgsConstructorOptions,
  NoArgsConstructorAccess,
} from '../shared/no-args-constructor.js';
export type {
  RequiredArgsConstructorOptions,
  RequiredArgsConstructorAccess,
} from '../shared/required-args-constructor.js';
export type * from '../shared/public-types.js';
