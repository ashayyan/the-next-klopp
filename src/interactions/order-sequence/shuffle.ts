// The seeded start order of `order-sequence` (05-UI-SPEC): stable for one step id, so a test and a
// reload see the same list, and never already in the right order. Pure; no Math.random.

/** FNV-1a, 32 bit: a small, well-spread hash of the seed text. */
function hash(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** mulberry32: a tiny seeded generator returning numbers in [0, 1). */
function generator(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function sameOrder(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every((id, i) => id === b[i]);
}

/**
 * The start order: a Fisher-Yates shuffle of `items` (ids), seeded from `seed`. A result equal to
 * `correctOrder` is shuffled again with the next seed; after 64 tries the correct order rotated by
 * one place is used, so the answer is never shown at the start (for two or more items).
 */
export function seededOrder(
  items: readonly string[],
  correctOrder: readonly string[],
  seed: string,
): string[] {
  for (let attempt = 0; attempt < 64; attempt += 1) {
    const random = generator(hash(`${seed}:${attempt}`));
    const out = [...items];
    for (let i = out.length - 1; i > 0; i -= 1) {
      const j = Math.floor(random() * (i + 1));
      const a = out[i];
      const b = out[j];
      if (a === undefined || b === undefined) continue;
      out[i] = b;
      out[j] = a;
    }
    if (!sameOrder(out, correctOrder)) return out;
  }
  const [first, ...rest] = correctOrder;
  return first === undefined ? [] : [...rest, first];
}
