import {
  definePlugin,
  type ClassInfo,
  type CodegenEmitter,
} from '@a-dev-kit/lombok-typescript/codegen';
import { DIFFABLE_KEY } from './keys.js';

const isDiffable = (info: ClassInfo) => info.decorators.some((d) => d.name === 'Diffable');

function renderDiff(info: ClassInfo): string {
  const checks = info.fields
    .filter((field) => !field.isStatic)
    .map(
      (field) =>
        `  if (!Object.is(this.${field.name}, other.${field.name})) changed.push('${field.name}');`,
    );
  return [
    `function ${info.name}_diff(this: ${info.name}, other: ${info.name}): string[] {`,
    '  const changed: string[] = [];',
    ...checks,
    '  return changed;',
    '}',
  ].join('\n');
}

/** Adds `diff(other)`, which lists the instance fields whose values differ. */
export const diffEmitter: CodegenEmitter = {
  name: 'diffable',
  declarations: (info) => (isDiffable(info) ? [renderDiff(info)] : []),
  applyStatements: (info) => (isDiffable(info) ? [`prototype.diff = ${info.name}_diff;`] : []),
  interfaceMembers: (info) => (isDiffable(info) ? [`diff(other: ${info.name}): string[];`] : []),
};

export const diffablePlugin = definePlugin({
  name: 'lombok-plugin-diffable',
  emitters: [diffEmitter],
  // A utility class has no instances to compare.
  compositionRules: [['Diffable', 'UtilityClass']],
  metadataKeys: { DIFFABLE: DIFFABLE_KEY },
});
