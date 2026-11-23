import 'reflect-metadata';
import { describe, expect, it } from 'vitest';
import { analyzeSourceString } from '../../codegen/analyzer.js';
import { emitCompanionFile } from '../../codegen/emitters/index.js';
import { Accessors, Getter, Setter } from '../../legacy/index.js';
import {
  Accessors as AccessorsS3,
  Getter as GetterS3,
  Setter as SetterS3,
} from '../../stage3/index.js';

function makeClassContext(name: string): ClassDecoratorContext & { metadata: object } {
  const metadata: Record<PropertyKey, unknown> = {};
  return {
    kind: 'class',
    name,
    metadata,
    addInitializer: () => {},
  } as unknown as ClassDecoratorContext & { metadata: object };
}

function makeFieldContext(name: string): ClassFieldDecoratorContext & { metadata: object } {
  const metadata: Record<PropertyKey, unknown> = {};
  return {
    kind: 'field',
    name,
    metadata,
    static: false,
    private: false,
    access: { get: () => undefined, set: () => {}, has: () => false },
    addInitializer: () => {},
  } as unknown as ClassFieldDecoratorContext & { metadata: object };
}

describe('@Accessors (legacy)', () => {
  it('@Getter @Setter @Accessors apply without throwing', () => {
    @Accessors({ chain: true })
    class User {
      @Getter
      @Setter
      name!: string;
    }
    expect(User).toBeDefined();
  });

  it('emits @Getter/@Setter with chained @Accessors', () => {
    const classes = analyzeSourceString(`
      @Accessors({ chain: true })
      class Account {
        @Getter @Setter balance: number;
      }
    `);
    const { ts } = emitCompanionFile(
      '/proj/src/account.ts',
      '/proj/.lombok/src/account.lombok.ts',
      classes,
      '/proj',
    );
    expect(ts).toContain('return this');
    expect(ts).toContain('setBalance');
  });
});

describe('@Accessors (stage3)', () => {
  it('@Accessors applies cleanly on stage3', () => {
    class Account {}
    AccessorsS3({ chain: true })(Account, makeClassContext('Account'));
    expect(Account).toBeDefined();
  });

  it('@Getter and @Setter apply to a field on stage3', () => {
    expect(() => GetterS3(undefined, makeFieldContext('name'))).not.toThrow();
    expect(() => SetterS3(undefined, makeFieldContext('name'))).not.toThrow();
  });
});
