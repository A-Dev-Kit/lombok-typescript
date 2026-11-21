import 'reflect-metadata';
import { describe, expect, it } from 'vitest';
import { With } from '../../legacy/index.js';
import { With as WithS3 } from '../../stage3/index.js';

function makeClassContext(name: string): ClassDecoratorContext & { metadata: object } {
  const metadata: Record<PropertyKey, unknown> = {};
  return {
    kind: 'class',
    name,
    metadata,
    addInitializer: () => {},
  } as unknown as ClassDecoratorContext & { metadata: object };
}

describe('@With (legacy)', () => {
  it('@With works at class and field level', () => {
    @With()
    class A {
      x!: number;
    }
    class B {
      @With()
      y!: number;
    }
    expect(A).toBeDefined();
    expect(B).toBeDefined();
  });
});

describe('@With (stage3)', () => {
  it('@With applies cleanly on stage3', () => {
    class Point {}
    WithS3()(Point, makeClassContext('Point'));
    expect(Point).toBeDefined();
  });
});
