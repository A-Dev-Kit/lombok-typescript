import type { ClassInfo, FieldInfo } from '../types.js';
import { getterName, setterName } from './naming.js';
import { hasChainedAccessors } from './decorator-queries.js';
import { wantsGetter, wantsSetter } from './field-selection.js';
import { present } from './text.js';
import type { CodegenEmitter } from './types.js';

function setterReturnType(info: ClassInfo): string {
  return hasChainedAccessors(info) ? info.name : 'void';
}

function emitGetterFn(info: ClassInfo, field: FieldInfo): string {
  const g = getterName(field.name);
  return `
function ${info.name}_${g}(this: ${info.name}): ${field.type} {
  return this.${field.name};
}`.trim();
}

function emitSetterFn(info: ClassInfo, field: FieldInfo): string {
  const s = setterName(field.name);
  const ret = hasChainedAccessors(info) ? `return this;` : '';
  return `
function ${info.name}_${s}(this: ${info.name}, value: ${field.type}): ${setterReturnType(info)} {
  this.${field.name} = value;
  ${ret}
}`.trim();
}

export function emitAccessorFns(info: ClassInfo): string {
  const fns: string[] = [];
  for (const field of info.fields) {
    if (wantsGetter(info, field)) {
      fns.push(emitGetterFn(info, field));
    }
    if (wantsSetter(info, field)) {
      fns.push(emitSetterFn(info, field));
    }
  }
  return fns.join('\n\n');
}

export function emitAccessorApplyAssignments(info: ClassInfo): string[] {
  const assignments: string[] = [];
  for (const field of info.fields) {
    if (wantsGetter(info, field)) {
      assignments.push(
        `prototype.${getterName(field.name)} = ${info.name}_${getterName(field.name)};`,
      );
    }
    if (wantsSetter(info, field)) {
      assignments.push(
        `prototype.${setterName(field.name)} = ${info.name}_${setterName(field.name)};`,
      );
    }
  }
  return assignments;
}

function accessorInterfaceMembers(info: ClassInfo): string[] {
  return info.fields.flatMap((f) => [
    ...(wantsGetter(info, f) ? [`${getterName(f.name)}(): ${f.type};`] : []),
    ...(wantsSetter(info, f)
      ? [`${setterName(f.name)}(value: ${f.type}): ${setterReturnType(info)};`]
      : []),
  ]);
}

/** `@Getter`, `@Setter`, and the accessors implied by `@Data` / `@Value`. */
export const accessorsEmitter: CodegenEmitter = {
  name: 'accessors',
  declarations: (info) => present(emitAccessorFns(info)),
  applyStatements: emitAccessorApplyAssignments,
  interfaceMembers: accessorInterfaceMembers,
};
