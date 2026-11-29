// Key collector for the no-streak model test (D-03, PROG-03): progress stores days, never runs of
// days. It gathers key names, never values, from Dexie store strings and from JSON Schema, so the
// same function checks the tables here and the export schema in plan 06-03. Test support only: no
// app module imports it.

export const STREAK_PATTERN = /streak|consecutive|missed|overdue|backlog/i;

export interface KeyHit {
  key: string;
  /** "table settings", "Zod type notes", "export schema" and so on, for the failure line. */
  where: string;
}

/** The key and index names of Dexie store strings: `"++id, cardId, *skills"` gives id, cardId, skills. */
export function tableSchemaKeys(schema: Readonly<Record<string, string>>): KeyHit[] {
  return Object.entries(schema).flatMap(([table, spec]) =>
    spec
      .split(",")
      .map((part) => part.trim().replace(/^(\+\+|\*|&)/, ""))
      // A compound index `[a+b]` holds two key names.
      .flatMap((part) => (part.startsWith("[") ? part.slice(1, -1).split("+") : [part]))
      .filter((key) => key !== "")
      .map((key) => ({ key, where: `table ${table}` })),
  );
}

/** Every property name in a JSON Schema, at any depth (keys of `properties`, never `enum` values). */
export function jsonSchemaKeys(schema: unknown, where: string): KeyHit[] {
  const hits: KeyHit[] = [];
  const walk = (node: unknown): void => {
    if (Array.isArray(node)) {
      for (const item of node) walk(item);
      return;
    }
    if (node === null || typeof node !== "object") return;
    for (const [name, value] of Object.entries(node)) {
      if (name === "properties" && value !== null && typeof value === "object") {
        for (const [property, sub] of Object.entries(value)) {
          hits.push({ key: property, where });
          walk(sub);
        }
      } else if (name !== "enum" && name !== "const" && name !== "required") {
        walk(value);
      }
    }
  };
  walk(schema);
  return hits;
}

/** The keys that name a streak, a run of days, missed days or an overdue or backlog count. */
export function findStreakKeys(keys: readonly KeyHit[]): KeyHit[] {
  return keys.filter((hit) => STREAK_PATTERN.test(hit.key));
}
