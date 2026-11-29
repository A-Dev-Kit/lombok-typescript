import 'reflect-metadata';
import { describe, expect, it } from 'vitest';
import { UtilityClass } from '../../legacy/index.js';
import { UtilityClass as UtilityClassS3 } from '../../stage3/index.js';

function makeClassContext(name: string): ClassDecoratorContext & { metadata: object } {
  const metadata: Record<PropertyKey, unknown> = {};
  return {
    kind: 'class',
    name,
    metadata,
    addInitializer: () => {},
  } as unknown as ClassDecoratorContext & { metadata: object };
}

describe('@UtilityClass (legacy)', () => {
  it('@UtilityClass rejects instantiation', () => {
    @UtilityClass
    class MathUtil {
      static add(a: number, b: number) {
        return a + b;
      }
    }
    expect(() => new MathUtil()).toThrow(/cannot be instantiated/);
    expect(MathUtil.add(1, 2)).toBe(3);
  });
});

describe('@UtilityClass (stage3)', () => {
  it('@UtilityClass rejects instantiation on stage3', () => {
    class Util {}
    const Wrapped = UtilityClassS3(Util, makeClassContext('Util')) as typeof Util;
    expect(() => new Wrapped()).toThrow(/cannot be instantiated/);
  });
});
