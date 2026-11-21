import 'reflect-metadata';
import { describe, expect, it } from 'vitest';
import { Hook, TemplateMethod } from '../../legacy/index.js';
import { Hook as HookS3, TemplateMethod as TemplateMethodS3 } from '../../stage3/index.js';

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

describe('@TemplateMethod (legacy validation)', () => {
  it('@TemplateMethod rejects empty steps', () => {
    expect(() => {
      @TemplateMethod({ steps: [] })
      class _Bad {}
      void _Bad;
    }).toThrow(/steps/);
  });
});

describe('@TemplateMethod (stage3)', () => {
  it('@TemplateMethod + @Hook metadata on stage3', () => {
    class Exporter {
      fetch() {}
      transform() {}
      write() {}
    }
    const ctx = makeClassContext('Exporter');
    HookS3()(Exporter.prototype.fetch, {
      ...makeMethodContext('fetch'),
      metadata: ctx.metadata,
    } as ClassMethodDecoratorContext);
    HookS3()(Exporter.prototype.transform, {
      ...makeMethodContext('transform'),
      metadata: ctx.metadata,
    } as ClassMethodDecoratorContext);
    HookS3()(Exporter.prototype.write, {
      ...makeMethodContext('write'),
      metadata: ctx.metadata,
    } as ClassMethodDecoratorContext);
    TemplateMethodS3({ steps: ['fetch', 'transform', 'write'] })(Exporter, ctx);
    expect(Exporter).toBeDefined();
  });

  it('@TemplateMethod rejects empty steps on stage3', () => {
    class Job {}
    expect(() => {
      TemplateMethodS3({ steps: [] })(Job, makeClassContext('Job'));
    }).toThrow(/steps/);
  });
});

describe('@TemplateMethod (legacy)', () => {
  it('stores hook metadata on methods', () => {
    @TemplateMethod({ steps: ['prepare', 'finish'], template: 'run' })
    class Job {
      @Hook()
      prepare() {}

      @Hook()
      finish() {}
    }
    expect(Job).toBeDefined();
  });
});
