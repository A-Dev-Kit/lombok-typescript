import { afterEach, describe, expect, it } from 'vitest';
import { analyzeSourceString } from './analyzer.js';
import { emitCompanionFile } from './emitters/index.js';
import { BUILTIN_EMITTERS } from './emitters/registry.js';
import type { CodegenEmitter } from './emitters/types.js';
import {
  PluginRegistry,
  assertPluginShape,
  clearLombokPlugins,
  createPluginRegistry,
  definePlugin,
  getDefaultPluginRegistry,
  getLombokPlugin,
  listLombokPlugins,
  registerLombokPlugin,
} from './plugins.js';

const auditEmitter: CodegenEmitter = {
  name: 'audit',
  declarations: (info) =>
    info.decorators.some((d) => d.name === 'Audited')
      ? [`export const ${info.name}_auditLabel = '${info.name}';`]
      : [],
  interfaceMembers: (info) =>
    info.decorators.some((d) => d.name === 'Audited') ? ['readonly audited: true;'] : [],
};

const auditPlugin = definePlugin({
  name: 'lombok-plugin-audit',
  emitters: [auditEmitter],
  compositionRules: [['Audited', 'UtilityClass']],
  metadataKeys: { AUDITED: 'audit:audited' },
});

function emit(source: string, registry: PluginRegistry) {
  return emitCompanionFile(
    '/proj/src/sample.ts',
    '/proj/.lombok/src/sample.lombok.ts',
    analyzeSourceString(source),
    '/proj',
    { emitters: registry.emitters(), compositionRules: registry.compositionRules() },
  );
}

describe('PluginRegistry', () => {
  it('starts with the built-in emitters and no plugins', () => {
    const registry = new PluginRegistry();
    expect(registry.list()).toEqual([]);
    expect(registry.emitters()).toEqual(BUILTIN_EMITTERS);
    expect(registry.compositionRules()).toEqual([]);
  });

  it('appends plugin emitters after the built-ins and collects their rules', () => {
    const registry = new PluginRegistry().register(auditPlugin);
    expect(registry.list()).toEqual(['lombok-plugin-audit']);
    expect(registry.has('lombok-plugin-audit')).toBe(true);
    expect(registry.get('lombok-plugin-audit')).toBe(auditPlugin);
    expect(registry.emitters().at(-1)).toBe(auditEmitter);
    expect(registry.emitters()).toHaveLength(BUILTIN_EMITTERS.length + 1);
    expect(registry.compositionRules()).toEqual([['Audited', 'UtilityClass']]);
  });

  it('feeds plugin emitters into the companion and its declaration shim', () => {
    const registry = createPluginRegistry([auditPlugin]);
    const { ts, dts } = emit('@Audited\nclass Invoice { total = 0; }', registry);
    expect(ts).toContain("export const Invoice_auditLabel = 'Invoice';");
    expect(dts).toContain('readonly audited: true;');
  });

  it('enforces plugin composition rules at codegen time', () => {
    const registry = createPluginRegistry([auditPlugin]);
    expect(() => emit('@Audited\n@UtilityClass\nclass Helpers {}', registry)).toThrow(
      'Class "Helpers": @Audited and @UtilityClass cannot be used together.',
    );
  });

  it('rejects a second plugin with the same name', () => {
    const registry = new PluginRegistry().register(auditPlugin);
    expect(() => registry.register({ name: 'lombok-plugin-audit' })).toThrow(
      'Lombok plugin "lombok-plugin-audit" is already registered.',
    );
  });

  it('rejects emitter names that clash with built-ins, other plugins or itself', () => {
    const registry = new PluginRegistry().register(auditPlugin);
    expect(() => registry.register({ name: 'a', emitters: [{ name: 'builder' }] })).toThrow(
      'Lombok plugin "a": codegen emitter "builder" is already registered.',
    );
    expect(() => registry.register({ name: 'b', emitters: [{ name: 'audit' }] })).toThrow(
      /"audit" is already registered/,
    );
    expect(() =>
      registry.register({ name: 'c', emitters: [{ name: 'twice' }, { name: 'twice' }] }),
    ).toThrow(/"twice" is already registered/);
  });

  it('rejects reserved, built-in and already claimed metadata keys', () => {
    const registry = new PluginRegistry().register(auditPlugin);
    expect(() => registry.register({ name: 'a', metadataKeys: { X: 'lombok-ts:mine' } })).toThrow(
      'Lombok plugin "a": metadata key "lombok-ts:mine" uses the reserved "lombok-ts:" prefix.',
    );
    expect(() => registry.register({ name: 'b', metadataKeys: { X: 'audit:audited' } })).toThrow(
      'Lombok plugin "b": metadata key "audit:audited" is already used by "lombok-plugin-audit".',
    );
    expect(() =>
      registry.register({ name: 'c', metadataKeys: { X: 'c:key', Y: 'c:key' } }),
    ).toThrow('metadata key "c:key" is already used by "c".');
  });

  it('leaves the registry unchanged when a plugin is rejected', () => {
    const registry = new PluginRegistry();
    expect(() =>
      registry.register({
        name: 'half',
        emitters: [{ name: 'fresh' }],
        metadataKeys: { BAD: 'lombok-ts:bad' },
      }),
    ).toThrow(/reserved/);
    expect(registry.has('half')).toBe(false);
    expect(registry.emitters()).toEqual(BUILTIN_EMITTERS);
    registry.register({ name: 'retry', emitters: [{ name: 'fresh' }] });
    expect(registry.emitters().at(-1)?.name).toBe('fresh');
  });

  it('clear() drops plugins but keeps the built-ins', () => {
    const registry = createPluginRegistry([auditPlugin]);
    registry.clear();
    expect(registry.list()).toEqual([]);
    expect(registry.emitters()).toEqual(BUILTIN_EMITTERS);
    registry.register(auditPlugin);
    expect(registry.list()).toEqual(['lombok-plugin-audit']);
  });

  it('accepts a custom set of base emitters', () => {
    const registry = new PluginRegistry([auditEmitter]);
    expect(registry.emitters()).toEqual([auditEmitter]);
  });
});

