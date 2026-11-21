import type { ClassInfo, DecoratorInfo, FieldInfo } from '../types.js';

export function hasClassDecorator(info: ClassInfo, name: string): boolean {
  return info.decorators.some((d) => d.name === name);
}

export function fieldHasDecorator(field: FieldInfo, name: string): boolean {
  return field.decorators.some((d) => d.name === name);
}

/** True when a field is marked `@BuilderDefault` (or the Java-style `Builder.Default`). */
export function fieldHasBuilderDefault(field: FieldInfo): boolean {
  return field.decorators.some((d) => d.name === 'BuilderDefault' || d.name === 'Builder.Default');
}

/** True when a field is marked `@Singular`. */
export function fieldHasSingular(field: FieldInfo): boolean {
  return field.decorators.some((d) => d.name === 'Singular');
}

/** Explicit add-one name from `@Singular('name')`, or undefined for auto-singularization. */
export function singularNameArg(field: FieldInfo): string | undefined {
  const raw = field.decorators.find((d) => d.name === 'Singular')?.arguments[0];
  return raw === undefined ? undefined : String(raw).replace(/^['"]|['"]$/gu, '');
}

export function getValidateDecorator(decorators: DecoratorInfo[]): DecoratorInfo | undefined {
  return decorators.find((d) => d.name === 'Validate');
}

export function classHasValidate(info: ClassInfo): boolean {
  return getValidateDecorator(info.decorators) !== undefined;
}

export function fieldsWithValidate(info: ClassInfo): FieldInfo[] {
  return info.fields.filter((f) => fieldHasDecorator(f, 'Validate'));
}

export function needsBuilderValidation(info: ClassInfo): boolean {
  return (
    hasClassDecorator(info, 'Builder') &&
    (classHasValidate(info) || fieldsWithValidate(info).length > 0)
  );
}

export function getFieldDefaultsOptions(
  info: ClassInfo,
): { level: string; makeFinal: boolean } | undefined {
  const dec = info.decorators.find((d) => d.name === 'FieldDefaults');
  if (!dec) return undefined;
  const [first] = dec.arguments;
  if (typeof first === 'string' && first.startsWith('{')) {
    try {
      const parsed = JSON.parse(first.replace(/(\w+):/g, '"$1":').replace(/'/g, '"')) as {
        level?: string;
        makeFinal?: boolean;
      };
      return {
        level: parsed.level ?? 'public',
        makeFinal: parsed.makeFinal ?? false,
      };
    } catch {
      return { level: 'public', makeFinal: false };
    }
  }
  return { level: 'public', makeFinal: false };
}

export function hasFluentAccessors(info: ClassInfo): boolean {
  const dec = info.decorators.find((d) => d.name === 'Accessors');
  if (!dec) return false;
  const [first] = dec.arguments;
  if (typeof first === 'string') {
    return first.includes('chain') || first.includes('fluent');
  }
  return false;
}

export function getDelegateMethods(field: FieldInfo): string[] {
  const dec = field.decorators.find((d) => d.name === 'Delegate');
  if (!dec || dec.arguments.length === 0) return [];
  if (dec.arguments.length === 1 && String(dec.arguments[0]).startsWith('[')) {
    try {
      return JSON.parse(String(dec.arguments[0]).replace(/'/g, '"')) as string[];
    } catch {
      return [];
    }
  }
  return dec.arguments.map((a) => String(a).replace(/^['"]|['"]$/g, ''));
}

export function parseDecoratorObjectArg(dec: DecoratorInfo | undefined): Record<string, unknown> {
  if (!dec || dec.arguments.length === 0) return {};
  const [first] = dec.arguments;
  if (typeof first !== 'string' || !first.startsWith('{')) return {};
  try {
    return JSON.parse(first.replace(/(\w+):/g, '"$1":').replace(/'/g, '"')) as Record<
      string,
      unknown
    >;
  } catch {
    return {};
  }
}

export function parseDecoratorArrayArg(dec: DecoratorInfo | undefined): string[] {
  if (!dec || dec.arguments.length === 0) return [];
  const [first] = dec.arguments;
  const text = String(first);
  if (!text.startsWith('[')) return [];
  try {
    return JSON.parse(text.replace(/'/g, '"')) as string[];
  } catch {
    return [];
  }
}

export function getAbstractFactoryProducts(info: ClassInfo): string[] {
  const dec = info.decorators.find((d) => d.name === 'AbstractFactory');
  const fromArray = parseDecoratorArrayArg(dec);
  if (fromArray.length > 0) return fromArray;
  const obj = parseDecoratorObjectArg(dec);
  return Array.isArray(obj.products) ? (obj.products as string[]) : [];
}

export function getTemplateMethodSteps(info: ClassInfo): string[] {
  const dec = info.decorators.find((d) => d.name === 'TemplateMethod');
  const obj = parseDecoratorObjectArg(dec);
  return Array.isArray(obj.steps) ? (obj.steps as string[]) : [];
}

export function getTemplateMethodName(info: ClassInfo): string {
  const dec = info.decorators.find((d) => d.name === 'TemplateMethod');
  const obj = parseDecoratorObjectArg(dec);
  return typeof obj.template === 'string' ? obj.template : 'execute';
}

export function getHookMethodNames(info: ClassInfo): string[] {
  return info.methods
    .filter((m) => m.decorators.some((d) => d.name === 'Hook'))
    .map((m) => {
      const hookDec = m.decorators.find((d) => d.name === 'Hook');
      const opts = parseDecoratorObjectArg(hookDec);
      return typeof opts.name === 'string' ? opts.name : m.name;
    });
}
