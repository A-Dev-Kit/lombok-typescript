import type { ClassInfo, FieldInfo } from '../types.js';
import { hasClassDecorator } from './decorator-queries.js';
import { present } from './text.js';
import type { CodegenEmitter } from './types.js';

/** `@Serializable.Exclude` and friends; the analyzer records the last name segment. */
function fieldDecorator(field: FieldInfo, name: 'Exclude' | 'Alias' | 'Transform') {
  return field.decorators.find((d) => d.name === name);
}

function isSerializableExcluded(field: FieldInfo): boolean {
  return fieldDecorator(field, 'Exclude') !== undefined;
}

function serializableFields(info: ClassInfo): FieldInfo[] {
  return info.fields.filter((f) => !isSerializableExcluded(f));
}

function fieldAlias(field: FieldInfo): string | undefined {
  const alias = fieldDecorator(field, 'Alias');
  return alias?.arguments[0] ? String(alias.arguments[0]).replace(/^['"]|['"]$/g, '') : undefined;
}

function jsonKey(field: FieldInfo): string {
  return fieldAlias(field) ?? field.name;
}

function hasSerializableTransform(field: FieldInfo): boolean {
  return fieldDecorator(field, 'Transform') !== undefined;
}

export function emitSerializableMethods(info: ClassInfo): string {
  if (!hasClassDecorator(info, 'Serializable')) {
    return '';
  }

  const fields = serializableFields(info);
  const serializeBody = fields
    .map((f) => {
      const key = jsonKey(f);
      if (hasSerializableTransform(f)) {
        return `    '${key}': __serializableTransforms['${f.name}'].serialize(this.${f.name}),`;
      }
      return `    '${key}': this.${f.name},`;
    })
    .join('\n');

  const deserializeBody = fields
    .map((f) => {
      const key = jsonKey(f);
      if (hasSerializableTransform(f)) {
        return `  instance.${f.name} = __serializableTransforms['${f.name}'].deserialize(json['${key}']);`;
      }
      return `  instance.${f.name} = json['${key}'] as ${f.type};`;
    })
    .join('\n');

  const transformLiterals = fields
    .filter((f) => hasSerializableTransform(f))
    .map((f) => {
      const transformArg = fieldDecorator(f, 'Transform')?.arguments[0] ?? '{}';
      return `'${f.name}': ${transformArg}`;
    });

  const transforms =
    transformLiterals.length > 0
      ? `const __serializableTransforms: Record<string, { serialize: (v: unknown) => unknown; deserialize: (v: unknown) => unknown }> = {\n  ${transformLiterals.join(',\n  ')}\n};\n\n`
      : '';

  return `${transforms}function ${info.name}_toJSON(this: ${info.name}): Record<string, unknown> {
  return {
${serializeBody}
  };
}

function ${info.name}_fromJSON(json: Record<string, unknown>): ${info.name} {
  const instance = Object.create(${info.name}.prototype) as ${info.name};
${deserializeBody}
  return instance;
}`.trim();
}

export function emitSerializableApplyAssignments(info: ClassInfo): string[] {
  if (!hasClassDecorator(info, 'Serializable')) return [];
  return [
    `prototype.toJSON = ${info.name}_toJSON;`,
    `(ctor as typeof ${info.name} & { fromJSON(json: Record<string, unknown>): ${info.name} }).fromJSON = ${info.name}_fromJSON;`,
  ];
}

/** `@Serializable`: `toJSON()` and `Class.fromJSON()` honouring alias, transform and exclude. */
export const serializableEmitter: CodegenEmitter = {
  name: 'serializable',
  declarations: (info) => present(emitSerializableMethods(info)),
  applyStatements: emitSerializableApplyAssignments,
};
