import 'reflect-metadata';
import { describe, expect, it } from 'vitest';
import { Command, CommandHistory } from '../../legacy/index.js';
import { Command as CommandS3 } from '../../stage3/index.js';

function makeClassContext(name: string): ClassDecoratorContext & { metadata: object } {
  const metadata: Record<PropertyKey, unknown> = {};
  return {
    kind: 'class',
    name,
    metadata,
    addInitializer: () => {},
  } as unknown as ClassDecoratorContext & { metadata: object };
}

describe('@Command (legacy)', () => {
  it('supports execute/undo via CommandHistory', () => {
    const editor = { text: '' };

    @Command
    class Insert {
      constructor(private readonly value: string) {}

      execute() {
        editor.text += this.value;
      }

      undo() {
        editor.text = editor.text.slice(0, -this.value.length);
      }
    }

    const history = new CommandHistory();
    history.execute(new Insert('Hello'));
    expect(editor.text).toBe('Hello');
    expect(history.canUndo).toBe(true);
    history.undo();
    expect(editor.text).toBe('');
    expect(history.canRedo).toBe(true);
    history.redo();
    expect(editor.text).toBe('Hello');
    history.clear();
    expect(history.canUndo).toBe(false);
  });

  it('requires execute()', () => {
    expect(() => {
      @Command
      class Bad {}
      void Bad;
    }).toThrow(/execute\(\)/);
  });

  it('CommandHistory throws on empty undo/redo', () => {
    const history = new CommandHistory();
    expect(() => history.undo()).toThrow(/Nothing to undo/);
    expect(() => history.redo()).toThrow(/Nothing to redo/);
  });

  it('CommandHistory rejects undo when command has no undo()', () => {
    @Command
    class NoUndo {
      execute() {
        return 1;
      }
    }

    const history = new CommandHistory();
    history.execute(new NoUndo());
    expect(() => history.undo()).toThrow(/does not support undo/);
  });
});

describe('@Command (stage3)', () => {
  it('@Command requires execute on stage3', () => {
    class Cmd {
      execute() {
        return 1;
      }
    }
    CommandS3(Cmd, makeClassContext('Cmd'));
    expect(new Cmd().execute()).toBe(1);
  });
});
