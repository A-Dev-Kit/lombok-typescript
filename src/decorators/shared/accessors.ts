import type { Backend } from '../../core/backend.js';
import { Deprecations, warnDeprecated } from '../../core/deprecation.js';
import { MetadataKeys } from '../../core/metadata-keys.js';
import type { AnyClass } from '../../legacy/decorate.js';

export interface AccessorsOptions {
  /** When true, setters return `this` for chaining. */
  chain?: boolean;
  /**
   * Alias for `chain`. Java Lombok's `fluent` drops the `get`/`set` prefix instead,
   * so this spelling is misleading.
   * @deprecated Use `chain`. Removed in 2.0.
   */
  fluent?: boolean;
}

export function normalizeAccessorsOptions(
  options: AccessorsOptions = {},
): Required<Pick<AccessorsOptions, 'chain'>> {
  if (options.fluent !== undefined) warnDeprecated(Deprecations.ACCESSORS_FLUENT);
  return { chain: Boolean(options.chain ?? options.fluent) };
}

export function accessorsClassLegacy(
  backend: Backend,
  target: AnyClass,
  options: AccessorsOptions = {},
): void {
  const normalized = normalizeAccessorsOptions(options);
  backend.metadata.set(MetadataKeys.ACCESSORS, target, undefined, normalized);
}

export function accessorsClassStage3(
  backend: Backend,
  value: AnyClass,
  context: ClassDecoratorContext,
  options: AccessorsOptions = {},
): void {
  const normalized = normalizeAccessorsOptions(options);
  backend.metadata.set(MetadataKeys.ACCESSORS, context.metadata as object, undefined, normalized);
  void value;
}
