import { dirname, relative, resolve } from 'node:path';
import type { TypeScope } from '../type-scope.js';
import type { ClassInfo } from '../types.js';
import { unique } from './text.js';

const QUOTED = /'(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"|`(?:[^`\\]|\\.)*`/gu;
const IDENTIFIER = /(?<![\w$.])[A-Za-z_$][\w$]*(?![\w$])/gu;
const IMPORT_CLAUSE =
  /^import\s+(?:type\s+)?(?:\*\s+as\s+([\w$]+)|([\w$]+)?\s*,?\s*(?:\{([^}]*)\})?)\s+from\b/u;

/** Identifiers in code or type text, skipping string contents and names after a dot. */
export function identifiersIn(text: string): Set<string> {
  return new Set(text.replace(QUOTED, '""').match(IDENTIFIER) ?? []);
}

/** Local names bound by one import statement. */
export function importedNames(statement: string): string[] {
  const match = IMPORT_CLAUSE.exec(statement.trim());
  if (!match) return [];
  const [, namespace, defaultName, named] = match;
  const namedLocals = (named ?? '')
    .split(',')
    .map((part) => part.trim().replace(/^type\s+/u, ''))
    .filter(Boolean)
    .map((part) => part.split(/\s+as\s+/u).pop() ?? part);
  return [namespace, defaultName, ...namedLocals].filter((n): n is string => Boolean(n));
}

export interface TypeImportRequest {
  /** Classes whose generated code is in the companion. */
  readonly classes: readonly ClassInfo[];
  /** Rendered companion body; only names it mentions are imported. */
  readonly body: string;
  readonly scope: TypeScope;
  readonly companionDir: string;
  /** Names the companion already binds through other imports. */
  readonly alreadyImported: ReadonlySet<string>;
  /** Project root, for error messages. */
  readonly cwd: string;
  /**
   * The body sits inside `declare module '<source>'`, where the source
   * module's exports already resolve under their exported names.
   */
  readonly insideSourceModule?: boolean;
}

export interface TypeImports {
  /** Entries for the `import type { … }` line from the source module. */
  readonly fromSource: readonly string[];
  /** Complete `import type` statements for names the source file imports. */
  readonly statements: readonly string[];
}

/**
 * Work out the type imports a companion needs. Field and method types are
 * printed with the source file's local names, so each one the companion uses
 * is imported the same way the source file binds it: re-exported names come
 * from the source module, imported names from the same module specifier, with
 * relative specifiers rewritten for the companion's directory.
 */
export function resolveTypeImports(request: TypeImportRequest): TypeImports {
  const { scope, alreadyImported } = request;
  const used = identifiersIn(request.body);
  const candidates = unique(
    request.classes.flatMap(typeTexts).flatMap((text) => [...identifiersIn(text)]),
  ).filter((name) => used.has(name) && !alreadyImported.has(name));

  const fromSource: string[] = [];
  const statements: string[] = [];
  const namedByModule = new Map<string, string[]>();

  for (const name of candidates) {
    const binding = scope.bindings.get(name);
    if (!binding) continue;
    if (request.insideSourceModule && binding.kind === 'export' && binding.exported === name) {
      continue;
    }
    switch (binding.kind) {
      case 'export':
        fromSource.push(aliased(binding.exported, name));
        break;
      case 'local':
        throw new Error(
          `Type "${name}" is declared in ${displayPath(scope.sourcePath, request.cwd)} but not ` +
            'exported, so the generated companion cannot import it. Export it from that file.',
        );
      case 'named': {
        const module = companionSpecifier(binding.module, scope, request.companionDir);
        namedByModule.set(module, [
          ...(namedByModule.get(module) ?? []),
          aliased(binding.imported, name),
        ]);
        break;
      }
      case 'default':
        statements.push(
          `import type ${name} from '${companionSpecifier(binding.module, scope, request.companionDir)}';`,
        );
        break;
      case 'namespace':
        statements.push(
          `import type * as ${name} from '${companionSpecifier(binding.module, scope, request.companionDir)}';`,
        );
        break;
    }
  }

  for (const [module, names] of namedByModule) {
    statements.push(`import type { ${names.join(', ')} } from '${module}';`);
  }
  return { fromSource, statements };
}

function typeTexts(info: ClassInfo): string[] {
  return [
    ...info.fields.map((field) => field.type),
    ...info.methods.flatMap((method) => [
      method.returnType,
      ...method.parameters.map((param) => param.type),
    ]),
  ];
}

function aliased(imported: string, local: string): string {
  return imported === local ? local : `${imported} as ${local}`;
}

/** Module specifier as seen from the companion; relative ones are re-rooted. */
function companionSpecifier(specifier: string, scope: TypeScope, companionDir: string): string {
  if (!specifier.startsWith('.')) return specifier;
  const target = resolve(dirname(scope.sourcePath), specifier);
  const rel = relative(companionDir, target).replace(/\\/g, '/');
  return rel.startsWith('.') ? rel : `./${rel}`;
}

function displayPath(path: string, cwd: string): string {
  return relative(cwd, path).replace(/\\/g, '/');
}
