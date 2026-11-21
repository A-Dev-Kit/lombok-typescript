import { relative } from 'node:path';
import type { ClassInfo, DecoratorInfo } from '../types.js';
import {
  getValidateDecorator,
  fieldsWithValidate,
  needsBuilderValidation,
} from './decorator-queries.js';

/** ESM import path from `fromDir` to `sourcePath` (NodeNext requires a `.js` extension). */
export function toImportPath(sourcePath: string, fromDir: string): string {
  let rel = relative(fromDir, sourcePath).replace(/\\/g, '/');
  if (!rel.startsWith('.')) rel = './' + rel;
  return rel.replace(/\.tsx?$/u, '.js');
}

function validateSchemaText(decorators: DecoratorInfo[]): string {
  return String(getValidateDecorator(decorators)?.arguments[0] ?? '');
}

export function needsZodImport(classes: readonly ClassInfo[]): boolean {
  return classes.some((info) => {
    if (!needsBuilderValidation(info)) return false;
    if (validateSchemaText(info.decorators).includes('z.')) return true;
    return fieldsWithValidate(info).some((f) => validateSchemaText(f.decorators).includes('z.'));
  });
}
