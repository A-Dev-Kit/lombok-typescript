import { METADATA_KEY_PREFIX, MetadataKeys } from '../core/metadata-keys.js';
import type { CompositionRule } from '../decorators/shared/composition.js';
import { BUILTIN_EMITTERS, EmitterRegistry } from './emitters/registry.js';
import type { CodegenEmitter } from './emitters/types.js';

export type { CompositionRule };

/**
 * A codegen extension, listed under `plugins` in `lombok.config.ts` or passed
 * to {@link registerLombokPlugin}.
 */
export interface LombokPlugin {
  /** Unique plugin name, usually the npm package name. */
  readonly name: string;
  /** Emitters that run after the built-ins, in this order. */
  readonly emitters?: readonly CodegenEmitter[];
  /** Pairs of class decorator names that must not share a class. */
  readonly compositionRules?: readonly CompositionRule[];
  /**
   * Metadata keys the plugin's decorators store under, by label. Values must be
   * unique across plugins and must not use the reserved `lombok-ts:` prefix.
   */
  readonly metadataKeys?: Readonly<Record<string, string>>;
}

/** Identity helper that gives you autocomplete when writing a plugin. */
export function definePlugin(plugin: LombokPlugin): LombokPlugin {
  return plugin;
}

const BUILTIN_OWNER = 'lombok-typescript';

/** Plugins plus the built-in emitters and rules they extend. */
export class PluginRegistry {
  readonly #plugins = new Map<string, LombokPlugin>();
  readonly #builtinEmitters: readonly CodegenEmitter[];
  #emitters: EmitterRegistry;
  #metadataKeyOwners: Map<string, string>;

  constructor(builtinEmitters: readonly CodegenEmitter[] = BUILTIN_EMITTERS) {
    this.#builtinEmitters = builtinEmitters;
    this.#emitters = new EmitterRegistry(builtinEmitters);
    this.#metadataKeyOwners = builtinMetadataKeyOwners();
  }

  /** Validate and add a plugin. A rejected plugin leaves the registry unchanged. */
  register(plugin: LombokPlugin): this {
    assertPluginShape(plugin);
    if (this.#plugins.has(plugin.name)) {
      throw new Error(`Lombok plugin "${plugin.name}" is already registered.`);
    }
    const emitters = plugin.emitters ?? [];
    const metadataKeys = Object.values(plugin.metadataKeys ?? {});
    this.#assertEmittersAvailable(plugin.name, emitters);
    this.#assertMetadataKeysAvailable(plugin.name, metadataKeys);

    for (const emitter of emitters) this.#emitters.register(emitter);
    for (const key of metadataKeys) this.#metadataKeyOwners.set(key, plugin.name);
    this.#plugins.set(plugin.name, plugin);
    return this;
  }

  has(name: string): boolean {
    return this.#plugins.has(name);
  }

  get(name: string): LombokPlugin | undefined {
    return this.#plugins.get(name);
  }

