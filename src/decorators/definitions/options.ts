import type { CleanupOptions } from '../shared/cleanup.js';
import type { HookOptions } from '../shared/hook.js';
import type { SynchronizedOptions } from '../shared/synchronized.js';

/** `@Cleanup('dispose')` is shorthand for `@Cleanup({ method: 'dispose' })`. */
export function cleanupOptions(nameOrOptions: string | CleanupOptions): CleanupOptions {
  return typeof nameOrOptions === 'string' ? { method: nameOrOptions } : nameOrOptions;
}

/** `@Synchronized('lock')` is shorthand for `@Synchronized({ name: 'lock' })`. */
export function synchronizedOptions(
  nameOrOptions: string | SynchronizedOptions,
): SynchronizedOptions {
  return typeof nameOrOptions === 'string' ? { name: nameOrOptions } : nameOrOptions;
}

/** A hook step is named after its method unless `name` is given. */
export function hookOptions(
  options: Partial<HookOptions> | undefined,
  member: string | symbol,
): HookOptions {
  return { name: options?.name ?? String(member) };
}
