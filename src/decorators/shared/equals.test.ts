import 'reflect-metadata';
import { describe, expect, it } from 'vitest';
import { analyzeSourceString } from '../../codegen/analyzer.js';
import { emitCompanionFile } from '../../codegen/emitters/index.js';
import { Equals, EqualsExclude } from '../../legacy/index.js';

describe('@Equals (legacy)', () => {
  it('@EqualsExclude is a field decorator', () => {
    @Equals
    class Item {
      @EqualsExclude
      temp!: string;
      id!: string;
    }
    expect(Item).toBeDefined();
  });

  it('emits standalone @Equals with static helper', () => {
    const classes = analyzeSourceString(`
      @Equals
      class Id { @EqualsExclude token: string; value: string; }
    `);
    const { ts } = emitCompanionFile(
      '/proj/src/id.ts',
      '/proj/.lombok/src/id.lombok.ts',
      classes,
      '/proj',
    );
    expect(ts).toContain('equalsStatic');
    expect(ts).not.toContain('this.token ===');
  });
});
