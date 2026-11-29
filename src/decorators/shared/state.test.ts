import 'reflect-metadata';
import { describe, expect, it, vi } from 'vitest';
import { State, Transition } from '../../legacy/index.js';
import { State as StateS3, Transition as TransitionS3 } from '../../stage3/index.js';

function makeClassContext(name: string): ClassDecoratorContext & { metadata: object } {
  const metadata: Record<PropertyKey, unknown> = {};
  return {
    kind: 'class',
    name,
    metadata,
    addInitializer: () => {},
  } as unknown as ClassDecoratorContext & { metadata: object };
}

function makeMethodContext(name: string): ClassMethodDecoratorContext & { metadata: object } {
  const metadata: Record<PropertyKey, unknown> = {};
  return {
    kind: 'method',
    name,
    metadata,
    static: false,
    private: false,
    access: { get: () => undefined, has: () => false },
    addInitializer: () => {},
  } as unknown as ClassMethodDecoratorContext & { metadata: object };
}

describe('@State (legacy)', () => {
  it('enforces transitions and exposes state', () => {
    @State({ states: ['draft', 'submitted', 'archived'], initial: 'draft' })
    class Application {
      @Transition({ from: 'draft', to: 'submitted' })
      submit() {
        return 'ok';
      }

      @Transition({ from: ['submitted'], to: 'archived' })
      archive() {
        return 'archived';
      }
    }

    const app = new Application() as Application & { state: string };
    expect(app.state).toBe('draft');
    expect(app.submit()).toBe('ok');
    expect(app.state).toBe('submitted');
    expect(() => app.archive()).not.toThrow();
    expect(app.state).toBe('archived');
  });

  it('throws on illegal transition', () => {
    @State({ states: ['draft', 'submitted'], initial: 'draft' })
    class App {
      @Transition({ from: 'draft', to: 'submitted' })
      submit() {}
    }

    const app = new App();
    expect(() => app.submit()).not.toThrow();
    expect(() => app.submit()).toThrow(/Cannot transition/);
  });

  it('fires lifecycle hooks', () => {
    const onTransition = vi.fn();
    @State({
      states: ['idle', 'running'],
      initial: 'idle',
      onTransition,
    })
    class Job {
      @Transition({ from: 'idle', to: 'running' })
      start() {}
    }

    new Job().start();
    expect(onTransition).toHaveBeenCalledWith('idle', 'running');
  });

  it('rejects invalid initial state at decoration time', () => {
    expect(() => {
      @State({ states: ['a', 'b'], initial: 'missing' })
      class _Bad {}
      void _Bad;
    }).toThrow(/initial state/);
  });

  it('rejects transition to unknown state at decoration time', () => {
    expect(() => {
      @State({ states: ['open'], initial: 'open' })
      class _Door {
        @Transition({ from: 'open', to: 'closed' })
        close() {}
      }
      void _Door;
    }).toThrow(/unknown state/);
  });
});

describe('@State (stage3)', () => {
  it('@State @Transition work on stage3 backend', () => {
    class Door {
      close() {}
    }
    const ctx = makeClassContext('Door');
    TransitionS3({ from: 'open', to: 'closed' })(Door.prototype.close, {
      ...makeMethodContext('close'),
      metadata: ctx.metadata,
    } as ClassMethodDecoratorContext);
    const Wrapped = StateS3({ states: ['open', 'closed'], initial: 'open' })(
      Door,
      ctx,
    ) as typeof Door;

    const door = new Wrapped() as InstanceType<typeof Wrapped> & { state: string };
    expect(door.state).toBe('open');
    door.close();
    expect(door.state).toBe('closed');
  });
});
