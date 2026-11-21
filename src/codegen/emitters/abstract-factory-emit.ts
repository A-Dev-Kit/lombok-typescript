import type { ClassInfo } from '../types.js';
import { getAbstractFactoryProducts, hasClassDecorator } from './decorator-queries.js';
import { present } from './text.js';
import type { CodegenEmitter } from './types.js';

export function emitAbstractFactoryMixin(info: ClassInfo): string {
  if (!hasClassDecorator(info, 'AbstractFactory')) return '';

  const products = getAbstractFactoryProducts(info);
  if (products.length === 0) {
    throw new Error(`@AbstractFactory on ${info.name}: product list is empty`);
  }

  const methods = products
    .map((product) => {
      const methodName = `create${product}`;
      return `  abstract ${methodName}(): ${product};`;
    })
    .join('\n');

  return `
export abstract class ${info.name}Mixin {
${methods}
}`.trim();
}

/** `@AbstractFactory`: an abstract `<Class>Mixin` with one `create<Product>()` per product. */
export const abstractFactoryEmitter: CodegenEmitter = {
  name: 'abstractFactory',
  declarations: (info) => present(emitAbstractFactoryMixin(info)),
  sourceTypeImports: (info) =>
    hasClassDecorator(info, 'AbstractFactory') ? getAbstractFactoryProducts(info) : [],
};
