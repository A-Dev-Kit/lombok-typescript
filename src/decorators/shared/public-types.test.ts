import { describe, expectTypeOf, it } from 'vitest';
import type * as Legacy from '../../legacy/index.js';
import type * as RxObservers from '../../observers/rxjs.js';
import type * as Stage3 from '../../stage3/index.js';
import type * as ZodValidators from '../../validators/zod.js';
import type { AnyClass } from '../../legacy/decorate.js';
import type { MemoizeOptions } from './memoize.js';
import type { ObservableInstance } from './observable.js';
import type { SerializableTransform } from './serializable.js';
import type { ValidatorAdapter } from '../../validators/adapter.js';

describe('public option types', () => {
  it('are re-exported identically from the legacy and stage3 entries', () => {
    expectTypeOf<Legacy.MemoizeOptions>().toEqualTypeOf<MemoizeOptions>();
    expectTypeOf<Stage3.MemoizeOptions>().toEqualTypeOf<MemoizeOptions>();
    expectTypeOf<Legacy.AnyClass>().toEqualTypeOf<AnyClass>();
    expectTypeOf<Stage3.SerializableTransformer>().toEqualTypeOf<SerializableTransform>();
  });

  it('are re-exported from the observer and validator subpaths', () => {
    expectTypeOf<RxObservers.ObservableInstance>().toEqualTypeOf<ObservableInstance>();
    expectTypeOf<ZodValidators.ValidatorAdapter>().toEqualTypeOf<ValidatorAdapter>();
  });
});
