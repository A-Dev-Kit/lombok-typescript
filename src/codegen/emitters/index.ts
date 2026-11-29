import { dirname } from 'node:path';
import {
  validateAllClassCompositions,
  type CompositionRule,
} from '../../decorators/shared/composition.js';
import { DEFAULT_PACKAGE_NAME } from '../types.js';
import type { ClassInfo } from '../types.js';
import { renderCompanion } from './companion.js';
import { renderDeclarationShim } from './declaration-shim.js';
import { toImportPath } from './imports.js';
import { BUILTIN_EMITTERS } from './registry.js';
import type { CodegenEmitter } from './types.js';

export { BUILTIN_EMITTERS, EmitterRegistry } from './registry.js';
export type { CodegenEmitter, EmitContext } from './types.js';

export interface EmitCompanionOptions {
  /** Package the companion imports runtime helpers from. */
  packageName?: string;
  /** Emitters in output order. Default {@link BUILTIN_EMITTERS}. */
  emitters?: readonly CodegenEmitter[];
  /** Composition rules checked on top of the built-in ones. */
  compositionRules?: readonly CompositionRule[];
}

/**
 * Render the companion `.lombok.ts` and its `.lombok.augment.d.ts` shim for
 * one source file. Each emitter contributes its part in registry order.
 */
export function emitCompanionFile(
  sourcePath: string,
  companionOutputPath: string,
  classes: readonly ClassInfo[],
  cwd: string,
  {
    packageName = DEFAULT_PACKAGE_NAME,
    emitters = BUILTIN_EMITTERS,
    compositionRules = [],
  }: EmitCompanionOptions = {},
): { ts: string; dts: string } {
  validateAllClassCompositions(classes, compositionRules);

  const importPath = toImportPath(sourcePath, dirname(companionOutputPath));
  return {
    ts: renderCompanion(sourcePath, importPath, classes, cwd, emitters, { packageName }),
    dts: renderDeclarationShim(importPath, classes, emitters),
  };
}
