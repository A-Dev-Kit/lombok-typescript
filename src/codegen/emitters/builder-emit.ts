import type { ClassInfo } from '../types.js';
import { builderClassName } from './naming.js';
import {
  fieldHasBuilderDefault,
  fieldsWithValidate,
  getValidateDecorator,
  hasClassDecorator,
  needsBuilderValidation,
} from './decorator-queries.js';
import { resolveSingularFields, type SingularField } from './field-selection.js';
import { needsZodImport } from './imports.js';
import type { CodegenEmitter, EmitContext } from './types.js';

function emitSingularMethods(fieldName: string, s: SingularField, builderName: string): string {
  return `
  ${s.adder}(value: ${s.element}): ${builderName} {
    this._${fieldName}.push(value);
    return this;
  }

  ${fieldName}(values: ${s.element}[]): ${builderName} {
    this._${fieldName}.push(...values);
    return this;
  }

  ${s.clearName}(): ${builderName} {
    this._${fieldName} = [];
    return this;
  }`.trim();
}

function emitBuildValidation(info: ClassInfo): string {
  const lines: string[] = [];
  const classValidate = getValidateDecorator(info.decorators);
  if (classValidate?.arguments[0]) {
    lines.push(`    runValidation(${classValidate.arguments[0]}, instance, 'zod');`);
  }
  for (const field of fieldsWithValidate(info)) {
    const validateDec = getValidateDecorator(field.decorators);
    if (validateDec?.arguments[0]) {
      lines.push(`    runValidation(${validateDec.arguments[0]}, instance.${field.name}, 'zod');`);
    }
  }
  return lines.join('\n');
}

export function emitBuilderClass(info: ClassInfo): string {
  if (!hasClassDecorator(info, 'Builder')) {
    return '';
  }

  const builderName = builderClassName(info.name);
  const singularOf = resolveSingularFields(info);

  for (const f of info.fields) {
    if (fieldHasBuilderDefault(f) && !f.hasDefault) {
      throw new Error(
        `@BuilderDefault on ${info.name}.${f.name}: the field has no initializer to fall back to`,
      );
    }
  }

  const fieldLines = info.fields.flatMap((f) => {
    const singular = singularOf.get(f.name);
    if (singular) {
      return [`  private _${f.name}: ${singular.element}[] = [];`];
    }
    if (fieldHasBuilderDefault(f)) {
      return [`  private _${f.name}?: ${f.type};`, `  private _${f.name}Set = false;`];
    }
    if (f.isOptional) {
      return [`  private _${f.name}?: ${f.type};`];
    }
    return [`  private _${f.name}!: ${f.type};`];
  });

  const setterMethods = info.fields.map((f) => {
    const singular = singularOf.get(f.name);
    if (singular) {
      return emitSingularMethods(f.name, singular, builderName);
    }
    const setFlag = fieldHasBuilderDefault(f) ? `\n    this._${f.name}Set = true;` : '';
    return `
  ${f.name}(value: ${f.type}): ${builderName} {
    this._${f.name} = value;${setFlag}
    return this;
  }`.trim();
  });

  const assignLines = info.fields.map((f) => {
    if (singularOf.has(f.name)) {
      return `    instance.${f.name} = this._${f.name};`;
    }
    if (fieldHasBuilderDefault(f)) {
      return `    if (this._${f.name}Set) instance.${f.name} = this._${f.name}!;`;
    }
    return `    instance.${f.name} = this._${f.name}${f.isOptional ? '' : '!'};`;
  });

  const validationLines = emitBuildValidation(info);
  const validationBlock = validationLines ? `\n${validationLines}\n` : '';

  return `
export class ${builderName} {
${fieldLines.join('\n')}

  static builder(): ${builderName} {
    return new ${builderName}();
  }

${setterMethods.join('\n\n')}

  build(): ${info.name} {
    const instance = new ${info.name}();
${assignLines.join('\n')}${validationBlock}    return instance;
  }
}`.trim();
}

function emitBuilderFn(info: ClassInfo): string {
  const builderName = builderClassName(info.name);
  return `
function ${info.name}_builder(): ${builderName} {
  return ${builderName}.builder();
}`.trim();
}

function builderClassDeclaration(info: ClassInfo): string {
  const builderName = builderClassName(info.name);
  const singularOf = resolveSingularFields(info);
  const members = info.fields.flatMap((f) => {
    const singular = singularOf.get(f.name);
    if (!singular) return [`${f.name}(value: ${f.type}): ${builderName};`];
    return [
      `${singular.adder}(value: ${singular.element}): ${builderName};`,
      `${f.name}(values: ${singular.element}[]): ${builderName};`,
      `${singular.clearName}(): ${builderName};`,
    ];
  });
  return [
    `export class ${builderName} {`,
    `  static builder(): ${builderName};`,
    ...members.map((m) => `  ${m}`),
    `  build(): ${info.name};`,
    '}',
  ].join('\n');
}

function builderImports(info: ClassInfo, context: EmitContext): string[] {
  if (!needsBuilderValidation(info)) return [];
  return [
    `import { runValidation } from '${context.packageName}/validators/zod';`,
    ...(needsZodImport([info]) ? [`import { z } from 'zod';`] : []),
  ];
}

/** `@Builder`: the `<Class>Builder` class, `Class.builder()`, and `@Validate` at build time. */
export const builderEmitter: CodegenEmitter = {
  name: 'builder',
  declarations: (info) =>
    hasClassDecorator(info, 'Builder') ? [emitBuilderClass(info), emitBuilderFn(info)] : [],
  applyStatements: (info) => {
    if (!hasClassDecorator(info, 'Builder')) return [];
    const bName = builderClassName(info.name);
    return [
      `(ctor as typeof ${info.name} & { builder(): ${bName} }).builder = ${info.name}_builder;`,
    ];
  },
  moduleDeclarations: (info) =>
    hasClassDecorator(info, 'Builder')
      ? [
          builderClassDeclaration(info),
          `namespace ${info.name} {\n  export function builder(): ${builderClassName(info.name)};\n}`,
        ]
      : [],
  imports: builderImports,
};
