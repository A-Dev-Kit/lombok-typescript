/**
 * Compiled Stage 3 decorators only receive a `context.metadata` object when
 * `Symbol.metadata` exists, and Node does not ship it yet. Install the
 * well-known symbol (the same shim TypeScript recommends) so every Stage 3
 * decorator gets per-class metadata storage.
 *
 * This module must be evaluated before any decorated class, which holds
 * because every Stage 3 decorator imports the backend that imports it.
 */
export function installSymbolMetadata(symbolCtor: { metadata?: symbol }): symbol {
  symbolCtor.metadata ??= Symbol.for('Symbol.metadata');
  return symbolCtor.metadata;
}

installSymbolMetadata(Symbol as { metadata?: symbol });
