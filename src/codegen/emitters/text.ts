/** Drop empty and missing chunks so emitters can return optional output as a list. */
export function present(...chunks: (string | undefined)[]): string[] {
  return chunks.filter((chunk): chunk is string => chunk !== undefined && chunk !== '');
}

/** Indent every non-empty line of `text` by `spaces`. */
export function indent(text: string, spaces: number): string {
  const pad = ' '.repeat(spaces);
  return text
    .split('\n')
    .map((line) => (line === '' ? line : pad + line))
    .join('\n');
}

/** First-seen order without duplicates. */
export function unique<T>(items: Iterable<T>): T[] {
  return [...new Set(items)];
}