describe('assertPluginShape', () => {
  it.each([
    [null, 'expected an object'],
    ['audit', 'expected an object'],
    [{}, '"name" must be a non-empty string'],
    [{ name: '  ' }, '"name" must be a non-empty string'],
    [{ name: 'p', emitters: {} }, '"p" "emitters" must be an array'],
    [{ name: 'p', emitters: [{}] }, '"p" every emitter needs a non-empty "name"'],
    [{ name: 'p', compositionRules: 'A,B' }, '"p" "compositionRules" must be an array'],
    [{ name: 'p', compositionRules: [['A']] }, 'each composition rule must be a pair'],
    [{ name: 'p', compositionRules: [['A', 2]] }, 'each composition rule must be a pair'],
    [{ name: 'p', metadataKeys: ['k'] }, '"metadataKeys" must be an object of strings'],
    [{ name: 'p', metadataKeys: { K: 1 } }, '"metadataKeys" values must be non-empty strings'],
  ])('rejects %j', (plugin, message) => {
    expect(() => assertPluginShape(plugin)).toThrow(TypeError);
    expect(() => assertPluginShape(plugin)).toThrow(message);
  });

  it('accepts a minimal plugin', () => {
    expect(() => assertPluginShape({ name: 'minimal' })).not.toThrow();
  });
});

describe('default plugin registry', () => {
  afterEach(() => clearLombokPlugins());

  it('registers, looks up and clears plugins', () => {
    registerLombokPlugin(auditPlugin);
    expect(listLombokPlugins()).toEqual(['lombok-plugin-audit']);
    expect(getLombokPlugin('lombok-plugin-audit')).toBe(auditPlugin);
    expect(getDefaultPluginRegistry().emitters().at(-1)).toBe(auditEmitter);
    clearLombokPlugins();
    expect(listLombokPlugins()).toEqual([]);
    expect(getLombokPlugin('lombok-plugin-audit')).toBeUndefined();
  });

  it('rejects duplicate names', () => {
    registerLombokPlugin({ name: 'dup' });
    expect(() => registerLombokPlugin({ name: 'dup' })).toThrow(/already registered/);
  });
});