  /** Plugin names in registration order. */
  list(): readonly string[] {
    return [...this.#plugins.keys()];
  }

  /** Built-in emitters followed by each plugin's emitters. */
  emitters(): readonly CodegenEmitter[] {
    return this.#emitters.list();
  }

  /** Composition rules contributed by plugins; built-in rules are always applied. */
  compositionRules(): readonly CompositionRule[] {
    return [...this.#plugins.values()].flatMap((plugin) => plugin.compositionRules ?? []);
  }

  /** Remove every plugin, keeping the built-ins. */
  clear(): void {
    this.#plugins.clear();
    this.#emitters = new EmitterRegistry(this.#builtinEmitters);
    this.#metadataKeyOwners = builtinMetadataKeyOwners();
  }

  #assertEmittersAvailable(pluginName: string, emitters: readonly CodegenEmitter[]): void {
    const seen = new Set<string>();
    for (const { name } of emitters) {
      if (this.#emitters.has(name) || seen.has(name)) {
        throw new Error(
          `Lombok plugin "${pluginName}": codegen emitter "${name}" is already registered.`,
        );
      }
      seen.add(name);
    }
  }

  #assertMetadataKeysAvailable(pluginName: string, keys: readonly string[]): void {
    const seen = new Set<string>();
    for (const key of keys) {
      if (key.startsWith(METADATA_KEY_PREFIX)) {
        throw new Error(
          `Lombok plugin "${pluginName}": metadata key "${key}" uses the reserved ` +
            `"${METADATA_KEY_PREFIX}" prefix.`,
        );
      }
      const owner = this.#metadataKeyOwners.get(key) ?? (seen.has(key) ? pluginName : undefined);
      if (owner !== undefined) {
        throw new Error(
          `Lombok plugin "${pluginName}": metadata key "${key}" is already used by "${owner}".`,
        );
      }
      seen.add(key);
    }
  }
}

function builtinMetadataKeyOwners(): Map<string, string> {
  return new Map(Object.values(MetadataKeys).map((key) => [key, BUILTIN_OWNER]));
}

/** Plugins usually come from untyped config files, so check the shape at runtime. */
export function assertPluginShape(plugin: unknown): asserts plugin is LombokPlugin {
  const fail = (reason: string): never => {
    throw new TypeError(`Invalid Lombok plugin: ${reason}.`);
  };
  if (plugin === null || typeof plugin !== 'object') fail('expected an object');
  const { name, emitters, compositionRules, metadataKeys } = plugin as Record<string, unknown>;
  if (typeof name !== 'string' || name.trim() === '') fail('"name" must be a non-empty string');
  const label = `"${String(name)}"`;

  if (emitters !== undefined) {
    if (!Array.isArray(emitters)) fail(`${label} "emitters" must be an array`);
    for (const emitter of emitters as unknown[]) {
      const emitterName = (emitter as { name?: unknown } | null)?.name;
      if (typeof emitterName !== 'string' || emitterName === '') {
        fail(`${label} every emitter needs a non-empty "name"`);
      }
    }
  }

  if (compositionRules !== undefined) {
    if (!Array.isArray(compositionRules)) fail(`${label} "compositionRules" must be an array`);
    for (const rule of compositionRules as unknown[]) {
      const isPair =
        Array.isArray(rule) &&
        rule.length === 2 &&
        rule.every((decorator) => typeof decorator === 'string' && decorator !== '');
      if (!isPair) fail(`${label} each composition rule must be a pair of decorator names`);
    }
  }

  if (metadataKeys !== undefined) {
    if (metadataKeys === null || typeof metadataKeys !== 'object' || Array.isArray(metadataKeys)) {
      fail(`${label} "metadataKeys" must be an object of strings`);
    }
    for (const key of Object.values(metadataKeys as object)) {
      if (typeof key !== 'string' || key === '') {
        fail(`${label} "metadataKeys" values must be non-empty strings`);
      }
    }
  }
}

/** A registry holding the built-ins plus `plugins`, registered in order. */
export function createPluginRegistry(plugins: readonly LombokPlugin[] = []): PluginRegistry {
  const registry = new PluginRegistry();
  for (const plugin of plugins) registry.register(plugin);
  return registry;
}

const defaultRegistry = new PluginRegistry();

/** The registry `CodeGenerator` uses unless you pass your own. */
export function getDefaultPluginRegistry(): PluginRegistry {
  return defaultRegistry;
}

export function registerLombokPlugin(plugin: LombokPlugin): void {
  defaultRegistry.register(plugin);
}

export function getLombokPlugin(name: string): LombokPlugin | undefined {
  return defaultRegistry.get(name);
}

export function listLombokPlugins(): readonly string[] {
  return defaultRegistry.list();
}

export function clearLombokPlugins(): void {
  defaultRegistry.clear();
}
