import { Project } from 'ts-morph';
import { describe, expect, it } from 'vitest';
import { analyzeTypeScope } from './type-scope.js';

function scopeOf(source: string) {
  const project = new Project({ useInMemoryFileSystem: true });
  return analyzeTypeScope(project.createSourceFile('/src/record.ts', source)).bindings;
}

describe('analyzeTypeScope', () => {
  it('records named, aliased, default and namespace imports', () => {
    const bindings = scopeOf(`
      import Money from './money.js';
      import * as M from './money.js';
      import { Decision, ExecutorResult as Result } from './decision.js';
      import type { Project } from 'ts-morph';
      import './side-effect.js';
    `);
    expect(bindings.get('Money')).toEqual({ kind: 'default', module: './money.js' });
    expect(bindings.get('M')).toEqual({ kind: 'namespace', module: './money.js' });
    expect(bindings.get('Decision')).toEqual({
      kind: 'named',
      module: './decision.js',
      imported: 'Decision',
    });
    expect(bindings.get('Result')).toEqual({
      kind: 'named',
      module: './decision.js',
      imported: 'ExecutorResult',
    });
    expect(bindings.get('Project')).toEqual({
      kind: 'named',
      module: 'ts-morph',
      imported: 'Project',
    });
  });

  it('marks exported declarations with the name they are exported under', () => {
    const bindings = scopeOf(`
      export type AnalystCorrection = { field: string };
      export interface Note { text: string }
      export enum Level { Low, High }
      type Tag = { label: string };
      export type { Tag as LedgerTag };
    `);
    expect(bindings.get('AnalystCorrection')).toEqual({
      kind: 'export',
      exported: 'AnalystCorrection',
    });
    expect(bindings.get('Note')).toEqual({ kind: 'export', exported: 'Note' });
    expect(bindings.get('Level')).toEqual({ kind: 'export', exported: 'Level' });
    expect(bindings.get('Tag')).toEqual({ kind: 'export', exported: 'LedgerTag' });
  });

  it('marks type declarations that are not exported as local', () => {
    const bindings = scopeOf(`
      interface Internal { x: number }
      type Alias = string;
      const value = 1;
    `);
    expect(bindings.get('Internal')).toEqual({ kind: 'local' });
    expect(bindings.get('Alias')).toEqual({ kind: 'local' });
    expect(bindings.has('value')).toBe(false);
  });

  it('keeps the absolute source path', () => {
    const project = new Project({ useInMemoryFileSystem: true });
    const scope = analyzeTypeScope(project.createSourceFile('/src/record.ts', ''));
    expect(scope.sourcePath).toBe('/src/record.ts');
  });
});
