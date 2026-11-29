import type { ClassInfo } from '../types.js';

/** Settings shared by every emitter while rendering one companion file. */
export interface EmitContext {
  /** Package specifier that runtime helpers are imported from. */
  readonly packageName: string;
}

/**
 * One cohesive unit of code generation, usually one decorator.
 *
 * Every hook is optional and returns an empty list when the class does not
 * use the emitter. Returned text is unindented; the renderers handle layout.
 * Emitters run in registry order, which fixes the order of the output.
 */
export interface CodegenEmitter {
  /** Unique name, used to reject duplicate registrations. */
  readonly name: string;

  /** Top-level blocks (functions, classes) in the companion `.lombok.ts`. */
  declarations?(info: ClassInfo): readonly string[];

  /** Statements inside `apply<Class>Generated(ctor)`; `ctor` and `prototype` are in scope. */
  applyStatements?(info: ClassInfo): readonly string[];

  /** Members merged into `interface <Class>` in the `.lombok.augment.d.ts` shim. */
  interfaceMembers?(info: ClassInfo): readonly string[];

  /** Other blocks inside the shim's `declare module`, such as namespaces. */
  moduleDeclarations?(info: ClassInfo): readonly string[];

  /** Names the companion imports as types from the source module. */
  sourceTypeImports?(info: ClassInfo): readonly string[];

  /** Complete import statements for runtime helpers the declarations use. */
  imports?(info: ClassInfo, context: EmitContext): readonly string[];
}
