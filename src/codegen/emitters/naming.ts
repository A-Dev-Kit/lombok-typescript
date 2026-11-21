/** Naive English singularizer for builder add-one names; null when underivable. */
export function singularize(word: string): string | null {
  if (/(ch|sh|s|x|z)es$/u.test(word)) return word.slice(0, -2); // boxes->box, addresses->address
  if (/[^aeiou]ies$/u.test(word)) return `${word.slice(0, -3)}y`; // categories->category
  if (/(ss|us|is)$/u.test(word)) return null; // class, status, axis: ambiguous
  if (/s$/u.test(word)) return word.slice(0, -1); // roles->role
  return null;
}

export function capitalize(word: string): string {
  return word.charAt(0).toUpperCase() + word.slice(1);
}

export function getterName(fieldName: string): string {
  return `get${fieldName.charAt(0).toUpperCase()}${fieldName.slice(1)}`;
}

export function setterName(fieldName: string): string {
  return `set${fieldName.charAt(0).toUpperCase()}${fieldName.slice(1)}`;
}

export function withMethodName(fieldName: string): string {
  return `with${fieldName.charAt(0).toUpperCase()}${fieldName.slice(1)}`;
}

export function builderClassName(className: string): string {
  return `${className}Builder`;
}

export function visitMethodName(className: string): string {
  return `visit${className}`;
}
