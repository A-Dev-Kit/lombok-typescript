import 'reflect-metadata';
import { describe, expect, it } from 'vitest';
import type { MementoSnapshot } from './memento.js';
import { Memento } from '../../legacy/index.js';
import { Memento as MementoS3 } from '../../stage3/index.js';

function makeClassContext(name: string): ClassDecoratorContext & { metadata: object } {
  const metadata: Record<PropertyKey, unknown> = {};
  return {
    kind: 'class',
    name,
    metadata,
    addInitializer: () => {},
  } as unknown as ClassDecoratorContext & { metadata: object };
}

function makeFieldContext(name: string): ClassFieldDecoratorContext & { metadata: object } {
  const metadata: Record<PropertyKey, unknown> = {};
  return {
    kind: 'field',
    name,
    metadata,
    static: false,
    private: false,
    access: { get: () => undefined, set: () => {}, has: () => false },
    addInitializer: () => {},
  } as unknown as ClassFieldDecoratorContext & { metadata: object };
}

describe('@Memento (legacy)', () => {
  it('save and restore snapshots', () => {
    @Memento
    class Editor {
      content = '';
      cursor = 0;
    }

    type EditorWithMemento = Editor & {
      save(): MementoSnapshot;
      restore(snapshot: MementoSnapshot): void;
    };

    const editor = new Editor() as EditorWithMemento;
    editor.content = 'Hello';
    editor.cursor = 3;
    const snap = editor.save();
    editor.content = 'oops';
    editor.restore(snap);
    expect(editor.content).toBe('Hello');
    expect(editor.cursor).toBe(3);
  });

  it('excludes fields marked with @Memento.Exclude', () => {
    @Memento
    class Editor {
      content = '';
      @Memento.Exclude
      cache = { hits: 1 };
    }

    type EditorWithMemento = Editor & {
      save(): MementoSnapshot;
      restore(snapshot: MementoSnapshot): void;
    };

    const editor = new Editor() as EditorWithMemento;
    editor.content = 'A';
    editor.cache.hits = 99;
    const snap = editor.save();
    editor.content = 'B';
    editor.cache.hits = 0;
    editor.restore(snap);
    expect(editor.content).toBe('A');
    expect(editor.cache.hits).toBe(0);
  });

  it('excludes prototype fields registered via metadata', () => {
    @Memento
    class Editor {
      content = '';
    }

    Memento.Exclude(Editor.prototype, 'cache');
    (Editor.prototype as unknown as { cache: { hits: number } }).cache = { hits: 1 };

    type EditorWithMemento = Editor & {
      save(): MementoSnapshot;
      restore(snapshot: MementoSnapshot): void;
      cache: { hits: number };
    };

    const editor = new Editor() as EditorWithMemento;
    editor.content = 'A';
    editor.cache.hits = 99;
    const snap = editor.save();
    editor.content = 'B';
    editor.cache.hits = 0;
    editor.restore(snap);
    expect(editor.content).toBe('A');
    expect(editor.cache.hits).toBe(0);
  });

  it('restore rejects invalid snapshots', () => {
    @Memento
    class Note {
      text = '';
    }

    type NoteWithMemento = Note & {
      save(): MementoSnapshot;
      restore(snapshot: MementoSnapshot): void;
    };

    const note = new Note() as NoteWithMemento;
    expect(() => note.restore({} as MementoSnapshot)).toThrow(/expects a snapshot/);
  });
});

describe('@Memento (stage3)', () => {
  it('@Memento save/restore on stage3', () => {
    class Note {
      text = '';
    }
    type NoteWithMemento = InstanceType<typeof Note> & {
      save(): MementoSnapshot;
      restore(snapshot: MementoSnapshot): void;
    };
    const WrappedNote = MementoS3()(Note, makeClassContext('Note')) as new () => NoteWithMemento;
    const note = new WrappedNote();
    note.text = 'hi';
    const snap = note.save();
    note.text = 'bye';
    note.restore(snap);
    expect(note.text).toBe('hi');
  });

  it('@Memento.Exclude on stage3', () => {
    class Note {
      text = '';
      secret = 'hidden';
    }
    const ctx = makeClassContext('Note');
    MementoS3.Exclude(undefined, {
      ...makeFieldContext('secret'),
      metadata: ctx.metadata,
    });
    type NoteWithMemento = InstanceType<typeof Note> & {
      save(): MementoSnapshot;
      restore(snapshot: MementoSnapshot): void;
    };
    const WrappedNote = MementoS3()(Note, ctx) as new () => NoteWithMemento;
    const note = new WrappedNote();
    note.text = 'hello';
    note.secret = 'hidden';
    const snap = note.save();
    note.text = 'bye';
    note.secret = 'changed';
    note.restore(snap);
    expect(note.text).toBe('hello');
    expect(note.secret).toBe('changed');
  });
});
