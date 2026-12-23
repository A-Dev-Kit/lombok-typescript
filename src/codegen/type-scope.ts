import { Node, type SourceFile } from 'ts-morph';

/** How a top-level name in a source file got there, and so how a companion can import it. */
export type ScopeBinding =
  | { readonly kind: 'named'; readonly module: string; readonly imported: string }
  | { readonly kind: 'default'; readonly module: string }
  | { readonly kind: 'namespace'; readonly module: string }
  | { readonly kind: 'export'; readonly exported: string }
  | { readonly kind: 'local' };

/** Top-level names of one source file, keyed by their local name. */
export interface TypeScope {
  readonly sourcePath: string;
  readonly bindings: ReadonlyMap<string, ScopeBinding>;
}

/**
 * Record every imported name and every top-level declaration of `sourceFile`.
 * Field and method types are printed with these local names, so the companion
 * needs the same bindings to compile.
 */
export function analyzeTypeScope(sourceFile: SourceFile): TypeScope {
  const bindings = new Map<string, ScopeBinding>();

  for (const decl of sourceFile.getImportDeclarations()) {
    const module = decl.getModuleSpecifierValue();
    const defaultImport = decl.getDefaultImport();
    if (defaultImport) bindings.set(defaultImport.getText(), { kind: 'default', module });
    const namespaceImport = decl.getNamespaceImport();
    if (namespaceImport) bindings.set(namespaceImport.getText(), { kind: 'namespace', module });
    for (const named of decl.getNamedImports()) {
      const local = named.getAliasNode()?.getText() ?? named.getName();
      bindings.set(local, { kind: 'named', module, imported: named.getName() });
    }
  }

  for (const name of localDeclarationNames(sourceFile)) {
    bindings.set(name, { kind: 'local' });
  }
  for (const [exported, declarations] of sourceFile.getExportedDeclarations()) {
    for (const decl of declarations) {
      if (decl.getSourceFile() !== sourceFile || !Node.hasName(decl)) continue;
      const local = decl.getName();
      if (local !== undefined) bindings.set(local, { kind: 'export', exported });
    }
  }

  return { sourcePath: sourceFile.getFilePath(), bindings };
}

function localDeclarationNames(sourceFile: SourceFile): string[] {
  return [
    ...sourceFile.getInterfaces(),
    ...sourceFile.getTypeAliases(),
    ...sourceFile.getEnums(),
    ...sourceFile.getClasses(),
    ...sourceFile.getModules(),
  ].flatMap((decl) => {
    const name = decl.getName();
    return name === undefined ? [] : [name];
  });
}
