import type { ClassInfo } from '../types.js';
import { hasClassDecorator } from './decorator-queries.js';
import type { CodegenEmitter } from './types.js';

/**
 * Decorators that add members at runtime and only need types in the shim.
 * Order here is the order members appear in `interface <Class>`.
 */
const RUNTIME_MEMBER_SHIMS: readonly {
  decorators: readonly string[];
  members: (info: ClassInfo) => readonly string[];
}[] = [
  { decorators: ['State'], members: () => ['readonly state: string;'] },
  {
    decorators: ['Memento'],
    members: () => ['save(): unknown;', 'restore(snapshot: unknown): void;'],
  },
  {
    decorators: ['Observable', 'Observer'],
    members: () => [
      'subscribe(key: string | symbol, listener: (next: unknown, prev: unknown) => void): () => void;',
    ],
  },
  { decorators: ['ChainOfResponsibility'], members: () => ['handle(context: unknown): boolean;'] },
  { decorators: ['Iterable'], members: () => ['[Symbol.iterator](): IterableIterator<unknown>;'] },
  {
    decorators: ['Composite'],
    members: () => [
      'add(child: object): void;',
      'remove(child: object): void;',
      'getChild(index: number): object;',
      'getChildren(): readonly object[];',
      'traverse(callback: (node: object) => void): void;',
      '[Symbol.iterator](): IterableIterator<object>;',
    ],
  },
  {
    decorators: ['Wraps'],
    members: (info) => {
      const inner = info.decorators.find((d) => d.name === 'Wraps')?.arguments[0];
      return [`inner: ${inner ? String(inner) : 'unknown'};`];
    },
  },
];

/** Interface members for runtime-only decorators such as `@State` and `@Composite`. */
export const runtimeShimsEmitter: CodegenEmitter = {
  name: 'runtimeShims',
  interfaceMembers: (info) =>
    RUNTIME_MEMBER_SHIMS.filter((shim) =>
      shim.decorators.some((name) => hasClassDecorator(info, name)),
    ).flatMap((shim) => shim.members(info)),
};
