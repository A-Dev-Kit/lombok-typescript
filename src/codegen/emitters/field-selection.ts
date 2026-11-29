import type { ClassInfo, FieldInfo } from '../types.js';
import { capitalize, singularize } from './naming.js';
import {
  hasClassDecorator,
  fieldHasDecorator,
  fieldHasBuilderDefault,
  fieldHasSingular,
  singularNameArg,
  getFieldDefaultsOptions,
} from './decorator-queries.js';

/** Strip redundant `| undefined` from optional field types (ts-morph 28+ / TS 6). */
export function formatFieldTypeForEmit(type: string, isOptional: boolean): string {
  if (!isOptional) {
    return type;
  }
  return type.replace(/\s*\|\s*undefined$/u, '');
}

/** Element type of an array field (`string[]` -> `string`), or null when not an array. */
export function arrayElementType(type: string): string | null {
  const inner = type.trim().replace(/^readonly\s+/u, '');
  const element = /^(.+)\[\]$/u.exec(inner)?.[1];
  return element === undefined ? null : element.trim();
}

export interface SingularField {
  /** Array element type, e.g. `string` for `roles: string[]`. */
  element: string;
  /** Add-one method name, e.g. `role`. */
  adder: string;
  /** Clear method name, e.g. `clearRoles`. */
  clearName: string;
}

/** Resolve and validate every `@Singular` array field on a `@Builder` class. */
export function resolveSingularFields(info: ClassInfo): Map<string, SingularField> {
  const result = new Map<string, SingularField>();
  for (const field of info.fields) {
    if (!fieldHasSingular(field)) continue;
    const where = `@Singular on ${info.name}.${field.name}`;
    if (fieldHasBuilderDefault(field)) {
      throw new Error(`${where}: cannot combine @Singular with @BuilderDefault`);
    }
    const element = arrayElementType(field.type);
    if (!element) {
      throw new Error(`${where}: requires an array field type (T[]), got '${field.type}'`);
    }
    const adder = singularNameArg(field) ?? singularize(field.name);
    if (!adder) {
      throw new Error(
        `${where}: cannot derive a singular name from '${field.name}'; pass one, e.g. @Singular('item')`,
      );
    }
    if (adder === field.name) {
      throw new Error(
        `${where}: the singular name matches the field name; pass a distinct name via @Singular('...')`,
      );
    }
    result.set(field.name, { element, adder, clearName: `clear${capitalize(field.name)}` });
  }
  return result;
}

export function fieldExcludesToString(field: FieldInfo): boolean {
  return field.decorators.some(
    (d) => d.name === 'ToStringExclude' || d.name === 'ToString.Exclude',
  );
}

export function fieldExcludesEquals(field: FieldInfo): boolean {
  return field.decorators.some((d) => d.name === 'EqualsExclude' || d.name === 'Equals.Exclude');
}

export function visibleFields(info: ClassInfo): FieldInfo[] {
  if (
    hasClassDecorator(info, 'ToString') ||
    hasClassDecorator(info, 'Data') ||
    hasClassDecorator(info, 'Value')
  ) {
    return info.fields.filter((f) => !fieldExcludesToString(f));
  }
  return info.fields;
}

export function equalsFields(info: ClassInfo): FieldInfo[] {
  return info.fields.filter((f) => !fieldExcludesEquals(f));
}

export function hasDataOrValue(info: ClassInfo): boolean {
  return hasClassDecorator(info, 'Data') || hasClassDecorator(info, 'Value');
}

export function wantsWithMethods(info: ClassInfo, field: FieldInfo): boolean {
  return (
    hasClassDecorator(info, 'Value') ||
    hasClassDecorator(info, 'With') ||
    fieldHasDecorator(field, 'With')
  );
}

export function wantsGetter(info: ClassInfo, field: FieldInfo): boolean {
  return hasDataOrValue(info) || fieldHasDecorator(field, 'Getter');
}

export function wantsSetter(info: ClassInfo, field: FieldInfo): boolean {
  if (hasClassDecorator(info, 'Value')) return false;
  if (hasClassDecorator(info, 'Data')) return !effectiveReadonly(info, field);
  return fieldHasDecorator(field, 'Setter');
}

export function wantsEquals(info: ClassInfo): boolean {
  return (
    hasClassDecorator(info, 'Data') ||
    hasClassDecorator(info, 'Value') ||
    hasClassDecorator(info, 'Equals')
  );
}

export function wantsToString(info: ClassInfo): boolean {
  return (
    hasClassDecorator(info, 'ToString') ||
    hasClassDecorator(info, 'Data') ||
    hasClassDecorator(info, 'Value')
  );
}

export function effectiveReadonly(info: ClassInfo, field: FieldInfo): boolean {
  if (field.isReadonly) return true;
  const defaults = getFieldDefaultsOptions(info);
  return defaults?.makeFinal === true;
}
