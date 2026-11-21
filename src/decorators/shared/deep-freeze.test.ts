import 'reflect-metadata';
import { describe, expect, it } from 'vitest';
import {
  deepFreezeInstance,
  deepFreezeValue,
  deepFreezeClassLegacy,
  deepFreezeClassStage3,
} from './deep-freeze.js';
import { legacyBackend } from '../../legacy/backend.js';
import { stage3Backend } from '../../stage3/backend.js';

describe('@DeepFreeze (runtime)', () => {
  it('freezes nested structures', () => {
    const obj = { a: { b: 1 }, c: [1, 2] };
    deepFreezeValue(obj);
    expect(() => {
      (obj.a as { b: number }).b = 2;
    }).toThrow();
    expect(() => {
      obj.c.push(3);
    }).toThrow();
  });

  it('deepFreezeInstance freezes own properties', () => {
    class Box {
      value = { n: 1 };
    }
    const box = new Box();
    deepFreezeInstance(box);
    expect(() => {
      (box.value as { n: number }).n = 2;
    }).toThrow();
  });

  it('skips non-plain objects like Date', () => {
    const date = new Date('2020-01-01');
    const frozen = deepFreezeValue(date);
    expect(frozen).toBe(date);
  });

  it('handles circular references without infinite recursion', () => {
    const obj: { self?: unknown } = {};
    obj.self = obj;
    expect(() => deepFreezeValue(obj)).not.toThrow();
    expect(Object.isFrozen(obj)).toBe(true);
  });

  it('freezes array-like objects that are not Array.isArray', () => {
    const arrayLike = Object.create(Array.prototype) as unknown[];
    arrayLike[0] = 1;
    const frozen = deepFreezeValue(arrayLike);
    expect(Object.isFrozen(frozen)).toBe(true);
  });
});

describe('@DeepFreeze (legacy adapter)', () => {
  it('deepFreezeClassLegacy returns frozen constructor', () => {
    class Cfg {
      n = { v: 1 };
    }
    const Frozen = deepFreezeClassLegacy(legacyBackend, Cfg);
    const cfg = new Frozen();
    expect(() => {
      (cfg.n as { v: number }).v = 2;
    }).toThrow();
  });
});

describe('@DeepFreeze (stage3 adapter)', () => {
  it('deepFreezeClassStage3 freezes instances', () => {
    class Cfg {
      n = 1;
    }
    const Frozen = deepFreezeClassStage3(stage3Backend, Cfg, {
      kind: 'class',
      name: 'Cfg',
      metadata: {},
      addInitializer: () => {},
    } as ClassDecoratorContext);
    const cfg = new Frozen();
    expect(() => {
      (cfg as { n: number }).n = 2;
    }).toThrow();
  });
});
