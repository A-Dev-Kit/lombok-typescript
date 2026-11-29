import 'reflect-metadata';
import { describe, expect, it } from 'vitest';
import { Visitable, Visitor, getVisitableRegistry } from '../../legacy/index.js';
import { Visitable as VisitableS3, Visitor as VisitorS3 } from '../../stage3/index.js';

function makeClassContext(name: string): ClassDecoratorContext & { metadata: object } {
  const metadata: Record<PropertyKey, unknown> = {};
  return {
    kind: 'class',
    name,
    metadata,
    addInitializer: () => {},
  } as unknown as ClassDecoratorContext & { metadata: object };
}

describe('@Visitor / @Visitable (legacy)', () => {
  it('registers visitable classes', () => {
    @Visitable
    class Circle {
      radius = 1;
    }
    expect(getVisitableRegistry().get('Circle')).toBe(Circle);
  });

  it('Visitor marker stores metadata', () => {
    @Visitor({ visitMethods: { Circle: 'visitCircle' } })
    class AreaVisitor {
      visitCircle(c: { radius: number }) {
        return Math.PI * c.radius ** 2;
      }
    }
    expect(AreaVisitor).toBeDefined();
  });

  it('rejects invalid visitMethods map', () => {
    expect(() => {
      // @ts-expect-error invalid options
      @Visitor({})
      class _Bad {}
      void _Bad;
    }).toThrow(/visitMethods/);
  });
});

describe('@Visitor / @Visitable (stage3)', () => {
  it('@Visitable registers on stage3', () => {
    class Square {
      side = 2;
    }
    VisitableS3(Square, makeClassContext('Square'));
    expect(getVisitableRegistry().get('Square')).toBe(Square);
  });

  it('@Visitor on stage3', () => {
    class V {
      visitCircle() {
        return 1;
      }
    }
    VisitorS3({ visitMethods: { Circle: 'visitCircle' } })(V, makeClassContext('V'));
    expect(new V().visitCircle()).toBe(1);
  });

  it('@Visitor rejects invalid visitMethods on stage3', () => {
    class V {}
    expect(() => {
      // @ts-expect-error invalid options
      VisitorS3({})(V, makeClassContext('V'));
    }).toThrow(/visitMethods/);
  });
});
