// Counts in UI copy (05-17): the UI-SPEC templates are written for the plural case ("{k} lessons
// ready"), so every count goes through this one helper and "1 part" never reads "1 parts".

/** "1 part", "2 parts", "0 parts": the count, a space and the matching noun form. */
export function plural(n: number, one: string, many: string): string {
  return `${n} ${n === 1 ? one : many}`;
}
