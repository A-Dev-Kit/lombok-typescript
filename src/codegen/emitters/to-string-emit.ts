import type { ClassInfo } from '../types.js';
import { visibleFields, wantsToString } from './field-selection.js';
import type { CodegenEmitter } from './types.js';

export function emitToStringFn(info: ClassInfo): string {
  if (!wantsToString(info)) return '';
  const parts = visibleFields(info)
    .map((f) => `${f.name}=\${String(this.${f.name})}`)
    .join(', ');
  return `
function ${info.name}_toString(this: ${info.name}): string {
  return \`${info.name}(${parts})\`;
}`.trim();
}

/** `toString()` for `@ToString`, `@Data` and `@Value`. */
export const toStringEmitter: CodegenEmitter = {
  name: 'toString',
  declarations: (info) => (wantsToString(info) ? [emitToStringFn(info)] : []),
  applyStatements: (info) =>
    wantsToString(info) ? [`prototype.toString = ${info.name}_toString;`] : [],
  interfaceMembers: (info) => (wantsToString(info) ? ['toString(): string;'] : []),
};
