// "Next clip" (D-36): one rule for the player, the list and the low-energy session. Pure: no imports.

/**
 * The mission to play next: the first id of `order` that has no entry in `lastPlayed`, else the one
 * played longest ago (ISO instants compare as text; a tie keeps curriculum order), else `null` for an
 * empty order. Ids in `lastPlayed` that are not in `order` are ignored.
 */
export function nextClip(
  order: readonly string[],
  lastPlayed: ReadonlyMap<string, string>,
): string | null {
  const unplayed = order.find((id) => !lastPlayed.has(id));
  if (unplayed !== undefined) return unplayed;
  let oldest: string | null = null;
  let oldestAt = "";
  for (const id of order) {
    const at = lastPlayed.get(id) as string;
    if (oldest === null || at < oldestAt) {
      oldest = id;
      oldestAt = at;
    }
  }
  return oldest;
}
