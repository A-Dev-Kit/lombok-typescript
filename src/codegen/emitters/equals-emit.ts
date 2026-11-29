import type { ClassInfo } from '../types.js';
import { hasClassDecorator } from './decorator-queries.js';
import { equalsFields, wantsEquals } from './field-selection.js';
import { present } from './text.js';
import type { CodegenEmitter } from './types.js';

function nullable(info: ClassInfo): string {
  return `${info.name} | null | undefined`;
}

export function emitEqualsFn(info: ClassInfo): string {
  if (!wantsEquals(info)) return '';

  const fields = equalsFields(info);
  const checks = fields.map((f) => `this.${f.name} === other.${f.name}`).join(' &&\n    ');

  return `
function ${info.name}_equals(this: ${info.name}, other: ${nullable(info)}): boolean {
  if (other === null || other === undefined) return false;
  if (!(other instanceof (this.constructor as typeof ${info.name}))) return false;
  return ${checks || 'true'};
}`.trim();
}

export function emitEqualsStaticFn(info: ClassInfo): string {
  if (!hasClassDecorator(info, 'Equals')) return '';

  return `
function ${info.name}_equalsStatic(a: ${nullable(info)}, b: ${nullable(info)}): boolean {
  if (a === b) return true;
  if (a === null || a === undefined || b === null || b === undefined) return false;
  return a.equals(b);
}`.trim();
}

function equalsApplyStatements(info: ClassInfo): string[] {
  return present(
    wantsEquals(info) ? `prototype.equals = ${info.name}_equals;` : undefined,
    hasClassDecorator(info, 'Equals')
      ? `(ctor as typeof ${info.name} & { equals(a: ${nullable(info)}, b: ${nullable(info)}): boolean }).equals = ${info.name}_equalsStatic;`
      : undefined,
  );
}

/** Instance `equals` (`@Equals`, `@Data`, `@Value`) plus the static `Class.equals(a, b)`. */
export const equalsEmitter: CodegenEmitter = {
  name: 'equals',
  declarations: (info) => present(emitEqualsFn(info), emitEqualsStaticFn(info)),
  applyStatements: equalsApplyStatements,
  interfaceMembers: (info) =>
    wantsEquals(info) ? [`equals(other: ${nullable(info)}): boolean;`] : [],
  moduleDeclarations: (info) =>
    hasClassDecorator(info, 'Equals')
      ? [
          `namespace ${info.name} {\n  export function equals(a: ${nullable(info)}, b: ${nullable(info)}): boolean;\n}`,
        ]
      : [],
};
