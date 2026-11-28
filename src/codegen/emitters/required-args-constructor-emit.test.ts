import { describe, expect, it } from 'vitest';
import { analyzeSourceString } from '../analyzer.js';
import { emitCompanionFile } from './index.js';
import {
  DEFAULT_REQUIRED_ARGS_STATIC_NAME,
  emitRequiredArgsConstructorApplyAssignment,
  emitRequiredArgsConstructorFn,
  emitRequiredArgsConstructorNamespaceLines,
  getRequiredArgsStaticName,
  hasRequiredArgsConstructor,
  requiredArgsFields,
} from './required-args-constructor-emit.js';

function single(source: string) {
  const classes = analyzeSourceString(source);
  return classes[0]!;
}

function companion(source: string, file = 'user') {
  return emitCompanionFile(
    `/proj/src/${file}.ts`,
    `/proj/.lombok/src/${file}.lombok.ts`,
    analyzeSourceString(source),
    '/proj',
  );
}

describe('@RequiredArgsConstructor emitter', () => {
  it('takes readonly and @NonNull fields without initializers, in declaration order', () => {
    const info = single(`
      @RequiredArgsConstructor()
      class User {
        readonly id: string;
        nickname: string;
        @NonNull email: string;
        readonly createdAt: Date = new Date();
        readonly note?: string;
        static readonly table: string;
      }
    `);
    expect(hasRequiredArgsConstructor(info)).toBe(true);
    expect(getRequiredArgsStaticName(info)).toBe(DEFAULT_REQUIRED_ARGS_STATIC_NAME);
    expect(requiredArgsFields(info).map((f) => f.name)).toEqual(['id', 'email']);

    const fn = emitRequiredArgsConstructorFn(info);
    expect(fn).toBe(
      [
        'function User_requiredArgs(id: string, email: string): User {',
        '  const instance = Object.create(User.prototype) as User;',
        '  const writable = instance as { -readonly [K in keyof User]: User[K] };',
        '  writable.id = id;',
        '  writable.email = email;',
        '  return instance;',
        '}',
      ].join('\n'),
    );
  });

  it('emits a parameter-less factory when nothing is required', () => {
    const info = single(`
      @RequiredArgsConstructor()
      class Settings { theme = 'dark'; locale?: string; }
    `);
    expect(requiredArgsFields(info)).toEqual([]);
    const fn = emitRequiredArgsConstructorFn(info);
    expect(fn).toContain('function Settings_requiredArgs(): Settings');
    expect(fn).not.toContain('instance.');
  });

  it('returns empty output without the decorator', () => {
    const info = single(`class Plain { readonly x: number; }`);
    expect(hasRequiredArgsConstructor(info)).toBe(false);
    expect(emitRequiredArgsConstructorFn(info)).toBe('');
    expect(emitRequiredArgsConstructorApplyAssignment(info)).toBe('');
    expect(emitRequiredArgsConstructorNamespaceLines(info)).toEqual([]);
  });

  it('honours staticName in the apply assignment and .d.ts shim', () => {
    const info = single(`
      @RequiredArgsConstructor({ staticName: 'of' })
      class Money { readonly amount: number; readonly currency: string; }
    `);
    expect(getRequiredArgsStaticName(info)).toBe('of');
    expect(emitRequiredArgsConstructorApplyAssignment(info)).toBe(
      '(ctor as typeof Money & { of(amount: number, currency: string): Money }).of = Money_requiredArgs;',
    );
    expect(emitRequiredArgsConstructorNamespaceLines(info)).toEqual([
      '  namespace Money {',
      '    export function of(amount: number, currency: string): Money;',
      '  }',
      '',
    ]);
  });

  it('falls back to the default name when the option shape is unrecognised', () => {
    const info = single(`
      @RequiredArgsConstructor({ /* no staticName */ })
      class Blank {}
    `);
    expect(getRequiredArgsStaticName(info)).toBe('requiredArgs');
  });

  it('skips the .d.ts namespace when a declare-static shim already types the factory', () => {
    const info = single(`
      @RequiredArgsConstructor()
      class Token {
        readonly value: string;
        declare static requiredArgs: (value: string) => Token;
      }
    `);
    expect(emitRequiredArgsConstructorNamespaceLines(info)).toEqual([]);
    expect(emitRequiredArgsConstructorFn(info)).toContain(
      'function Token_requiredArgs(value: string): Token',
    );
  });

  it('wires function, apply block and .d.ts end to end', () => {
    const { ts, dts } = companion(`
      import { RequiredArgsConstructor, NonNull } from 'lombok-typescript/legacy';
      @RequiredArgsConstructor()
      class User {
        readonly id: string;
        @NonNull email: string;
        bio = '';
      }
    `);
    expect(ts).toContain("import { User } from '../../src/user.js'");
    expect(ts).toContain('function User_requiredArgs(id: string, email: string): User');
    expect(ts).toContain('.requiredArgs = User_requiredArgs');
    expect(ts).toContain('applyUserGenerated');
    expect(dts).toContain('export function requiredArgs(id: string, email: string): User;');
  });

  it('stacks with @AllArgsConstructor and @NoArgsConstructor under distinct names', () => {
    const { ts } = companion(
      `
      @NoArgsConstructor({ force: true })
      @AllArgsConstructor()
      @RequiredArgsConstructor({ staticName: 'of' })
      class Point { readonly x: number; y: number; }
    `,
      'point',
    );
    expect(ts).toContain('function Point_noArgs(): Point');
    expect(ts).toContain('function Point_allArgs(x: number, y: number): Point');
    expect(ts).toContain('function Point_requiredArgs(x: number): Point');
    expect(ts).toContain('.of = Point_requiredArgs');
  });

  it('rejects a staticName shared with @AllArgsConstructor', () => {
    const info = single(`
      @AllArgsConstructor({ staticName: 'of' })
      @RequiredArgsConstructor({ staticName: 'of' })
      class Item { readonly sku: string; }
    `);
    expect(() => emitRequiredArgsConstructorFn(info)).toThrow(
      /Class "Item": @RequiredArgsConstructor and @AllArgsConstructor cannot share staticName "of"/,
    );
    expect(() => emitRequiredArgsConstructorApplyAssignment(info)).toThrow(/cannot share/);
    expect(() => emitRequiredArgsConstructorNamespaceLines(info)).toThrow(/cannot share/);
  });

  it('rejects a staticName shared with @NoArgsConstructor', () => {
    const info = single(`
      @NoArgsConstructor({ staticName: 'create' })
      @RequiredArgsConstructor({ staticName: 'create' })
      class Item { sku = ''; }
    `);
    expect(() => emitRequiredArgsConstructorFn(info)).toThrow(
      /@RequiredArgsConstructor and @NoArgsConstructor cannot share staticName "create"/,
    );
  });

  it.each(['Data', 'Value'])('is rejected together with @%s (composition)', (other) => {
    expect(() =>
      companion(`
        @RequiredArgsConstructor()
        @${other}
        class Bad { readonly name: string; }
      `),
    ).toThrow(`Class "Bad": @RequiredArgsConstructor and @${other} cannot be used together.`);
  });

  it('gives each class in a hierarchy its own factory', () => {
    const { ts } = companion(
      `
      @RequiredArgsConstructor()
      class Base { readonly id: string; }
      @RequiredArgsConstructor({ staticName: 'create' })
      class Child extends Base { readonly label: string; }
    `,
      'tree',
    );
    expect(ts).toContain('function Base_requiredArgs(id: string): Base');
    expect(ts).toContain('function Child_requiredArgs(label: string): Child');
    expect(ts).toContain('.create = Child_requiredArgs');
  });
});
