import 'reflect-metadata';
import { describe, expect, it } from 'vitest';
import { Composite } from '../../legacy/index.js';
import { Composite as CompositeS3 } from '../../stage3/index.js';

function makeClassContext(name: string): ClassDecoratorContext & { metadata: object } {
  const metadata: Record<PropertyKey, unknown> = {};
  return {
    kind: 'class',
    name,
    metadata,
    addInitializer: () => {},
  } as unknown as ClassDecoratorContext & { metadata: object };
}

describe('@Composite (legacy)', () => {
  it('adds, removes, and traverses children', () => {
    @Composite
    class Node {
      name = '';
    }

    type CompositeNode = InstanceType<typeof Node> & {
      add(child: object): void;
      remove(child: object): void;
      getChild(index: number): object;
      getChildren(): readonly object[];
      traverse(callback: (node: object) => void): void;
      [Symbol.iterator](): IterableIterator<object>;
    };

    const root = new Node() as CompositeNode;
    const child = new Node() as CompositeNode;
    root.add(child);
    expect(root.getChildren()).toHaveLength(1);
    expect(root.getChild(0)).toBe(child);
    expect([...root]).toEqual([child]);

    const visited: object[] = [];
    root.traverse((node) => visited.push(node));
    expect(visited).toEqual([root, child]);

    root.remove(child);
    expect(root.getChildren()).toHaveLength(0);
  });

  it('throws on invalid child index', () => {
    @Composite
    class Node {}
    const node = new Node() as InstanceType<typeof Node> & {
      getChild(index: number): object;
    };
    expect(() => node.getChild(0)).toThrow(/no child at index/);
  });
});

describe('@Composite (stage3)', () => {
  it('@Composite tree API on stage3', () => {
    class Node {
      name = '';
    }
    type CompositeNode = InstanceType<typeof Node> & {
      add(child: object): void;
      getChildren(): readonly object[];
    };
    const Wrapped = CompositeS3(Node, makeClassContext('Node')) as new () => CompositeNode;
    const root = new Wrapped();
    const child = new Wrapped();
    root.add(child);
    expect(root.getChildren()).toHaveLength(1);
  });
});
