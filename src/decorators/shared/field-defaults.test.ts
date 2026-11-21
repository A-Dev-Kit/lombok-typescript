import 'reflect-metadata';
import { describe, expect, it } from 'vitest';
import { FieldDefaults } from '../../legacy/index.js';
import { legacyBackend } from '../../legacy/backend.js';
import { MetadataKeys } from '../../core/metadata-keys.js';
import { FieldDefaults as FieldDefaultsS3 } from '../../stage3/index.js';
import { stage3Backend } from '../../stage3/backend.js';

function makeClassContext(name: string): ClassDecoratorContext & { metadata: object } {
  const metadata: Record<PropertyKey, unknown> = {};
  return {
    kind: 'class',
    name,
    metadata,
    addInitializer: () => {},
  } as unknown as ClassDecoratorContext & { metadata: object };
}

describe('@FieldDefaults (legacy)', () => {
  it('@FieldDefaults sets metadata', () => {
    @FieldDefaults({ makeFinal: true })
    class Row {
      id!: string;
    }
    expect(legacyBackend.metadata.get(MetadataKeys.FIELD_DEFAULTS, Row)).toEqual({
      level: 'public',
      makeFinal: true,
    });
  });
});

describe('@FieldDefaults (stage3)', () => {
  it('@FieldDefaults sets metadata on stage3', () => {
    class Row {}
    const rowCtx = makeClassContext('Row');
    FieldDefaultsS3({ makeFinal: true })(Row, rowCtx);
    expect(
      stage3Backend.metadata.get(MetadataKeys.FIELD_DEFAULTS, rowCtx.metadata as object),
    ).toBeTruthy();
  });
});
