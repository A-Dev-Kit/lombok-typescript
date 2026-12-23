import type { ClassInfo } from '../types.js';
import { indent } from './text.js';
import { resolveTypeImports, type TypeImportRequest } from './type-imports.js';
import type { CodegenEmitter } from './types.js';

function renderClassSections(info: ClassInfo, emitters: readonly CodegenEmitter[]): string[] {
  const declarations = emitters.flatMap((e) => e.moduleDeclarations?.(info) ?? []);
  const members = emitters.flatMap((e) => e.interfaceMembers?.(info) ?? []);
  const iface =
    members.length > 0
      ? [[`interface ${info.name} {`, ...members.map((m) => indent(m, 2)), '}'].join('\n')]
      : [];
  return [...declarations, ...iface];
}

/**
 * Standalone augmentation file (no sibling `.ts`, so TypeScript loads it)
 * that merges generated members into the source module's classes.
 */
export function renderDeclarationShim(
  importPath: string,
  classes: readonly ClassInfo[],
  emitters: readonly CodegenEmitter[],
  typeImports?: Omit<TypeImportRequest, 'classes' | 'body' | 'alreadyImported'>,
): string {
  const sections = classes.flatMap((info) => renderClassSections(info, emitters));
  const body = sections.length > 0 ? indent(sections.join('\n\n'), 2) + '\n' : '';
  const resolved = typeImports
    ? resolveTypeImports({
        ...typeImports,
        classes,
        body,
        alreadyImported: new Set(),
        insideSourceModule: true,
      })
    : { fromSource: [], statements: [] };
  const imports = [
    ...(resolved.fromSource.length > 0
      ? [`import type { ${resolved.fromSource.join(', ')} } from '${importPath}';`]
      : []),
    ...resolved.statements,
  ];
  return [
    '// Auto-generated type augmentation by lombok-typescript.',
    '// Do not edit. Regenerate via `lombok-ts generate`.',
    '',
    ...imports,
    'export {};',
    '',
    `declare module '${importPath}' {`,
    `${body}}`,
    '',
  ].join('\n');
}
