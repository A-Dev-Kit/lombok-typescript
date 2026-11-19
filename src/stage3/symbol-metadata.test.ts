import { describe, expect, it } from 'vitest';
import { stage3Backend } from './backend.js';
import { installSymbolMetadata } from './symbol-metadata.js';

describe('Symbol.metadata shim', () => {
  it('is installed once the Stage 3 backend loads', () => {
    expect(stage3Backend.kind).toBe('stage3');
    expect(typeof Symbol.metadata).toBe('symbol');
  });

  it('installs the registered symbol when the runtime has none', () => {
    const runtime: { metadata?: symbol } = {};
    expect(installSymbolMetadata(runtime)).toBe(Symbol.for('Symbol.metadata'));
    expect(runtime.metadata).toBe(Symbol.for('Symbol.metadata'));
  });

  it('keeps a native Symbol.metadata untouched', () => {
    const native = Symbol('native metadata');
    const runtime = { metadata: native };
    expect(installSymbolMetadata(runtime)).toBe(native);
    expect(runtime.metadata).toBe(native);
  });
});
