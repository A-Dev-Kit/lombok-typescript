import type { ClassInfo, FieldInfo } from '../types.js';
import { withMethodName } from './naming.js';
import { wantsWithMethods } from './field-selection.js';
import { present } from './text.js';
import type { CodegenEmitter } from './types.js';

function emitSingleWithFn(info: ClassInfo, field: FieldInfo): string {
  const method = withMethodName(field.name);
  return `
function ${info.name}_${method}(this: ${info.name}, value: ${field.type}): ${info.name} {
  const copy = Object.create(Object.getPrototypeOf(this)) as ${info.name};
  Object.assign(copy, this);
  copy.${field.name} = value;
  return copy;
}`.trim();
}

function withFields(info: ClassInfo): FieldInfo[] {
  return info.fields.filter((f) => wantsWithMethods(info, f));
}

export function emitWithFns(info: ClassInfo): string {
  return withFields(info)
    .map((f) => emitSingleWithFn(info, f))
    .join('\n\n');
}

/** `@With` (class or field) and the copy-on-write methods implied by `@Value`. */
export const withEmitter: CodegenEmitter = {
  name: 'with',
  declarations: (info) => present(emitWithFns(info)),
  applyStatements: (info) =>
    withFields(info).map(
      (f) => `prototype.${withMethodName(f.name)} = ${info.name}_${withMethodName(f.name)};`,
    ),
  interfaceMembers: (info) =>
    withFields(info).map((f) => `${withMethodName(f.name)}(value: ${f.type}): ${info.name};`),
};
