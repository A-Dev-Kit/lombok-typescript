import { abstractFactoryEmitter } from './abstract-factory-emit.js';
import { accessorsEmitter } from './accessors-emit.js';
import { allArgsConstructorEmitter } from './all-args-constructor-emit.js';
import { builderEmitter } from './builder-emit.js';
import { delegateEmitter } from './delegate-emit.js';
import { equalsEmitter } from './equals-emit.js';
import { noArgsConstructorEmitter } from './no-args-constructor-emit.js';
import { requiredArgsConstructorEmitter } from './required-args-constructor-emit.js';
import { runtimeShimsEmitter } from './runtime-shims-emit.js';
import { serializableEmitter } from './serializable-emit.js';
import { templateMethodEmitter } from './template-method-emit.js';
import { toStringEmitter } from './to-string-emit.js';
import type { CodegenEmitter } from './types.js';
import { visitableEmitter } from './visitor-emit.js';
import { withEmitter } from './with-emit.js';

/** Built-in emitters in output order. */
export const BUILTIN_EMITTERS: readonly CodegenEmitter[] = [
  builderEmitter,
  accessorsEmitter,
  withEmitter,
  equalsEmitter,
  toStringEmitter,
  delegateEmitter,
  templateMethodEmitter,
  visitableEmitter,
  abstractFactoryEmitter,
  serializableEmitter,
  allArgsConstructorEmitter,
  noArgsConstructorEmitter,
  requiredArgsConstructorEmitter,
  runtimeShimsEmitter,
];

/** Ordered, name-unique set of emitters. Built-ins come first unless replaced. */
export class EmitterRegistry {
  readonly #emitters: CodegenEmitter[] = [];

  constructor(emitters: Iterable<CodegenEmitter> = BUILTIN_EMITTERS) {
    for (const emitter of emitters) this.register(emitter);
  }

  /** Append an emitter; its output follows every emitter registered before it. */
  register(emitter: CodegenEmitter): this {
    if (this.has(emitter.name)) {
      throw new Error(`Codegen emitter "${emitter.name}" is already registered.`);
    }
    this.#emitters.push(emitter);
    return this;
  }

  has(name: string): boolean {
    return this.#emitters.some((emitter) => emitter.name === name);
  }

  list(): readonly CodegenEmitter[] {
    return [...this.#emitters];
  }
}
