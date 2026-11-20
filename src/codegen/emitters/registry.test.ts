import { describe, expect, it } from 'vitest';
import { analyzeSourceString } from '../analyzer.js';
import { BUILTIN_EMITTERS, EmitterRegistry, emitCompanionFile } from './index.js';
import type { CodegenEmitter } from './index.js';
import { KITCHEN_SINK_SOURCE } from './kitchen-sink.fixture.js';

function emit(source: string, emitters?: readonly CodegenEmitter[]) {
  return emitCompanionFile(
    '/proj/src/sample.ts',
    '/proj/.lombok/src/sample.lombok.ts',
    analyzeSourceString(source),
    '/proj',
    'lombok-typescript',
    emitters,
  );
}

const auditedEmitter: CodegenEmitter = {
  name: 'audited',
  declarations: (info) =>
    info.decorators.some((d) => d.name === 'Audited')
      ? [`function ${info.name}_audit(this: ${info.name}): string {\n  return audit(this);\n}`]
      : [],
  applyStatements: (info) =>
    info.decorators.some((d) => d.name === 'Audited')
      ? [`prototype.audit = ${info.name}_audit;`]
      : [],
  interfaceMembers: (info) =>
    info.decorators.some((d) => d.name === 'Audited') ? ['audit(): string;'] : [],
  moduleDeclarations: (info) =>
    info.decorators.some((d) => d.name === 'Audited')
      ? [`namespace ${info.name} {\n  export const audited: true;\n}`]
      : [],
  sourceTypeImports: (info) => (info.decorators.some((d) => d.name === 'Audited') ? ['Clock'] : []),
  imports: (info, context) =>
    info.decorators.some((d) => d.name === 'Audited')
      ? [`import { audit } from '${context.packageName}/audit';`]
      : [],
};

describe('EmitterRegistry', () => {
  it('starts with the built-in emitters in output order', () => {
    expect(new EmitterRegistry().list().map((e) => e.name)).toEqual(
      BUILTIN_EMITTERS.map((e) => e.name),
    );
  });

  it('appends registered emitters after the built-ins', () => {
    const registry = new EmitterRegistry().register(auditedEmitter);
    expect(registry.has('audited')).toBe(true);
    expect(registry.list().at(-1)).toBe(auditedEmitter);
  });

  it('rejects a second emitter with the same name', () => {
    const registry = new EmitterRegistry([auditedEmitter]);
    expect(() => registry.register({ ...auditedEmitter })).toThrow(
      'Codegen emitter "audited" is already registered.',
    );
    expect(() => new EmitterRegistry().register({ name: 'builder' })).toThrow(/already registered/);
  });

  it('returns a copy so callers cannot reorder the registry', () => {
    const registry = new EmitterRegistry([auditedEmitter]);
    (registry.list() as CodegenEmitter[]).pop();
    expect(registry.list()).toHaveLength(1);
  });
});

describe('emitCompanionFile with custom emitters', () => {
  const source = `
    @Audited
    @ToString
    class Invoice { total: number; }
  `;

  it('renders every hook of a custom emitter', () => {
    const { ts, dts } = emit(source, new EmitterRegistry().register(auditedEmitter).list());

    expect(ts).toContain("import { Invoice } from '../../src/sample.js';");
    expect(ts).toContain("import type { Clock } from '../../src/sample.js';");
    expect(ts).toContain("import { audit } from 'lombok-typescript/audit';");
    expect(ts).toContain('function Invoice_audit(this: Invoice): string {');
    expect(ts).toContain(
      '  prototype.toString = Invoice_toString;\n  prototype.audit = Invoice_audit;',
    );
    expect(dts).toContain('  namespace Invoice {\n    export const audited: true;\n  }');
    expect(dts).toContain('    toString(): string;\n    audit(): string;');
  });

  it('ignores decorators no emitter claims', () => {
    const { ts } = emit(source);
    expect(ts).not.toContain('audit');
    expect(ts).toContain('Invoice_toString');
  });

  it('writes an empty module when no emitter produces output', () => {
    const { ts, dts } = emit('class Plain { x = 1; }', []);
    expect(ts).toMatch(/\nexport \{\};\n$/u);
    expect(dts).toContain("declare module '../../src/sample.js' {\n}");
  });
});

describe('built-in emitter output', () => {
  it('pins the companion file for every built-in emitter', () => {
    expect(emit(KITCHEN_SINK_SOURCE).ts).toMatchSnapshot();
  });

  it('pins the declaration shim for every built-in emitter', () => {
    expect(emit(KITCHEN_SINK_SOURCE).dts).toMatchSnapshot();
  });
});
