import 'reflect-metadata';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { normalizeAccessorsOptions } from '../decorators/shared/accessors.js';
import {
  Serializable as SerializableLegacy,
  SerializableAlias as SerializableAliasLegacy,
  SerializableTransform as SerializableTransformLegacy,
} from '../legacy/index.js';
import {
  Serializable as SerializableS3,
  SerializableAlias as SerializableAliasS3,
  SerializableTransform as SerializableTransformS3,
} from '../stage3/index.js';
import { Deprecations, resetDeprecationWarnings, warnDeprecated } from './deprecation.js';

const transform = { serialize: (v: unknown) => v, deserialize: (v: unknown) => v };

describe('warnDeprecated', () => {
  let emitWarning: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    resetDeprecationWarnings();
    emitWarning = vi.spyOn(process, 'emitWarning').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it('emits a DeprecationWarning once per code', () => {
    warnDeprecated(Deprecations.ACCESSORS_FLUENT);
    warnDeprecated(Deprecations.ACCESSORS_FLUENT);
    expect(emitWarning).toHaveBeenCalledTimes(1);
    expect(emitWarning).toHaveBeenCalledWith(
      `[lombok-typescript] ${Deprecations.ACCESSORS_FLUENT.message}`,
      { type: 'DeprecationWarning', code: 'LOMBOK_TS_DEP001' },
    );
  });

  it('is silent when NODE_ENV is production', () => {
    vi.stubEnv('NODE_ENV', 'production');
    warnDeprecated(Deprecations.SERIALIZABLE_ALIAS);
    expect(emitWarning).not.toHaveBeenCalled();
  });

  it('falls back to console.warn without process.emitWarning', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const original = process.emitWarning;
    (process as { emitWarning?: unknown }).emitWarning = undefined;
    try {
      warnDeprecated(Deprecations.SERIALIZABLE_TRANSFORM);
    } finally {
      process.emitWarning = original;
    }
    expect(warn).toHaveBeenCalledWith(
      `[lombok-typescript] ${Deprecations.SERIALIZABLE_TRANSFORM.message}`,
    );
  });

  it('uses unique codes', () => {
    const codes = Object.values(Deprecations).map((d) => d.code);
    expect(new Set(codes).size).toBe(codes.length);
  });

  it('warns for @Accessors({ fluent }) but not { chain }', () => {
    expect(normalizeAccessorsOptions({ chain: true }).chain).toBe(true);
    expect(emitWarning).not.toHaveBeenCalled();
    expect(normalizeAccessorsOptions({ fluent: true }).chain).toBe(true);
    expect(emitWarning).toHaveBeenCalledWith(expect.any(String), {
      type: 'DeprecationWarning',
      code: Deprecations.ACCESSORS_FLUENT.code,
    });
  });

  it.each([
    ['legacy', SerializableLegacy, SerializableAliasLegacy, SerializableTransformLegacy],
    ['stage3', SerializableS3, SerializableAliasS3, SerializableTransformS3],
  ] as const)(
    'warns for top-level SerializableAlias/Transform but not Serializable.* (%s)',
    (_backend, Serializable, SerializableAlias, SerializableTransform) => {
      Serializable.Alias('a');
      Serializable.Transform(transform);
      expect(emitWarning).not.toHaveBeenCalled();

      SerializableAlias('a');
      SerializableTransform(transform);
      const codes = emitWarning.mock.calls.map(
        (call: unknown[]) => (call[1] as { code: string }).code,
      );
      expect(codes).toEqual([
        Deprecations.SERIALIZABLE_ALIAS.code,
        Deprecations.SERIALIZABLE_TRANSFORM.code,
      ]);
    },
  );
});
