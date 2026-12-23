import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { ScopeBinding, TypeScope } from '../type-scope.js';
import type { ClassInfo } from '../types.js';
import { identifiersIn, importedNames, resolveTypeImports } from './type-imports.js';

const cwd = resolve('/project');
const sourcePath = resolve(cwd, 'src/audit-record.ts');
const companionDir = resolve(cwd, '.lombok/src');

function classWithFields(...types: string[]): ClassInfo {
  return {
    name: 'AuditRecord',
    decorators: [],
    methods: [],
    fields: types.map((type, i) => ({
      name: `f${i}`,
      type,
      isOptional: false,
      isReadonly: false,
      isStatic: false,
      hasDefault: false,
      decorators: [],
    })),
  };
}

function scope(entries: Record<string, ScopeBinding>): TypeScope {
  return { sourcePath, bindings: new Map(Object.entries(entries)) };
}

function resolveFor(
  types: string[],
  bindings: Record<string, ScopeBinding>,
  body = types.join('\n'),
  alreadyImported: string[] = [],
) {
  return resolveTypeImports({
    classes: [classWithFields(...types)],
    body,
    scope: scope(bindings),
    companionDir,
    alreadyImported: new Set(alreadyImported),
    cwd,
  });
}

describe('identifiersIn', () => {
  it('skips string contents and names after a dot', () => {
    expect([
      ...identifiersIn(`Map<string, M.Currency> | 'Decision' | import("./x").Hidden`),
    ]).toEqual(['Map', 'string', 'M', 'import']);
  });
});

describe('importedNames', () => {
  it('reads named, aliased, default and namespace bindings', () => {
    expect(
      importedNames(`import { runValidation } from 'lombok-typescript/validators/zod';`),
    ).toEqual(['runValidation']);
    expect(importedNames(`import { z } from 'zod';`)).toEqual(['z']);
    expect(importedNames(`import type { A as B, type C } from './x.js';`)).toEqual(['B', 'C']);
    expect(importedNames(`import D, { E } from './x.js';`)).toEqual(['D', 'E']);
    expect(importedNames(`import * as NS from './x.js';`)).toEqual(['NS']);
  });
});

describe('resolveTypeImports', () => {
  it('imports same-file exports from the source module', () => {
    const result = resolveFor(['AnalystCorrection[]'], {
      AnalystCorrection: { kind: 'export', exported: 'AnalystCorrection' },
    });
    expect(result.fromSource).toEqual(['AnalystCorrection']);
    expect(result.statements).toEqual([]);
  });

  it('keeps the export alias of a renamed export', () => {
    const result = resolveFor(['Tag'], { Tag: { kind: 'export', exported: 'LedgerTag' } });
    expect(result.fromSource).toEqual(['LedgerTag as Tag']);
  });

  it('groups named imports per module and rewrites relative specifiers', () => {
    const result = resolveFor(['Decision', 'Map<string, Result>', 'Project'], {
      Decision: { kind: 'named', module: './domain/decision.js', imported: 'Decision' },
      Result: { kind: 'named', module: './domain/decision.js', imported: 'ExecutorResult' },
      Project: { kind: 'named', module: 'ts-morph', imported: 'Project' },
    });
    expect(result.statements).toEqual([
      `import type { Decision, ExecutorResult as Result } from '../../src/domain/decision.js';`,
      `import type { Project } from 'ts-morph';`,
    ]);
  });

  it('imports default and namespace bindings', () => {
    const result = resolveFor(['Money', 'M.Currency'], {
      Money: { kind: 'default', module: '../shared/money.js' },
      M: { kind: 'namespace', module: '../shared/money.js' },
    });
    expect(result.statements).toEqual([
      `import type Money from '../../shared/money.js';`,
      `import type * as M from '../../shared/money.js';`,
    ]);
  });

  it('skips names the companion never mentions or already imports', () => {
    const bindings: Record<string, ScopeBinding> = {
      Decision: { kind: 'named', module: './decision.js', imported: 'Decision' },
      z: { kind: 'named', module: 'zod', imported: 'z' },
    };
    expect(resolveFor(['Decision'], bindings, 'toString() {}').statements).toEqual([]);
    expect(
      resolveFor(['z.infer<typeof s>'], bindings, 'z.infer<typeof s>', ['z']).statements,
    ).toEqual([]);
  });

  it('ignores names with no binding in the source file', () => {
    const result = resolveFor(['Map<string, Date>', 'T'], {});
    expect(result).toEqual({ fromSource: [], statements: [] });
  });

  it('inside the source module, imports only names not in scope under their own name', () => {
    const result = resolveTypeImports({
      classes: [classWithFields('AnalystCorrection', 'Tag', 'Decision')],
      body: 'AnalystCorrection Tag Decision',
      scope: scope({
        AnalystCorrection: { kind: 'export', exported: 'AnalystCorrection' },
        Tag: { kind: 'export', exported: 'LedgerTag' },
        Decision: { kind: 'named', module: './decision.js', imported: 'Decision' },
      }),
      companionDir,
      alreadyImported: new Set(),
      cwd,
      insideSourceModule: true,
    });
    expect(result.fromSource).toEqual(['LedgerTag as Tag']);
    expect(result.statements).toEqual([`import type { Decision } from '../../src/decision.js';`]);
  });

  it('fails with a clear message for a type the source file does not export', () => {
    expect(() => resolveFor(['Internal'], { Internal: { kind: 'local' } })).toThrow(
      'Type "Internal" is declared in src/audit-record.ts but not exported',
    );
  });
});
