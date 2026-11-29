import type { ClassInfo } from '../../codegen/types.js';

/** Two class decorator names, without `@`, that must not appear on the same class. */
export type CompositionRule = readonly [string, string];

/** Pairs of class decorators that must not appear on the same class. */
export const CONFLICTING_CLASS_DECORATOR_PAIRS: readonly CompositionRule[] = [
  ['Data', 'Value'],
  // `@Data` and `@Value` own the class's construction contract; a constructor
  // factory on top would assign the same state a second way.
  ['AllArgsConstructor', 'Data'],
  ['AllArgsConstructor', 'Value'],
  ['NoArgsConstructor', 'Data'],
  ['NoArgsConstructor', 'Value'],
  ['RequiredArgsConstructor', 'Data'],
  ['RequiredArgsConstructor', 'Value'],
  // Each of these takes over instance creation; see `lifecycle-exclusivity.ts`.
  ['Multiton', 'Singleton'],
  ['Multiton', 'Prototype'],
  ['Multiton', 'Pool'],
];

export function classHasDecorator(info: Pick<ClassInfo, 'decorators'>, name: string): boolean {
  return info.decorators.some((d) => d.name === name);
}

/**
 * Enforce composition rules before codegen runs: the built-in pairs, then any
 * `extraRules` contributed by plugins.
 */
export function validateClassComposition(
  info: ClassInfo,
  extraRules: readonly CompositionRule[] = [],
): void {
  for (const [a, b] of [...CONFLICTING_CLASS_DECORATOR_PAIRS, ...extraRules]) {
    if (classHasDecorator(info, a) && classHasDecorator(info, b)) {
      throw new Error(`Class "${info.name}": @${a} and @${b} cannot be used together.`);
    }
  }
}

export function validateAllClassCompositions(
  classes: readonly ClassInfo[],
  extraRules: readonly CompositionRule[] = [],
): void {
  for (const info of classes) {
    validateClassComposition(info, extraRules);
  }
}
