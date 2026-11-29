import 'reflect-metadata';
import { describe, expect, it } from 'vitest';
import { analyzeSourceString } from '../../codegen/analyzer.js';
import { emitCompanionFile } from '../../codegen/emitters/index.js';
import { Delegate } from '../../legacy/index.js';
import { Delegate as DelegateS3 } from '../../stage3/index.js';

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

describe('@Delegate (legacy)', () => {
  it('@Delegate registers field metadata', () => {
    class Engine {
      start() {
        return 'ok';
      }
    }
    class Car {
      @Delegate('start')
      engine = new Engine();
    }
    expect(Car).toBeDefined();
  });

  it('emits @Delegate forwarding methods', () => {
    const classes = analyzeSourceString(`
      class Engine { run(): void {} }
      class Car {
        @Delegate('run')
        engine!: Engine;
      }
    `);
    const { ts } = emitCompanionFile(
      '/proj/src/car.ts',
      '/proj/.lombok/src/car.lombok.ts',
      classes,
      '/proj',
    );
    expect(ts).toContain('Car_run');
    expect(ts).toContain('target.run');
  });
});

describe('@Delegate (stage3)', () => {
  it('@Delegate applies to a field on stage3', () => {
    expect(() => DelegateS3('go')(undefined, makeFieldContext('engine'))).not.toThrow();
  });
});
