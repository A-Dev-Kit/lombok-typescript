import 'reflect-metadata';
import { describe, expect, it } from 'vitest';
import { RequiredArgsConstructor } from '../../legacy/index.js';
import { RequiredArgsConstructor as RequiredArgsConstructorS3 } from '../../stage3/index.js';
import { legacyBackend } from '../../legacy/backend.js';
import { stage3Backend } from '../../stage3/backend.js';
import { MetadataKeys } from '../../core/metadata-keys.js';
import {
  DEFAULT_REQUIRED_ARGS_STATIC_NAME,
  type RequiredArgsConstructorMetadata,
} from './required-args-constructor.js';

function makeClassContext(name: string): ClassDecoratorContext & { metadata: object } {
  const metadata: Record<PropertyKey, unknown> = {};
  return {
    kind: 'class',
    name,
    metadata,
    addInitializer: () => {},
  } as unknown as ClassDecoratorContext & { metadata: object };
}

function legacyMetadata(target: object): RequiredArgsConstructorMetadata | undefined {
  return legacyBackend.metadata.get<RequiredArgsConstructorMetadata>(
    MetadataKeys.REQUIRED_ARGS_CONSTRUCTOR,
    target,
  );
}

describe('@RequiredArgsConstructor (legacy)', () => {
  it('records default metadata with no options', () => {
    @RequiredArgsConstructor()
    class Account {
      declare readonly id: string;
    }
    expect(legacyMetadata(Account)).toEqual({
      staticName: DEFAULT_REQUIRED_ARGS_STATIC_NAME,
      access: 'public',
    });
  });

  it('defaults the factory name to requiredArgs', () => {
    expect(DEFAULT_REQUIRED_ARGS_STATIC_NAME).toBe('requiredArgs');
  });

  it('honours the staticName option', () => {
    @RequiredArgsConstructor({ staticName: 'of' })
    class Money {
      declare readonly amount: number;
    }
    expect(legacyMetadata(Money)?.staticName).toBe('of');
  });

  it('honours the access option (recorded for tooling only)', () => {
    @RequiredArgsConstructor({ access: 'protected' })
    class Internal {
      declare readonly key: string;
    }
    expect(legacyMetadata(Internal)?.access).toBe('protected');
  });

  it('rejects an empty staticName', () => {
    expect(() => {
      @RequiredArgsConstructor({ staticName: '  ' })
      class Bad {
        declare readonly x: number;
      }
      void Bad;
    }).toThrow(/@RequiredArgsConstructor: `staticName` must be a non-empty string/);
  });

  it('rejects a non-string staticName at decoration time', () => {
    expect(() => {
      @RequiredArgsConstructor({ staticName: 7 as unknown as string })
      class Bad {
        declare readonly x: number;
      }
      void Bad;
    }).toThrow(/non-empty string/);
  });

  it('does not install anything at runtime (codegen owns the factory)', () => {
    @RequiredArgsConstructor()
    class Marker {
      declare readonly x: number;
    }
    expect('requiredArgs' in Marker.prototype).toBe(false);
    expect(typeof (Marker as unknown as Record<string, unknown>).requiredArgs).toBe('undefined');
  });

  it('subclasses record their own independent metadata', () => {
    @RequiredArgsConstructor()
    class Base {
      declare readonly x: number;
    }
    @RequiredArgsConstructor({ staticName: 'create' })
    class Derived extends Base {
      declare readonly y: number;
    }
    expect(legacyMetadata(Base)?.staticName).toBe('requiredArgs');
    expect(legacyMetadata(Derived)?.staticName).toBe('create');
  });
});

describe('@RequiredArgsConstructor (stage3)', () => {
  it('writes metadata on the stage3 context bag', () => {
    class Target {}
    const ctx = makeClassContext('Target');
    RequiredArgsConstructorS3()(Target, ctx);
    const stored = stage3Backend.metadata.get<RequiredArgsConstructorMetadata>(
      MetadataKeys.REQUIRED_ARGS_CONSTRUCTOR,
      ctx.metadata,
    );
    expect(stored).toEqual({ staticName: 'requiredArgs', access: 'public' });
  });

  it('honours staticName and access under stage3', () => {
    class Target {}
    const ctx = makeClassContext('Target');
    RequiredArgsConstructorS3({ staticName: 'of', access: 'private' })(Target, ctx);
    const stored = stage3Backend.metadata.get<RequiredArgsConstructorMetadata>(
      MetadataKeys.REQUIRED_ARGS_CONSTRUCTOR,
      ctx.metadata,
    );
    expect(stored).toEqual({ staticName: 'of', access: 'private' });
  });

  it('rejects an empty staticName under stage3', () => {
    class Target {}
    expect(() =>
      RequiredArgsConstructorS3({ staticName: '' })(Target, makeClassContext('Target')),
    ).toThrow(/non-empty string/);
  });
});
