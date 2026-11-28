export interface Deprecation {
  readonly code: string;
  readonly message: string;
}

/** Every 1.x API scheduled for removal in 2.0. */
export const Deprecations = {
  ACCESSORS_FLUENT: {
    code: 'LOMBOK_TS_DEP001',
    message:
      '@Accessors({ fluent }) is deprecated; use @Accessors({ chain }). `fluent` will be removed in 2.0.',
  },
  SERIALIZABLE_ALIAS: {
    code: 'LOMBOK_TS_DEP002',
    message:
      '@SerializableAlias(...) is deprecated; use @Serializable.Alias(...). It will be removed in 2.0.',
  },
  SERIALIZABLE_TRANSFORM: {
    code: 'LOMBOK_TS_DEP003',
    message:
      '@SerializableTransform(...) is deprecated; use @Serializable.Transform(...). It will be removed in 2.0.',
  },
} as const satisfies Record<string, Deprecation>;

interface WarningProcess {
  env?: Record<string, string | undefined>;
  emitWarning?: (warning: string, options: { type: string; code: string }) => void;
}

const warned = new Set<string>();

/**
 * Warn once per deprecation code. Uses `process.emitWarning` as a `DeprecationWarning`
 * (so `--no-deprecation` / `--throw-deprecation` apply) and `console.warn` elsewhere.
 * Silent when `NODE_ENV` is `production`.
 */
export function warnDeprecated(deprecation: Deprecation): void {
  if (warned.has(deprecation.code)) return;
  warned.add(deprecation.code);

  const proc = (globalThis as { process?: WarningProcess }).process;
  if (proc?.env?.NODE_ENV === 'production') return;

  const text = `[lombok-typescript] ${deprecation.message}`;
  if (typeof proc?.emitWarning === 'function') {
    proc.emitWarning(text, { type: 'DeprecationWarning', code: deprecation.code });
  } else {
    console.warn(text);
  }
}

/** Forget which warnings were emitted. Test-only. */
export function resetDeprecationWarnings(): void {
  warned.clear();
}
