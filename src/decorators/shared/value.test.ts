import 'reflect-metadata';
import { describe, expect, it } from 'vitest';
import { analyzeSourceString } from '../../codegen/analyzer.js';
import { emitCompanionFile } from '../../codegen/emitters/index.js';
import { Value } from '../../legacy/index.js';
import { Value as ValueS3 } from '../../stage3/index.js';

function makeClassContext(name: string): ClassDecoratorContext & { metadata: object } {
  const metadata: Record<PropertyKey, unknown> = {};
  return {
    kind: 'class',
    name,
    metadata,
    addInitializer: () => {},
  } as unknown as ClassDecoratorContext & { metadata: object };
}

describe('@Value (legacy)', () => {
  it('@Value @With @Equals apply without throwing', () => {
    @Value
    class Point {
      x!: number;
      y!: number;
    }
    expect(Point).toBeDefined();
  });

  it('emits Value with* equals and getters', () => {
    const classes = analyzeSourceString(`
      @Value
      class Point { x: number; y: number; }
    `);
    const { ts, dts } = emitCompanionFile(
      '/proj/src/point.ts',
      '/proj/.lombok/src/point.lombok.ts',
      classes,
      '/proj',
    );
    expect(ts).toContain('withX');
    expect(ts).toContain('_equals');
    expect(ts).toContain('getX');
    expect(ts).not.toContain('setX');
    expect(dts).toContain('withX');
  });
});

describe('@Value (stage3)', () => {
  it('@Value applies cleanly on stage3', () => {
    class Point {}
    ValueS3(Point, makeClassContext('Point'));
    expect(Point).toBeDefined();
  });
});
