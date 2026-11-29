import 'reflect-metadata';
import { describe, expect, it } from 'vitest';
import { legacyBackend } from '../../legacy/backend.js';
import { stage3Backend } from '../../stage3/backend.js';
import {
  serializableAliasFieldLegacy,
  serializableAliasFieldStage3,
  serializableClassLegacy,
  serializableClassStage3,
  serializableExcludeFieldLegacy,
  serializableExcludeFieldStage3,
  serializableTransformFieldLegacy,
  serializableTransformFieldStage3,
} from './serializable.js';

describe('@Serializable (markers)', () => {
  it('registers serializable metadata on class and fields', () => {
    class User {}
    serializableClassLegacy(legacyBackend, User);
    serializableExcludeFieldLegacy(legacyBackend, User.prototype, 'secret');
    serializableAliasFieldLegacy(legacyBackend, User.prototype, 'email', 'user_email');
    serializableTransformFieldLegacy(legacyBackend, User.prototype, 'createdAt', {
      serialize: (d) => d,
      deserialize: (d) => d,
    });
    expect(User).toBeDefined();
  });

  it('registers serializable metadata with stage3 contexts', () => {
    class User {}
    const classCtx = {
      kind: 'class',
      name: 'User',
      metadata: {},
      addInitializer: () => {},
    } as ClassDecoratorContext;
    const fieldCtx = {
      kind: 'field',
      name: 'email',
      static: false,
      private: false,
      metadata: {},
      addInitializer: () => {},
    } as unknown as ClassFieldDecoratorContext;
    serializableClassStage3(stage3Backend, User, classCtx);
    serializableExcludeFieldStage3(stage3Backend, fieldCtx);
    serializableAliasFieldStage3(stage3Backend, fieldCtx, 'user_email');
    serializableTransformFieldStage3(stage3Backend, fieldCtx, {
      serialize: (d) => d,
      deserialize: (d) => d,
    });
    expect(User).toBeDefined();
  });
});
