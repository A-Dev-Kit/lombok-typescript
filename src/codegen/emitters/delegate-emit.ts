import type { ClassInfo, FieldInfo } from '../types.js';
import { fieldHasDecorator, getDelegateMethods } from './decorator-queries.js';
import { present } from './text.js';
import type { CodegenEmitter } from './types.js';

interface DelegatedMethod {
  field: FieldInfo;
  method: string;
}

function delegatedMethods(info: ClassInfo): DelegatedMethod[] {
  return info.fields
    .filter((field) => fieldHasDecorator(field, 'Delegate'))
    .flatMap((field) => getDelegateMethods(field).map((method) => ({ field, method })));
}

export function emitDelegateFns(info: ClassInfo): string {
  return delegatedMethods(info)
    .map(({ field, method }) =>
      `
function ${info.name}_${method}(this: ${info.name}, ...args: unknown[]): unknown {
  const target = this.${field.name} as { ${method}: (...a: unknown[]) => unknown };
  return target.${method}(...args);
}`.trim(),
    )
    .join('\n\n');
}

export function emitDelegateApplyAssignments(info: ClassInfo): string[] {
  return delegatedMethods(info).map(
    ({ method }) => `prototype.${method} = ${info.name}_${method};`,
  );
}

/** `@Delegate` forwarding methods. */
export const delegateEmitter: CodegenEmitter = {
  name: 'delegate',
  declarations: (info) => present(emitDelegateFns(info)),
  applyStatements: emitDelegateApplyAssignments,
  interfaceMembers: (info) =>
    delegatedMethods(info).map(({ method }) => `${method}(...args: unknown[]): unknown;`),
};
