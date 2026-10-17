import { describe, expect, it } from 'vitest';
import { analyzeSourceString } from '../analyzer.js';
import {
  ALL_ARGS_SPEC,
  assertDistinctFactoryNames,
  emitFactoryApplyAssignment,
  emitFactoryFn,
  emitFactoryNamespaceLines,
  factoryDecoratorArg,
  instanceFields,
  NO_ARGS_SPEC,
  REQUIRED_ARGS_SPEC,
  resolveStaticName,
  uninitializedRequiredFields,
} from './constructor-factory.js';

function single(source: string) {
  return analyzeSourceString(source)[0]!;
}

describe('constructor-factory', () => {
  it('excludes static fields from instance fields', () => {
    const info = single(`class A { static s: number; x: number; readonly y: string; }`);
    expect(instanceFields(info).map((f) => f.name)).toEqual(['x', 'y']);
  });

  it('collects required fields that have no initializer', () => {
    const info = single(`class A { a: number; b = 1; c?: string; readonly d: string; }`);
    expect(uninitializedRequiredFields(info).map((f) => f.name)).toEqual(['a', 'd']);
  });

  it('reads the raw options argument only for the matching decorator', () => {
    const info = single(`
      @AllArgsConstructor({ staticName: 'of' })
      class A { x: number; }
    `);
    expect(factoryDecoratorArg(info, ALL_ARGS_SPEC)).toContain('staticName');
    expect(factoryDecoratorArg(info, NO_ARGS_SPEC)).toBeUndefined();
  });

  it('resolves the default and custom static names per spec', () => {
    const info = single(`
      @NoArgsConstructor({ staticName: "empty" })
      @RequiredArgsConstructor()
      class A {}
    `);
    expect(resolveStaticName(info, NO_ARGS_SPEC)).toBe('empty');
    expect(resolveStaticName(info, REQUIRED_ARGS_SPEC)).toBe('requiredArgs');
    expect(resolveStaticName(info, ALL_ARGS_SPEC)).toBe('allArgs');
  });

  it('emits optional parameters with ? and without a trailing | undefined', () => {
    const info = single(`
      @AllArgsConstructor()
      class A { x: number; label?: string; }
    `);
    expect(emitFactoryFn(info, ALL_ARGS_SPEC)).toContain(
      'function A_allArgs(x: number, label?: string): A',
    );
    expect(emitFactoryApplyAssignment(info, ALL_ARGS_SPEC)).toContain(
      'allArgs(x: number, label?: string): A',
    );
    expect(emitFactoryNamespaceLines(info, ALL_ARGS_SPEC)[1]).toBe(
      '    export function allArgs(x: number, label?: string): A;',
    );
  });

  it('accepts distinct names for all three factories', () => {
    const info = single(`
      @AllArgsConstructor()
      @NoArgsConstructor({ force: true })
      @RequiredArgsConstructor()
      class A { readonly x: number; }
    `);
    expect(() => assertDistinctFactoryNames(info)).not.toThrow();
  });

  it('names the later spec first when two factories collide', () => {
    const info = single(`
      @NoArgsConstructor({ staticName: 'make' })
      @RequiredArgsConstructor({ staticName: 'make' })
      class A {}
    `);
    expect(() => assertDistinctFactoryNames(info)).toThrow(
      'Class "A": @RequiredArgsConstructor and @NoArgsConstructor cannot share staticName "make".',
    );
  });

  it('ignores classes without any constructor factory', () => {
    expect(() => assertDistinctFactoryNames(single(`class A { x = 1; }`))).not.toThrow();
  });
});
